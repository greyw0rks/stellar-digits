#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, token, xdr::ToXdr, Address, BytesN, Env};

#[contracttype]
#[derive(Clone)]
pub struct Record {
    pub owner: Address,
    pub destination: Address,
    pub pending: Option<Address>,
    pub frozen: bool,
    pub version: u32,
}
#[contracttype]
enum Key {
    Commit(Address),
    Number(u64),
    Owner(Address),
}
#[contract]
pub struct Digits;
fn valid(mut n: u64) -> bool {
    if n < 1000000000 || n > 9999999999 {
        return false;
    }
    let mut sum = 0;
    for i in 0..10 {
        let mut x = n % 10;
        n /= 10;
        if i % 2 == 1 {
            x *= 2;
            if x > 9 {
                x -= 9
            }
        }
        sum += x
    }
    sum % 10 == 0
}
fn save(e: &Env, n: u64, r: &Record) {
    e.storage().persistent().set(&Key::Number(n), r)
}
#[contractimpl]
impl Digits {
    pub fn __constructor(e: Env, token: Address) {
        e.storage().instance().set(&0u32, &token)
    }
    pub fn mine(e: Env, who: Address) -> Option<u64> {
        e.storage().persistent().get(&Key::Owner(who))
    }
    pub fn resolve(e: Env, n: u64) -> Option<Record> {
        assert!(valid(n), "checksum");
        e.storage().persistent().get(&Key::Number(n))
    }
    pub fn commit(e: Env, who: Address, digest: BytesN<32>) {
        who.require_auth();
        assert!(
            Self::mine(e.clone(), who.clone()).is_none(),
            "already registered"
        );
        e.storage()
            .temporary()
            .set(&Key::Commit(who), &(digest, e.ledger().sequence()))
    }
    pub fn register(e: Env, who: Address, n: u64, salt: BytesN<32>) {
        who.require_auth();
        assert!(Self::resolve(e.clone(), n).is_none(), "taken");
        assert!(
            Self::mine(e.clone(), who.clone()).is_none(),
            "already registered"
        );
        let key = Key::Commit(who.clone());
        let (hash, at): (BytesN<32>, u32) = e.storage().temporary().get(&key).unwrap();
        let age = e.ledger().sequence() - at;
        assert!(age > 0 && age <= 120, "commit expired");
        assert!(
            hash == e
                .crypto()
                .sha256(&(who.clone(), n, salt).to_xdr(&e))
                .to_bytes(),
            "invalid reveal"
        );
        e.storage().temporary().remove(&key);
        e.storage().persistent().set(&Key::Owner(who.clone()), &n);
        save(
            &e,
            n,
            &Record {
                owner: who.clone(),
                destination: who,
                pending: None,
                frozen: false,
                version: 1,
            },
        );
    }
    pub fn freeze(e: Env, n: u64, frozen: bool) {
        let mut r = Self::resolve(e.clone(), n).unwrap();
        r.owner.require_auth();
        r.frozen = frozen;
        r.pending = None;
        r.version += 1;
        save(&e, n, &r)
    }
    pub fn propose(e: Env, n: u64, next: Address) {
        let mut r = Self::resolve(e.clone(), n).unwrap();
        r.owner.require_auth();
        assert!(!r.frozen);
        r.pending = Some(next);
        save(&e, n, &r)
    }
    pub fn accept(e: Env, n: u64) {
        let mut r = Self::resolve(e.clone(), n).unwrap();
        assert!(!r.frozen);
        let next = r.pending.take().unwrap();
        next.require_auth();
        r.destination = next;
        r.version += 1;
        save(&e, n, &r)
    }
    pub fn pay(e: Env, from: Address, n: u64, to: Address, version: u32, amount: i128) {
        from.require_auth();
        let r = Self::resolve(e.clone(), n).unwrap();
        assert!(
            amount > 0 && !r.frozen && r.destination == to && r.version == version,
            "inactive or changed"
        );
        token::Client::new(&e, &e.storage().instance().get(&0u32).unwrap())
            .transfer(&from, &to, &amount)
    }
}
#[test]
fn checksum() {
    assert!(valid(1234567897));
    assert!(!valid(1234567890));
}

#[cfg(test)]
mod tests {
    use super::*;
    use soroban_sdk::testutils::{Address as _, Ledger};
    #[test]
    fn commit_freeze_rotate() {
        let e = Env::default();
        e.mock_all_auths();
        let who = Address::generate(&e);
        let next = Address::generate(&e);
        let id = e.register(Digits, (Address::generate(&e),));
        let c = DigitsClient::new(&e, &id);
        let salt = BytesN::from_array(&e, &[2; 32]);
        let n = 1234567897u64;
        let d = e
            .crypto()
            .sha256(&(who.clone(), n, salt.clone()).to_xdr(&e))
            .to_bytes();
        c.commit(&who, &d);
        assert!(c.try_register(&who, &n, &salt).is_err());
        e.ledger().set_sequence_number(2);
        c.register(&who, &n, &salt);
        assert_eq!(c.mine(&who), Some(n));
        c.freeze(&n, &true);
        assert!(c.try_propose(&n, &next).is_err());
        c.freeze(&n, &false);
        c.propose(&n, &next);
        c.accept(&n);
        assert_eq!(c.resolve(&n).unwrap().destination, next);
    }
}

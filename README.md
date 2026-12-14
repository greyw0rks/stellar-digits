# Digits

[Live app](https://stellar-digits-greyw0rks.vercel.app/app) · [Developer guide](https://stellar-digits-greyw0rks.vercel.app/docs) · [Soroban contract](https://stellar.expert/explorer/testnet/contract/CAJXN5AA4MF5YU7HBWVUEWETPYLGH7YONZPLKDMZVUHG7XVX3R3EDZS3)

## Run the demo

Open the app in a single tab. Select **Fund wallet** before using each new wallet. Allow time for ledger confirmation. The two disposable test identities persist across navigation in this tab only. Closing the tab can lose access permanently. For an existing account choose Freighter on testnet and reconnect after page navigation.

Connect a wallet to a memorable Stellar payment identifier. The registry is public. An identifier is neither a bank number nor a claim to any external identity.

1. Open Register and generate a number. Lookup checks availability. Approve disclosure and register with wallet A. The SDK waits for a later ledger between commitment and reveal.
2. Open Lookup & pay. Switch to B, fund B, look up A's number, check the resolved address and send 20. The QR encodes a payment URL, never a secret.
3. Switch back to A and freeze or unfreeze. To rotate, propose B, switch to B on Lookup & pay and accept. The original owner retains control.
4. Try [the live resolver](https://stellar-digits-greyw0rks.vercel.app/api/resolve?identifier=4277511848) or the playground. Personal lookup is free. The proposed developer tier is $49/month.

## Resolution protocol v1

The identifier is ten ASCII decimal digits with a nonzero first digit. Starting from the rightmost digit, double every second digit and subtract nine from results above nine. The sum must be divisible by ten. For example, 4277511848.

GET /api/resolve?identifier=4277511848 returns 200 with network, identifier and record, 400 on checksum error, 404 with a null record for availability and 503 on upstream failure. A frozen record has a null payment address. Never infer availability from a failed read. The registry stores a single Stellar destination per number. Other assets, muxed routing and chains are outside v1.

Registration uses SHA-256 of the XDR tuple (owner address, u64 number, random 32-byte salt). Commitments are per wallet and valid for 1–120 ledgers. Only one registration per owner is permitted. Rotations require separate owner and destination authorization. The pay call binds both the destination and version, so a stale QR preview cannot silently redirect a payment. Freezing clears pending proposals.

SDK methods include resolve({identifier}), register(wallet, number), propose(wallet, number, address), accept(wallet, number), freeze(wallet, number, boolean) and pay(wallet, number, record, "20").

## Local development

Use Node 22.23 or newer. From a fresh checkout run:

```sh
npm ci && npm run dev
```

Open http://localhost:3000. No credentials, database or server-held signing keys are required. The Next.js interface reads directly from Stellar RPC. Soroban is authoritative. Recent activity shows transactions initiated in this tab only. The SDK uses @stellar/stellar-sdk 17.4.0. Install it separately with:

```sh
npm install github:greyw0rks/stellar-digits#v0.1.0
```

```ts
import { Digits } from "@greyw0rks/digits-stellar"
const client = new Digits()
console.log(await client.resolve({identifier:"4277511848"}))
```

Pass a wallet with an address and an async sign(transaction) method returning a signed Stellar transaction. Pass user amounts as decimal strings. On-chain amounts use bigint with seven decimal places. Transactions simulate before wallet signing, then poll for confirmation. If confirmation times out, inspect the hash before retrying. Failed simulations do not create transactions.

## Tests and deployments

- npm run sdk rebuilds the shipped ESM and TypeScript definitions.
- npm run build creates the production web build.
- cargo test --lib --manifest-path contracts/Cargo.toml runs Rust tests.
- npm test uses fresh wallets to exercise the live testnet and prints hashes.
- npx playwright install chromium followed by npm run e2e exercises the hosted demo. Set BASE_URL to test another deployment.
- To create a fresh independent testnet deployment, install Stellar CLI 30.0.1, Rust with wasm32v1-none and run npm run deploy from this repository. This rewrites deployment.json and SDK constants. Rebuild and redeploy the web client afterwards. Recreate sample records and links after a reset.

## Testnet receipts

- [Fund A](https://stellar.expert/explorer/testnet/tx/3413050c67a7c4612e1252a53ee25751d42390b0e1948c429fa5841dc50496e5)
- [Fund B](https://stellar.expert/explorer/testnet/tx/c130ea7a8ea60db7a813776e815eff13fa5caccfa10864425c94dbe6db7b621f)
- [Register](https://stellar.expert/explorer/testnet/tx/a403c57a33b1b5ee68491c7d716f7dce5a0fbcba6c17445ea1656163617dc3df)
- [Second](https://stellar.expert/explorer/testnet/tx/c394473e64dc6689b8b6b4cb7517048f594bd146b871ec5511892910341050bb)
- [Payment](https://stellar.expert/explorer/testnet/tx/13bd87b4ab195c5de1dba0d8e9e1548d64486588a4c080f619e5c8aa3f6fa467)
- [Freeze](https://stellar.expert/explorer/testnet/tx/b5f4a16347bb5e9a60e2b9d65e9ca05d440aa8a610ea09dbb395b05d66169ec1)
- [Unfreeze](https://stellar.expert/explorer/testnet/tx/4add3ed1cd9c06478ca100c623748110bcf488de1dd5edeff512fba298c2b2bf)
- [Propose](https://stellar.expert/explorer/testnet/tx/916ff9c87e906b49be030c988c0906645efb7c66305116adb11566f55889f243)
- [Accept](https://stellar.expert/explorer/testnet/tx/8d3b7ef46af668daac1dcf64b508d91380e27442a8cb4025ffd75b5ce326c88f)

## Scope

Unaudited hackathon code. Never use real funds. [Circle testnet USDC](https://developers.circle.com/stablecoins/usdc-contract-addresses) uses issuer GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5. Funding creates an account via Friendbot when needed, sets a trustline and exchanges at most 300 test XLM for 150 test USDC via a strict receive path. Availability depends on DEX liquidity, RPC and Friendbot. If liquidity runs out, use a pre-funded testnet wallet. No session secret is sent to an application backend. Session storage is accessible to scripts on this origin and intended only for disposable demo accounts. Public records include wallet addresses. Testnet can reset and entries can expire. Long-term storage renewal, monitoring, reconciliation and production security review remain outstanding.

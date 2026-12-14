import * as S from "../dist/index.js";
import assert from "node:assert/strict";
const {
  local,
  Keypair,
  addr,
  u,
  v,
  invoke,
  read,
  money,
  units,
  balance,
  fund,
} = S;
const a = local(Keypair.random()),
  b = local(Keypair.random()),
  A = a.address,
  B = b.address;
const log = async (label, p) => console.log(label, await p);
console.log("Participants", A, B);
await log("Fund A", fund(a));
await log("Fund B", fund(b));

const d = new S.Digits(),
  n = S.randomId(),
  m = S.randomId();
console.log("Numbers", n, m);
await log("Register", d.register(a, n));
await log("Second", d.register(b, m));
const r = await d.resolve({ identifier: n });
assert.equal(r.address, A);
await log("Payment", d.pay(b, n, r, "20"));
assert.equal(await balance(A), units("170"));
await log("Freeze", d.freeze(a, n, true));
assert.equal((await d.resolve({ identifier: n })).address, null);
await assert.rejects(
  d.pay(b, n, r, "20"),
  /Error\(WasmVm|inactive|InvalidAction/,
);
await log("Unfreeze", d.freeze(a, n, false));
await log("Propose", d.propose(a, n, B));
await log("Accept", d.accept(b, n));
assert.equal((await d.resolve({ identifier: n })).address, B);

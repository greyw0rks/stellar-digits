import {
  Address,
  Asset,
  Contract,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  hash,
  nativeToScVal as v,
  rpc,
  scValToNative as native,
  type Transaction,
} from "@stellar/stellar-sdk";
export { Keypair, v, hash };
export const deployment = {
  issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
  token: "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
  contract: "CAJXN5AA4MF5YU7HBWVUEWETPYLGH7YONZPLKDMZVUHG7XVX3R3EDZS3",
  source: "GD6EPZRHDKDXRXUTMBYK5IRDQFS5HU77QJF6KEPWYPJYIOSYRDU4AYUG",
};
export const server = new rpc.Server("https://soroban-testnet.stellar.org");
export const net = Networks.TESTNET,
  asset = new Asset("USDC", deployment.issuer);
export const addr = (x: string) => new Address(x).toScVal(),
  u = (x: number | string) => v(Number(x), { type: "u32" }),
  long = (x: string | number) => v(BigInt(x), { type: "u64" }),
  money = (x: bigint) => v(x, { type: "i128" });
export function units(s: string) {
  if (!/^\d{1,12}(\.\d{1,7})?$/.test(s) || !BigInt(s.replace(".", "")))
    throw Error("Enter a positive amount with up to seven decimal places");
  let [a, b = ""] = s.split(".");
  return BigInt(a + b.padEnd(7, "0"));
}
export function fmt(n: bigint) {
  let x = n.toString().padStart(8, "0");
  return (
    BigInt(x.slice(0, -7)).toLocaleString("en-US") +
    "." +
    x.slice(-7).replace(/0+$/, "").padEnd(2, "0")
  );
}
type Val = ReturnType<typeof v>;
export type Wallet = {
  address: string;
  sign: (tx: Transaction) => Promise<Transaction>;
};
export function local(key: Keypair): Wallet {
  return {
    address: key.publicKey(),
    async sign(tx) {
      tx.sign(key);
      return tx;
    },
  };
}
export async function submit(
  w: Wallet,
  ops: ReturnType<typeof Operation.changeTrust>[],
  classic = false,
) {
  let builder = new TransactionBuilder(await server.getAccount(w.address), {
    networkPassphrase: net,
    fee: "10000",
  });
  for (const op of ops) builder.addOperation(op);
  let tx = builder.setTimeout(120).build();
  if (!classic) tx = await server.prepareTransaction(tx);
  let r = await server.sendTransaction(await w.sign(tx));
  if (r.status === "ERROR" || r.status === "TRY_AGAIN_LATER")
    throw Error(
      "Stellar declined submission. Check account balance and trustline.",
    );
  for (let i = 0; i < 45; i++) {
    await new Promise((a) => setTimeout(a, 1500));
    let result = await server.getTransaction(r.hash);
    if (result.status === "SUCCESS") return r.hash;
    if (result.status === "FAILED") throw Error("Transaction failed " + r.hash);
  }
  throw Error("Confirmation pending. Check Stellar before retrying " + r.hash);
}
export async function fund(w: Wallet) {
  try {
    await server.getAccount(w.address);
  } catch {
    await server.requestAirdrop(w.address);
  }
  return submit(
    w,
    [
      Operation.changeTrust({ asset }),
      Operation.pathPaymentStrictReceive({
        sendAsset: Asset.native(),
        sendMax: "300",
        destination: w.address,
        destAsset: asset,
        destAmount: "150",
        path: [],
      }),
    ],
    true,
  );
}
export const invoke = (
  w: Wallet,
  method: string,
  args: Val[],
  contract = deployment.contract,
) => submit(w, [new Contract(contract).call(method, ...args)]);
export async function read(
  method: string,
  args: Val[],
  contract = deployment.contract,
) {
  const tx = new TransactionBuilder(
    await server.getAccount(deployment.source),
    { networkPassphrase: net, fee: "10000" },
  )
    .addOperation(new Contract(contract).call(method, ...args))
    .setTimeout(90)
    .build();
  const r = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(r)) throw Error(r.error);
  if (!r.result) throw Error("No RPC result");
  return native(r.result.retval);
}
export const balance = (a: string): Promise<bigint> =>
  read("balance", [addr(a)], deployment.token);

export function valid(s: string) {
  return (
    /^[1-9]\d{9}$/.test(s) &&
    [...s].reduce((t, c, i) => {
      let x = +c * (i % 2 ? 1 : 2);
      return t + (x > 9 ? x - 9 : x);
    }, 0) %
      10 ===
      0
  );
}
export function randomId() {
  let n = String(Math.floor(1e8 + Math.random() * 9e8));
  return Array.from({ length: 10 }, (_, i) => n + i).find(valid)!;
}
export type Identity = {
  owner: string;
  destination: string;
  pending: string | null;
  frozen: boolean;
  version: number;
};
export class Digits {
  async resolve({
    identifier,
    chain = "stellar",
    asset = "USDC",
  }: {
    identifier: string;
    chain?: string;
    asset?: string;
  }) {
    if (chain !== "stellar" || asset !== "USDC" || !valid(identifier))
      throw Error(
        "Use ten digits with a valid Luhn checksum on Stellar / USDC",
      );
    let r: Identity | null = await read("resolve", [long(identifier)]);
    return r ? { ...r, address: r.frozen ? null : r.destination } : null;
  }
  async register(w: Wallet, n: string) {
    if (await this.resolve({ identifier: n }))
      throw Error("Already registered");
    const salt = v(crypto.getRandomValues(new Uint8Array(32))),
      args = [addr(w.address), long(n), salt];
    await invoke(w, "commit", [args[0], v(hash(v(args).toXDR()))]);
    const ledger = (await server.getLatestLedger()).sequence;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1250));
      if ((await server.getLatestLedger()).sequence > ledger) break;
    }
    return invoke(w, "register", args);
  }
  pay(w: Wallet, n: string, r: Identity, amount: string) {
    if (r.frozen) throw Error("Frozen");
    return invoke(w, "pay", [
      addr(w.address),
      long(n),
      addr(r.destination),
      u(r.version),
      money(units(amount)),
    ]);
  }
  freeze(w: Wallet, n: string, state: boolean) {
    return invoke(w, "freeze", [long(n), v(state)]);
  }
  propose(w: Wallet, n: string, next: string) {
    return invoke(w, "propose", [long(n), addr(next)]);
  }
  accept(w: Wallet, n: string) {
    return invoke(w, "accept", [long(n)]);
  }
}

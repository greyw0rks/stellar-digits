"use client";
import { useState as state, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Layers,
  ShieldCheck,
  Zap,
  Copy,
  RefreshCw,
  Wallet as Icon,
  LayoutDashboard,
  Activity,
  Code2,
  Send,
  Plus,
  Receipt,
  Shield,
  Link2,
  BookOpen,
  Menu,
  X,
  Check,
  Box,
} from "lucide-react";
import * as S from "../../packages/sdk";
import {
  addr,
  u,
  read,
  invoke,
  units,
  money,
  fmt,
  v,
  deployment,
} from "../../packages/sdk";
import { TransactionBuilder, type Transaction } from "@stellar/stellar-sdk";
import { QRCodeSVG } from "qrcode.react";
const product = "digits",
  title = "Digits",
  repo = "https://github.com/greyw0rks/stellar-" + product;
const explorer = "https://stellar.expert/explorer/testnet/";
const short = (x: string) => (x ? x.slice(0, 6) + "…" + x.slice(-6) : "—");
const cached = (k: string) => sessionStorage.getItem(product + k) || "";
const save = (k: string, s: string) => sessionStorage.setItem(product + k, s);
function Logo() {
  return (
    <a href="/" className="logo">
      <i />
      {title}
    </a>
  );
}
function CopyText({ text }: { text: string }) {
  let [ok, set] = state(false);
  return (
    <button
      className="bare"
      title="Copy"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        set(true);
        setTimeout(() => set(false), 1800);
      }}
    >
      {ok ? <Check /> : <Copy />}
    </button>
  );
}
function Field({
  name,
  value,
  set,
  placeholder = "",
  type = "text",
}: {
  name: string;
  value: string;
  set: (x: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label>
      {name}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
function Share({ url }: { url: string }) {
  return (
    <div className="row">
      <QRCodeSVG size={104} marginSize={4} value={url} />
      <a href={url}>
        Open link <ArrowUpRight />
      </a>
      <CopyText text={url} />
    </div>
  );
}
function Landing() {
  const art = useRef<HTMLDivElement>(null),
    [open, toggle] = state(false);
  useEffect(() => {
    const el = art.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cleanup = () => {};
    let alive = true;
    const io = new IntersectionObserver(([e]) => {
      el.classList.toggle("still", !e.isIntersecting);
    });
    io.observe(el);
    if (innerWidth > 740)
      import("three").then((T) => {
        if (!alive) return;
        let canvas = document.createElement("canvas");
        if (!canvas.getContext("webgl2")) return;
        let renderer = new T.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
          }),
          scene = new T.Scene(),
          camera = new T.PerspectiveCamera(48, 1, 0.1, 100);
        camera.position.z = 6;
        renderer.setSize(650, 650);
        el.prepend(canvas);
        const points = [];
        for (let i = 0; i < 440; i++) {
          let t = Math.random() * 6.28,
            r = 2.26 + Math.random() * 0.32;
          points.push(r * Math.cos(t), r * Math.sin(t), Math.random() * 0.4);
        }
        let g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        let mat = new T.PointsMaterial({ size: 0.014, color: 0xbc96ff }),
          ring = new T.Points(g, mat);
        ring.rotation.x = 1.13;
        ring.rotation.y = -0.57;
        scene.add(ring);
        const card = el.querySelector<HTMLElement>(".card")!;
        el.onpointermove = (e) => {
          card.style.transform =
            "perspective(900px) rotateZ(10deg) rotateY(" +
            ((e.clientX - el.getBoundingClientRect().left) / el.clientWidth -
              0.5) *
              28 +
            "deg)";
        };
        el.onpointerleave = () => (card.style.transform = "");
        let frame = () => {
          if (el.classList.contains("still")) return;
          ring.rotation.z += 0.003;
          renderer.render(scene, camera);
        };
        renderer.setAnimationLoop(frame);
        cleanup = () => {
          renderer.setAnimationLoop(null);
          mat.dispose();
          g.dispose();
          renderer.dispose();
          canvas.remove();
        };
      });

    return () => {
      alive = false;
      io.disconnect();
      cleanup();
    };
  }, []);
  return (
    <main className="home">
      <div className="cover">
        <header>
          <Logo />
          <nav className={open ? "show" : ""}>
            <a href="#product">Product</a>
            <a href="/lookup">Lookup</a>
            <a href="/docs">Developers</a>
            <a href="#pricing">Pricing</a>
          </nav>
          <a className="btn" href="/register">
            Claim a number <ArrowUpRight />
          </a>
          <button
            className="bare mobile"
            aria-label="Menu"
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </header>
        <section className="hero">
          <div className="intro">
            <h1>
              Your wallet.
              <br />
              <em>Your number.</em>
            </h1>
            <p>
              One number for your Stellar wallet. Share it to receive payments
              or look up a recipient before you send.
            </p>
            <div className="row">
              <a href="/register" className="btn">
                Claim a number <ArrowRight />
              </a>
              <a href="/lookup" className="btn sub">
                Lookup <Search />
              </a>
            </div>
            <div className="traits">
              <span>
                <Layers />
                On Stellar
              </span>
              <span>
                <Zap />
                Instant lookup
              </span>
              <span>
                <ShieldCheck />
                Wallet verified
              </span>
            </div>
          </div>
          <div className="art" ref={art}>
            <div className="orbit" />
            <div className="orbit two" />
            <div className="card">
              <i />
              <div className="chip" />
              <strong>4277 511 848</strong>
            </div>
          </div>
        </section>
      </div>
      <section id="product" className="lower">
        <small>How it works</small>
        <h2>From address to number.</h2>
        <div className="steps">
          {[
            [
              "Choose a number",
              "Generate ten digits or check your preferred number.",
            ],
            [
              "Sign with your wallet",
              "Commit privately, then publish your association on Stellar.",
            ],
            [
              "Get paid",
              "Share a QR code. The sender confirms your destination before signing.",
            ],
          ].map(([name, body], i) => (
            <article key={name}>
              <small>0{i + 1}</small>
              <h3>{name}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <div className="row foot" id="pricing">
          <div>
            <small>Pricing</small>
            <h3>Free on testnet</h3>
            <p>
              Personal lookup stays free. Planned developer plans start at $49
              per month.
            </p>
          </div>
          <a className="btn" href="/app">
            Open dashboard <ArrowRight />
          </a>
        </div>
        <details>
          <summary>What am I signing?</summary>
          <p>
            Only testnet transactions. Demo wallets live in this browser tab.
            Freighter signs with your connected account. Payments use Circle’s
            Stellar testnet USDC. Test tokens have no cash value.
          </p>
        </details>
        <details>
          <summary>Where can I verify the code?</summary>
          <p>
            <a href={repo}>Open the repository ↗</a> or{" "}
            <a href="/docs">read the SDK guide ↗</a>.
          </p>
        </details>
      </section>
    </main>
  );
}
const tabs = [
  ["Overview", "overview"],
  ["Lookup & pay", "lookup"],
  ["Register", "register"],
  ["Playground", "playground"],
  ["Activity", "activity"],
  ["SDK guide", "docs"],
];
const icons = [
  LayoutDashboard,
  Send,
  Receipt,
  Shield,
  Activity,
  BookOpen,
  Code2,
];
type Log = { label: string; hash: string; who: string; time: string };
function demo(which: string) {
  let key = cached("key" + which);
  if (!key) {
    key = S.Keypair.random().secret();
    save("key" + which, key);
  }
  return S.local(S.Keypair.fromSecret(key));
}
export default function App() {
  let [page, setPage] = state(""),
    [wallet, setWallet] = state<S.Wallet>(),
    [slot, setSlot] = state("A"),
    [rev, reload] = state(0),
    [busy, wait] = state(""),
    [notice, say] = state(""),
    [logs, setLogs] = state<Log[]>([]),
    [bal, setBal] = state("…");
  useEffect(() => {
    let path = location.pathname.split("/").filter(Boolean);
    if (!path.length) return;
    let w = cached("slot") || "A";
    setSlot(w);
    setWallet(demo(w));
    setLogs(JSON.parse(cached("history") || "[]"));
    setPage(path.at(-1) === "app" ? tabs[0][1] : path.at(-1)!);
  }, []);
  let me = wallet?.address || "";
  useEffect(() => {
    let live = true;
    if (me) {
      setBal("…");
      S.balance(me)
        .then((x) => {
          if (live) setBal(fmt(x));
        })
        .catch(() => {
          if (live) setBal("Unfunded · 0.00");
        });
    }
    return () => {
      live = false;
    };
  }, [me, rev]);
  const pathname = usePathname();
  if (!wallet)
    return pathname === "/" ? (
      <Landing />
    ) : (
      <main className="lower">
        <Logo />
        <p>Opening workspace…</p>
      </main>
    );
  const w = wallet,
    other = demo(slot === "A" ? "B" : "A").address;
  async function run(label: string, task: () => Promise<string | void>) {
    if (busy) return;
    wait(label);
    say("");
    try {
      let hash = await task();
      if (hash) {
        let next = [
          { label, hash, time: new Date().toLocaleString(), who: me },
          ...logs,
        ].slice(0, 100);
        save("history", JSON.stringify(next));
        setLogs(next);
        say(label + " confirmed");
        reload((x) => x + 1);
      }
    } catch (e) {
      const msg = (e as Error).message || String(e);
      say(
        /WasmVm|InvalidAction|HostError|simulation/i.test(msg)
          ? "Rejected by Stellar simulation. " +
              (msg.match(/(?:panicked|Error\(Contract)[^\n]{0,130}/)?.[0] ||
                "Check permissions, limits, timing and balances.")
          : msg.slice(0, 230),
      );
    } finally {
      wait("");
    }
  }
  function switchTo(id: string) {
    if (id === "external") {
      run("Freighter", async () => {
        let f = await import("@stellar/freighter-api");
        let r = await f.requestAccess();
        if (!r.address)
          throw Error("Unlock Freighter and select Stellar testnet");
        setWallet({
          address: r.address,
          async sign(t) {
            const x = await f.signTransaction(t.toXDR(), {
              address: r.address,
              networkPassphrase: S.net,
            });
            if (!x.signedTxXdr) throw Error("Signing cancelled");
            return TransactionBuilder.fromXDR(
              x.signedTxXdr,
              S.net,
            ) as Transaction;
          },
        });
        setSlot(id);
        say("Freighter connected for this view");
      });
      return;
    }
    setWallet(demo(id));
    setSlot(id);
    save("slot", id);
    say("");
  }
  let ctx = { page, w, me, other, rev, run, say, switchTo, slot };
  return (
    <div className="shell">
      <aside>
        <Logo />
        <nav>
          {tabs.map(([name, p], i) => {
            let I = icons[i];
            return (
              <a key={p} className={p === page ? "active" : ""} href={"/" + p}>
                <I />
                {name}
              </a>
            );
          })}
        </nav>
        <a href={repo} className="source">
          <Code2 /> GitHub ↗
        </a>
      </aside>
      <main className="desk">
        <div className="row spread">
          <small>
            <i className="dot" /> Stellar testnet
          </small>
          <div className="row">
            <button
              title="Refresh ledger"
              className="bare"
              onClick={() => reload((x) => x + 1)}
            >
              <RefreshCw />
            </button>
            <select
              aria-label="Wallet"
              disabled={!!busy}
              value={slot}
              onChange={(e) => switchTo(e.target.value)}
            >
              <option value="A">Wallet A</option>
              <option value="B">Wallet B</option>
              <option value="external">Freighter</option>
            </select>
          </div>
        </div>
        <div className="wallet row">
          <Icon />
          <a title={me} href={explorer + "account/" + me} target="_blank">
            {short(me)}
          </a>
          <CopyText text={me} />
          <b>{bal} test USDC</b>
          <button
            className="sub"
            disabled={!!busy}
            onClick={() => run("Fund wallet", () => S.fund(w))}
          >
            <Plus /> Fund wallet
          </button>
        </div>
        <details className="hint">
          <summary>
            Circle testnet USDC · Demo keys expire when the tab closes
          </summary>
          Funding creates an account with Friendbot if needed and exchanges up
          to 300 test XLM for 150 Circle testnet USDC. Fund both demo wallets
          before sending. Testnet assets have no monetary value. Freighter
          connects per page. Never use real funds.
        </details>
        {(busy || notice) && (
          <div role="status" className="status">
            {busy ? busy + " · Waiting for Stellar…" : notice}
            {!busy && notice.endsWith("confirmed") && logs[0] && (
              <a href={explorer + "tx/" + logs[0].hash} target="_blank">
                Receipt ↗
              </a>
            )}
            {!busy && (
              <button
                aria-label="Dismiss"
                className="bare"
                onClick={() => say("")}
              >
                <X />
              </button>
            )}
          </div>
        )}
        <fieldset disabled={!!busy}>
          {page === "docs" ? (
            <Docs />
          ) : page !== "activity" ? (
            <Desk {...ctx} />
          ) : null}
        </fieldset>
        {page !== "docs" && (
          <section className="box history">
            <h3>Activity</h3>
            {!logs.length && (
              <p>Confirmed transactions in this tab will appear here.</p>
            )}
            {logs.slice(0, page === "activity" ? 100 : 5).map((x) => (
              <a
                key={x.hash}
                className="line"
                target="_blank"
                href={explorer + "tx/" + x.hash}
              >
                <Check />
                <b>{x.label}</b>
                <span>{short(x.who)}</span>
                <span>{x.time}</span>
                <ArrowUpRight />
              </a>
            ))}
          </section>
        )}
        <footer>
          <a
            href={explorer + "contract/" + deployment.contract}
            target="_blank"
          >
            Contract {short(deployment.contract)} ↗
          </a>
          <a href={explorer + "contract/" + deployment.token} target="_blank">
            Demo asset ↗
          </a>
        </footer>
      </main>
    </div>
  );
}
type Props = {
  page: string;
  w: S.Wallet;
  me: string;
  other: string;
  rev: number;
  slot: string;
  say: (s: string) => void;
  switchTo: (s: string) => void;
  run: (label: string, task: () => Promise<string | void>) => Promise<void>;
};
function Docs() {
  return (
    <section className="box">
      <small>Developer guide</small>
      <h2>{title} SDK</h2>
      <p>
        GET /api/resolve?identifier=NUMBER returns the current record. Each
        identifier has ten digits, a nonzero first digit and a Luhn check digit.
        A missing record returns null. Frozen records have a null payment
        address. Always use the returned version when paying.
      </p>
      <pre>npm install github:greyw0rks/stellar-{product}</pre>
      <pre>
        {
          'const d = new Digits()\nawait d.resolve({ identifier: "4277511848" })'
        }
      </pre>
      <p>
        Amounts are decimal strings with up to seven fractional digits. Confirm
        each hash before retrying. Testnet can reset.
      </p>
      <a href={repo} className="btn">
        Source and API <ArrowUpRight />
      </a>
    </section>
  );
}

const sdk = new S.Digits();
function Desk({ page, w, me, rev, run, say, other }: Props) {
  const [n, N] = state(
      new URLSearchParams(location.search).get("number") ||
        cached("number") ||
        (page === "playground" ? "4277511848" : ""),
    ),
    [mine, M] = state(""),
    [record, R] = state<(S.Identity & { address: string | null }) | null>(),
    [amount, A] = state(
      new URLSearchParams(location.search).get("amount") || "20",
    ),
    [to, T] = state(other),
    [checked, C] = state(""),
    [consent, P] = state(false);
  const home = page === "overview",
    play = page === "playground";
  useEffect(() => {
    let live = true;
    C("");
    R(undefined);
    M("");
    async function load() {
      let own = await read("mine", [addr(me)]);
      if (!live) return;
      M(own ? String(own) : "");
      let id = home && own ? String(own) : n;
      if (!id && (home || page === "register")) id = S.randomId();
      if (!live) return;
      N(id);
      if (S.valid(id)) {
        let r = await sdk.resolve({ identifier: id });
        if (live) {
          R(r);
          C(id);
        }
      }
    }
    load().catch((e) => say(e.message));
    return () => {
      live = false;
    };
  }, [me, rev]);
  useEffect(() => {
    T(other);
    P(false);
  }, [other]);
  const found = n === checked && record,
    owned = found && record.owner === me;
  const change = (s: string) => {
    P(false);
    N(s.replace(/\s/g, ""));
    C("");
    R(undefined);
  };
  return (
    <>
      <h2>
        {play
          ? "Resolver playground"
          : home
            ? "Your identity"
            : page === "register"
              ? "Claim a number"
              : "Lookup & pay"}
      </h2>
      <section className="box">
        <div className="row">
          <Field
            name="10-digit identifier"
            value={n}
            placeholder="Enter a number"
            set={change}
          />
          <button
            onClick={() =>
              run("Lookup", async () => {
                let r = await sdk.resolve({ identifier: n });
                C(n);
                R(r);
                save("number", n);
              })
            }
          >
            <Search />
            {play ? "Run query" : "Lookup"}
          </button>
          <button className="sub" onClick={() => change(S.randomId())}>
            Generate
          </button>
        </div>
        {play && (
          <pre>
            {'await new Digits().resolve({ identifier: "' +
              n +
              '" })\n\n' +
              (n === checked ? JSON.stringify(record, null, 2) : "")}
          </pre>
        )}
        {n === checked && record === null && (
          <>
            <h3>Available</h3>
            {mine ? (
              <p>This wallet already owns {mine}.</p>
            ) : (
              <>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => P(e.target.checked)}
                  />{" "}
                  Publish this number and wallet association on Stellar.
                </label>
                <button
                  disabled={!consent}
                  onClick={() =>
                    run("Register", async () => {
                      let hash = await sdk.register(w, n);
                      save("number", n);
                      return hash;
                    })
                  }
                >
                  Register · two signatures
                </button>
              </>
            )}
          </>
        )}
        {!found && (
          <p>
            Generate a number with a valid checksum or look up a registered
            number. Each wallet may claim one.
          </p>
        )}
      </section>
      {found && (
        <section className="box">
          <small>
            {record.frozen ? "Frozen" : "Active"} · Version {record.version}
          </small>
          <h2>
            {n.slice(0, 4)} {n.slice(4, 7)} {n.slice(7)} <CopyText text={n} />
          </h2>
          <p>Owner · {record.owner}</p>
          <p>
            Destination · {record.destination}{" "}
            <CopyText text={record.destination} />
          </p>
          {owned && (
            <button
              className="sub"
              onClick={() =>
                run(record.frozen ? "Unfreeze" : "Freeze", () =>
                  sdk.freeze(w, n, !record.frozen),
                )
              }
            >
              <Shield />
              {record.frozen ? "Unfreeze" : "Freeze"}
            </button>
          )}
          {!record.frozen && (
            <>
              <div className="row">
                <Field name="Test USDC" value={amount} set={A} />
                <button
                  onClick={() =>
                    run("Payment", () => sdk.pay(w, n, record, amount))
                  }
                >
                  Send to {short(record.destination)} <Send />
                </button>
              </div>
              <Share
                url={
                  location.origin +
                  "/lookup?number=" +
                  n +
                  "&amount=" +
                  encodeURIComponent(amount)
                }
              />
              {owned && (
                <details>
                  <summary>Change destination</summary>
                  <p>
                    The receiving wallet must accept this proposal. Freezing
                    cancels it.
                  </p>
                  <Field name="New Stellar address" value={to} set={T} />
                  <button
                    onClick={() => run("Propose", () => sdk.propose(w, n, to))}
                  >
                    Propose
                  </button>
                </details>
              )}
              {record.pending && <p>Awaiting approval from {record.pending}</p>}
              {record.pending === me && (
                <button onClick={() => run("Accept", () => sdk.accept(w, n))}>
                  Accept destination
                </button>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}

import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Eye, Lock } from "lucide-react";
import { ManilLogo } from "@/components/ui/primitives";

const PROBLEMS = [
  {
    num: "01",
    problemLabel: "Public payroll",
    problem: "Repeat BSC payouts expose your recipients and amounts on BscScan.",
    fixLabel: "Shielded transfers",
    fix: "AnomaPay hides sender, recipient, and amount on-chain.",
  },
  {
    num: "02",
    problemLabel: "Fragile private UX",
    problem: "Copying 184-character Pay Addresses every week invites costly mistakes.",
    fixLabel: "Encrypted payee book",
    fix: "Save payees once in local IndexedDB. Type \"Pay Tunde 15 USDT every week.\"",
  },
  {
    num: "03",
    problemLabel: "Hosted AI risk",
    problem: "Cloud agents see your contact graph and can trigger unintended spend.",
    fixLabel: "Local rules and keys",
    fix: "Spending caps run in your browser. Only nicknames reach the model.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Connect on BSC",
    body: "Sign one origin-bound message to derive your local AnomaPay keyring.",
  },
  {
    num: "02",
    title: "Save payees and caps",
    body: "Store Pay Addresses, recurring schedules, and daily limits in encrypted IndexedDB.",
  },
  {
    num: "03",
    title: "Review and sign",
    body: "Draft a payout in plain text, verify the local policy check, and sign in your wallet.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#07111d]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 rounded-md">
              <ManilLogo size={26} />
              <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                Manil
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#3DCDC0]/25 bg-[var(--shield-emerald-dim)] px-2 py-0.5 font-mono text-[11px] text-[var(--shield-emerald)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--shield-emerald)]" />
              BSC · AnomaPay v2
            </span>
          </div>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm text-[var(--text-secondary)]">
            <a href="#why" className="transition-colors hover:text-[var(--text-primary)]">
              Why Manil
            </a>
            <a href="#how" className="transition-colors hover:text-[var(--text-primary)]">
              How it works
            </a>
            <a href="#trust" className="transition-colors hover:text-[var(--text-primary)]">
              Trust model
            </a>
          </nav>

          <Link
            href="/app"
            className="manil-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors"
          >
            Launch app
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-sky)]">
                BNB Chain · AnomaPay v2
              </p>
              <h1 className="mt-4 text-[2rem] sm:text-[2.625rem] lg:text-[2.875rem] font-semibold leading-[1.12] tracking-[-0.025em] text-[var(--text-primary)]">
                Remember who you pay.
                <span className="block text-[var(--text-secondary)]">
                  Keep it off BscScan.
                </span>
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">
                Encrypted payee memory in your browser, paired with shielded AnomaPay transfers and local spending caps on BSC.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/app"
                  className="manil-btn-primary inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
                >
                  Open Manil
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#trust"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                >
                  Read trust model
                </a>
              </div>

              <p className="mt-5 font-mono text-[11px] text-[var(--text-muted)]">
                BSC mainnet only (no testnet). Live transfers send real USDT or USDC.
              </p>
            </div>

            {/* Product Stage Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-xl manil-surface overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[#081320] px-4 py-3">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Payment Agent
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#3DCDC0]/25 bg-[var(--shield-emerald-dim)] px-2 py-0.5 font-mono text-[11px] text-[var(--shield-emerald)] whitespace-nowrap">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Nicknames only
                  </span>
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {/* Sample user prompt */}
                  <div className="flex justify-end">
                    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs sm:text-sm text-[var(--text-primary)]">
                      Pay Tunde 15 USDT every week
                    </div>
                  </div>

                  {/* Sample proposal card */}
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[#081320] p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                        Schedule 15 USDT to Tunde (weekly)
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#3DCDC0]/25 bg-[var(--shield-emerald-dim)] px-2 py-0.5 font-mono text-[11px] text-[var(--shield-emerald)] whitespace-nowrap shrink-0">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Policy passed
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-3 border-y border-[var(--border-subtle)] py-3 font-mono text-xs tabular-nums">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Payee</p>
                        <p className="mt-1 text-[var(--text-primary)]">Tunde</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Amount</p>
                        <p className="mt-1 text-[var(--text-primary)]">15.00 USDT</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Cap check</p>
                        <p className="mt-1 text-[var(--shield-emerald)]">$15 / $20 max</p>
                      </div>
                    </div>

                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      Pay Address resolved locally in IndexedDB. Never sent to the model.
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <Link
                        href="/app"
                        className="manil-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors"
                      >
                        Confirm &amp; encrypt
                      </Link>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        BSC Mainnet · ~20s prove
                      </span>
                    </div>
                  </div>

                  {/* Observer comparison strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-[11px]">
                    <div className="rounded-lg border border-[#F87171]/25 bg-[var(--danger-coral-dim)] px-3 py-2.5">
                      <p className="text-[var(--danger-coral)] font-medium">Plain BEP-20</p>
                      <p className="mt-1 text-[var(--text-secondary)]">0xYou -&gt; 0xTunde · 15 USDT</p>
                    </div>
                    <div className="rounded-lg border border-[#3DCDC0]/25 bg-[var(--shield-emerald-dim)] px-3 py-2.5">
                      <p className="text-[var(--shield-emerald)] font-medium">Manil · AnomaPay</p>
                      <p className="mt-1 text-[var(--text-secondary)]">Protocol Adapter · Hidden</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why Manil: hairline split ledger */}
        <section id="why" className="border-t border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-sky)]">
              Three problems, three fixes
            </p>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Repeat payouts leak privacy.
            </h2>

            <div className="mt-8 rounded-xl manil-surface divide-y divide-[var(--border-subtle)] overflow-hidden">
              {PROBLEMS.map((item) => (
                <div
                  key={item.num}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 px-5 py-5 sm:px-6"
                >
                  <div className="md:col-span-1 font-mono text-xs text-[var(--text-muted)] pt-0.5">
                    {item.num}
                  </div>
                  <div className="md:col-span-5 space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--danger-coral)]">
                      Problem · {item.problemLabel}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                      {item.problem}
                    </p>
                  </div>
                  <div className="md:col-span-6 md:border-l md:border-[var(--border-subtle)] md:pl-6 space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--shield-emerald)]">
                      Solution · {item.fixLabel}
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.fix}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works: 3-column hairline rail */}
        <section id="how" className="border-t border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-sky)]">
                  How it works
                </p>
                <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Three steps. You always sign.
                </h2>
              </div>
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-sky)] transition-colors hover:text-[var(--accent-sky-strong)]"
              >
                Try the workspace
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <ol className="mt-8 grid grid-cols-1 md:grid-cols-3 border-t border-[var(--border-subtle)]">
              {STEPS.map((step, idx) => (
                <li
                  key={step.num}
                  className={[
                    "py-6 md:py-7",
                    idx > 0 ? "border-t md:border-t-0 md:border-l border-[var(--border-subtle)] md:pl-7" : "",
                    idx < STEPS.length - 1 ? "md:pr-7" : "",
                  ].join(" ")}
                >
                  <span className="font-mono text-xs text-[var(--accent-sky)]">
                    {step.num}
                  </span>
                  <h3 className="mt-2.5 text-base font-semibold text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Trust model */}
        <section id="trust" className="border-t border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-sky)]">
                  Trust model
                </p>
                <h2 className="mt-2.5 text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  What is hidden, and what is not.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                  Shielded transfers hide the payout on BscScan. Surrounding steps remain visible.
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl manil-surface p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--shield-emerald)]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Hidden on a shielded transfer
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
                    <li>Recipient and amount on BscScan.</li>
                    <li>Sender identity (via Protocol Adapter).</li>
                    <li>Pay Addresses, schedules, and rules (encrypted locally).</li>
                  </ul>
                </div>

                <div className="rounded-xl manil-surface p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--warn-amber)]">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Still visible
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
                    <li>Deposits (Mint) and withdrawals (Burn) on BSC.</li>
                    <li>Witness data during Anoma ZK proving.</li>
                    <li>Discovery key held by the Galileo indexer.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[#050d17]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-7 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <ManilLogo size={22} />
            <p className="text-xs text-[var(--text-muted)]">
              Manil · BNB Chain Privacy Hackathon (AnomaPay track)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-[var(--text-muted)]">
            <a
              href="https://github.com/onlysniper447-stack/manil"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--text-primary)]"
            >
              GitHub
            </a>
            <Link
              href="/app"
              className="inline-flex items-center gap-1 text-[var(--accent-sky)] transition-colors hover:text-[var(--accent-sky-strong)]"
            >
              Open workspace
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

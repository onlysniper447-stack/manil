import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookLock,
  Eye,
  EyeOff,
  Lock,
  Play,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { ManilLogo } from "@/components/ui/primitives";

const PAIRS = [
  {
    n: "01",
    problemTitle: "Public payroll",
    problem: "Repeat BSC payouts expose your whole payroll on BscScan.",
    solutionTitle: "Shielded transfers",
    solution: "AnomaPay hides recipient and amount on-chain.",
  },
  {
    n: "02",
    problemTitle: "Fiddly private UX",
    problem: "Copying 184-char Pay Addresses every week is painful.",
    solutionTitle: "Save payees once",
    solution: 'Encrypted local memory. Type "Pay Tunde 15 USDT every week."',
  },
  {
    n: "03",
    problemTitle: "Risky AI payments",
    problem: "Hosted agents leak contacts and can overspend.",
    solutionTitle: "Local rules & keys",
    solution: "Caps run in your browser. Only nicknames go to the model.",
  },
];

const STEPS = [
  {
    n: "01",
    icon: Wallet,
    title: "Connect on BSC",
    body: "Sign once to derive your local AnomaPay keyring.",
  },
  {
    n: "02",
    icon: BookLock,
    title: "Save payees & caps",
    body: "Store Pay Addresses, schedules, and limits in encrypted IndexedDB.",
  },
  {
    n: "03",
    icon: ShieldCheck,
    title: "Approve & send",
    body: "Type the payout, review the cap check, and sign.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#7EC4EA] focus:px-3.5 py-2 focus:text-sm focus:font-medium focus:text-[#06101C]"
      >
        Skip to content
      </a>

      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#06101C]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 group" aria-label="Manil home">
              <ManilLogo size={30} />
              <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                Manil
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#3DCDC0]/25 bg-[var(--shield-emerald-dim)] px-2.5 py-0.5 font-mono text-[10px] tracking-wide text-[#3DCDC0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3DCDC0] manil-pulse-dot" />
              BSC · AnomaPay v2
            </span>
          </div>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm text-[var(--text-secondary)] md:flex"
          >
            <a href="#problems" className="transition-colors hover:text-[var(--text-primary)]">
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
            className="manil-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-all active:scale-[0.98]"
          >
            Launch app
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 lg:pb-28 lg:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6 manil-reveal">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#7EC4EA]/25 bg-[var(--accent-sand-dim)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-sand)]">
                <Lock className="h-3 w-3" aria-hidden />
                BNB Chain · AnomaPay v2
              </div>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.5rem]">
                Remember who you pay.
                <span className="block text-[var(--text-secondary)]">
                  Keep it off BscScan.
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                Encrypted payee memory in your browser. Shielded payouts on BSC.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/app"
                  className="manil-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-all active:scale-[0.98]"
                >
                  Open Manil
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <a
                  href="#demo"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all hover:bg-[var(--bg-hover)] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 text-[var(--accent-sand)]" aria-hidden />
                  Watch the demo
                </a>
              </div>

              <p className="mt-6 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
                BSC mainnet only (no testnet). Live transfers need real USDT or USDC.
              </p>
            </div>

            {/* Product Stage Illustration */}
            <div className="lg:col-span-6 manil-reveal-delay-1" aria-hidden="true">
              <div className="rounded-2xl manil-surface p-4 sm:p-5">
                {/* Window chrome */}
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
                  <div className="flex items-center gap-2">
                    <ManilLogo size={20} />
                    <span className="text-xs font-medium text-[var(--text-primary)]">
                      Payment Agent
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3DCDC0]/25 bg-[var(--shield-emerald-dim)] px-2.5 py-0.5 font-mono text-[10px] text-[#3DCDC0]">
                    <Lock className="h-2.5 w-2.5" />
                    Nicknames only
                  </span>
                </div>

                {/* User bubble */}
                <div className="mt-4 flex justify-end">
                  <div className="rounded-2xl rounded-br-sm border border-[var(--border-strong)] bg-[#16324E] px-4 py-2.5 text-sm text-[var(--text-primary)] shadow-sm">
                    Pay Tunde 15 USDT every week
                  </div>
                </div>

                {/* Structured Proposal Card */}
                <div className="mt-3.5 rounded-xl border border-[var(--border-strong)] bg-[#081522] p-4 border-l-2 border-l-[#3DCDC0]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Schedule 15 USDT to Tunde (weekly)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#3DCDC0]/30 bg-[var(--shield-emerald-dim)] px-2 py-0.5 text-[10px] font-medium text-[#3DCDC0]">
                      <ShieldCheck className="h-3 w-3" />
                      Policy passed
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[#0E2034] p-3 font-mono text-[11px]">
                    <div>
                      <span className="block text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                        Payee
                      </span>
                      <span className="text-[var(--text-primary)]">Tunde</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                        Amount
                      </span>
                      <span className="tabular-nums text-[var(--accent-sand)]">15.00 USDT</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                        Cap check
                      </span>
                      <span className="tabular-nums text-[#3DCDC0]">$15 / $20 max</span>
                    </div>
                    <div className="col-span-3 border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[#3DCDC0]">
                      Pay Address resolved locally in IndexedDB · never sent to model
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="manil-btn-primary inline-flex rounded-lg px-3 py-1.5 text-xs font-medium">
                      Confirm & encrypt
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      BSC Mainnet · ~18s prove
                    </span>
                  </div>
                </div>

                {/* Compact Observer Comparison Strip */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[#081522] p-2.5 font-mono text-[10px]">
                  <div className="rounded-lg border border-[#F87171]/20 bg-[#F87171]/[0.04] px-2.5 py-2">
                    <div className="flex items-center gap-1 text-[#F87171] font-medium">
                      <Eye className="h-3 w-3" />
                      Plain BEP-20
                    </div>
                    <div className="mt-1 text-[var(--text-muted)] truncate">
                      0xYou → 0xTunde · 15 USDT
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#3DCDC0]/25 bg-[#3DCDC0]/[0.05] px-2.5 py-2">
                    <div className="flex items-center gap-1 text-[#3DCDC0] font-medium">
                      <EyeOff className="h-3 w-3" />
                      Manil · AnomaPay
                    </div>
                    <div className="mt-1 text-[#3DCDC0]/90 truncate">
                      Protocol Adapter · Hidden
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  Example draft. Open the app for live encryption and rules.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Simple Problem -> Solution Pairs */}
        <section id="problems" className="border-t border-[var(--border-subtle)] bg-[#081522]/70">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-sand)]">
                Three problems, three fixes
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                Repeat payouts leak privacy.
              </h2>
            </div>

            <ol className="mt-12 space-y-4">
              {PAIRS.map((pair) => (
                <li
                  key={pair.n}
                  className="grid gap-4 rounded-2xl manil-surface p-5 sm:p-6 md:grid-cols-[3.5rem_1fr_1fr] md:items-start md:gap-8 transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="font-mono text-sm font-medium text-[var(--accent-sand)] pt-0.5">
                    {pair.n}
                  </div>

                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F87171]/70" />
                      Problem · {pair.problemTitle}
                    </div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-primary)]">
                      {pair.problem}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#3DCDC0]/20 bg-[#3DCDC0]/[0.04] p-4 md:-m-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#3DCDC0]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#3DCDC0]" />
                      Solution · {pair.solutionTitle}
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                      {pair.solution}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-t border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-sand)]">
                  How it works
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                  Three steps. You always sign.
                </h2>
              </div>
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-sand)] hover:text-[var(--accent-sand-strong)] transition-colors"
              >
                Try the live workspace
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <li
                    key={step.n}
                    className="group rounded-2xl manil-surface p-6 transition-all hover:-translate-y-0.5 hover:border-[#7EC4EA]/35"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#7EC4EA]/25 bg-[var(--accent-sand-dim)] text-[var(--accent-sand)]">
                        <Icon className="h-4 w-4" aria-hidden />
                      </div>
                      <span className="font-mono text-xs text-[var(--text-muted)]">{step.n}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {step.body}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Honest Trust Note */}
        <section id="trust" className="border-t border-[var(--border-subtle)] bg-[#081522]/70">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--accent-sand)]">
                Trust model
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
                What is hidden, and what is not.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                Shielded transfers hide the payout on BscScan. Surrounding steps stay visible.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="rounded-2xl border border-[#3DCDC0]/25 bg-[radial-gradient(ellipse_at_top,rgba(61,205,192,0.12),transparent_65%),#0C1C2E] p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#3DCDC0]">
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  Hidden on a shielded transfer
                </div>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  <li>Recipient and amount on BscScan.</li>
                  <li>Sender identity (via Protocol Adapter).</li>
                  <li>Pay Addresses, schedules, and keys (encrypted locally).</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[#F5B942]/25 bg-[radial-gradient(ellipse_at_top,rgba(245,185,66,0.1),transparent_65%),#0C1C2E] p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F5B942]">
                  <Eye className="h-4 w-4" aria-hidden />
                  Still visible
                </div>
                <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  <li>Deposits (Mint) and withdrawals (Burn) on BSC.</li>
                  <li>Witness data during Anoma ZK proving.</li>
                  <li>Discovery key held by the Galileo indexer.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Demo Video Placeholder */}
        <section id="demo" className="border-t border-[var(--border-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="flex flex-col gap-5 rounded-2xl border border-dashed border-[var(--border-strong)] bg-white/[0.015] px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent-sand)]">
                  Demo · 2 min
                </span>
                <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Walkthrough video coming soon
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
                  Not recorded yet. Try the live workspace in the meantime.
                </p>
              </div>
              <Link
                href="/app"
                className="manil-btn-primary inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-all active:scale-[0.98]"
              >
                Open Manil
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[#050D18]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <ManilLogo size={24} />
            <p className="text-xs sm:text-sm">
              Manil · BNB Chain Privacy Hackathon (AnomaPay track)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-[var(--text-muted)]">
            <a
              href="https://github.com/onlysniper447-stack/manil"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--text-primary)] hover:underline"
            >
              GitHub
            </a>
            <span>[ADD_VIDEO_URL]</span>
            <Link
              href="/app"
              className="text-[var(--accent-sand)] transition-colors hover:text-[var(--accent-sand-strong)] hover:underline"
            >
              Launch app →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

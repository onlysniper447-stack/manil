"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { bsc } from "wagmi/chains";
import {
  Activity,
  ArrowDownToLine,
  CalendarClock,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sliders,
  Trash2,
  HelpCircle,
  KeyRound,
  LogOut,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { useManil } from "@/components/Providers";
import { generateSamplePayAddress, validatePayAddress } from "@/lib/anomapay/sdk";
import {
  Badge,
  Button,
  Card,
  CopyChip,
  EmptyState,
  Input,
  Skeleton,
} from "@/components/ui/primitives";

type TabId = "overview" | "vault" | "privacy" | "network";

export function PaymentsPanel({
  onOpenDeposit,
  embedded = false,
  onCloseDrawer,
}: {
  onOpenDeposit: () => void;
  embedded?: boolean;
  onCloseDrawer?: () => void;
}) {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending: connecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const wrongChain = isConnected && chainId !== bsc.id;
  const {
    network,
    refreshNetwork,
    payAddress,
    keyringMode,
    unlocking,
    unlockWithWallet,
    unlockLocalTestVault,
    lockVault,
    contacts,
    schedules,
    rules,
    intents,
    rawCiphertexts,
    addContact,
    removeContact,
    toggleScheduleStatus,
    removeSchedule,
    updateRules,
    setPendingChatPrompt,
  } = useManil();

  const [tab, setTab] = useState<TabId>("overview");

  const [newNick, setNewNick] = useState("");
  const [newPayAddr, setNewPayAddr] = useState("");
  const [newNote, setNewNote] = useState("");
  const [contactError, setContactError] = useState<string | null>(null);
  const [savingContact, setSavingContact] = useState(false);

  const [perCap, setPerCap] = useState(String(rules.perPaymentCapUsd));
  const [dailyCap, setDailyCap] = useState(String(rules.dailyCapUsd));
  const [savedRulesFlash, setSavedRulesFlash] = useState(false);

  useEffect(() => {
    setPerCap(String(rules.perPaymentCapUsd));
    setDailyCap(String(rules.dailyCapUsd));
  }, [rules.perPaymentCapUsd, rules.dailyCapUsd]);

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    setContactError(null);
    if (!newNick.trim()) {
      setContactError("Nickname is required.");
      return;
    }
    setSavingContact(true);
    try {
      const ok = await validatePayAddress(newPayAddr.trim());
      if (!ok) {
        setContactError(
          "That Pay Address did not pass the AnomaPay checksum. Check that you copied the whole string."
        );
        return;
      }
      await addContact({
        nickname: newNick.trim(),
        payAddress: newPayAddr.trim(),
        note: newNote.trim() || undefined,
      });
      setNewNick("");
      setNewPayAddr("");
      setNewNote("");
    } finally {
      setSavingContact(false);
    }
  }

  async function handleSaveRules(e: React.FormEvent) {
    e.preventDefault();
    const p = Number.parseFloat(perCap);
    const d = Number.parseFloat(dailyCap);
    if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(d) || d <= 0) return;
    await updateRules({ perPaymentCapUsd: p, dailyCapUsd: d });
    setSavedRulesFlash(true);
    setTimeout(() => setSavedRulesFlash(false), 1800);
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Vault", icon: <Shield className="w-3.5 h-3.5" /> },
    { id: "vault", label: "Rules", icon: <Users className="w-3.5 h-3.5" /> },
    { id: "privacy", label: "Privacy", icon: <EyeOff className="w-3.5 h-3.5" /> },
    { id: "network", label: "Settings", icon: <Settings className="w-3.5 h-3.5" /> },
  ];

  const inner = (
    <>
      <div className="px-3.5 pt-3.5 pb-3 border-b border-[var(--border-subtle)] bg-white/[0.015]">
        <div role="tablist" aria-label="Vault sections" className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#06101C] border border-[var(--border-subtle)]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 px-2 text-xs font-medium transition-all cursor-pointer ${
                tab === t.id
                  ? "bg-[#16324E] text-[var(--text-primary)] shadow-sm border border-[var(--border-strong)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {tab === "overview" && (
          <>
            <div className="rounded-2xl manil-vault-card p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-sand)]">
                    Shielded Pool · BSC (56)
                  </span>
                  <div className="text-3xl font-semibold tracking-tight tabular-nums mt-1 text-[var(--text-primary)]">
                    $0.00
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    0.00 USDT · 0.00 USDC shielded
                  </p>
                </div>
                <Button size="sm" variant="primary" onClick={onOpenDeposit}>
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  Deposit
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)]">
                {network.loading ? <Skeleton className="h-3.5 w-28" /> : <span className="tabular-nums">BSC USDT: ${(network.pricesUsd.USDT ?? 1).toFixed(4)}</span>}
                {network.loading ? <Skeleton className="h-3.5 w-20" /> : <span className="tabular-nums">USDC: ${(network.pricesUsd.USDC ?? 1).toFixed(4)}</span>}
                <Badge tone={keyringMode === "wallet" ? "shield" : "sand"}>
                  {keyringMode === "wallet" ? "Wallet Keyring" : "Local test vault — cannot hold funds"}
                </Badge>
              </div>

              {payAddress && (
                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="text-[var(--text-muted)]">Your Pay Address</span>
                  <CopyChip value={payAddress} />
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#0E2034] border border-[var(--border-subtle)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
                <div className="text-[11px] text-[var(--text-muted)]">Saved Payees</div>
                <div className="text-lg font-semibold tabular-nums mt-0.5">{contacts.length}</div>
              </div>
              <div className="rounded-xl bg-[#0E2034] border border-[var(--border-subtle)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
                <div className="text-[11px] text-[var(--text-muted)]">Per-Pay Cap</div>
                <div className="text-lg font-semibold tabular-nums mt-0.5 text-[var(--accent-sand)]">
                  ${rules.perPaymentCapUsd}
                </div>
              </div>
              <div className="rounded-xl bg-[#0E2034] border border-[var(--border-subtle)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
                <div className="text-[11px] text-[var(--text-muted)]">Daily Cap</div>
                <div className="text-lg font-semibold tabular-nums mt-0.5">${rules.dailyCapUsd}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Recurring Schedules ({schedules.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setTab("vault")}
                  className="text-xs text-[var(--accent-sand)] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>
              {schedules.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock className="w-4 h-4" />}
                  title="No schedules yet"
                  description='Try "Pay Tunde 15 USDT every week".'
                />
              ) : (
                <div className="space-y-2">
                  {schedules.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium truncate">{s.nickname}</span>
                          <Badge tone={s.status === "active" ? "shield" : "neutral"}>{s.cadence}</Badge>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                          {s.amount} {s.token} · Next due {new Date(s.nextDueAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="shield"
                        onClick={() => setPendingChatPrompt(`Pay ${s.nickname} ${s.amount} ${s.token}`)}
                      >
                        Trigger
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Encrypted Intent Log ({intents.length})
              </h3>
              {intents.length === 0 ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[#0A1828] p-3 text-xs text-[var(--text-muted)]">
                  Proposed, approved, and blocked actions appear here.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {intents.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-[#10243A] border border-[var(--border-subtle)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[var(--text-primary)]">{item.prompt}</div>
                        <div className="text-[10px] text-[var(--text-muted)] font-mono">
                          {new Date(item.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                      <Badge
                        tone={
                          item.status === "completed"
                            ? "shield"
                            : item.status === "blocked"
                              ? "danger"
                              : item.status === "approved_needs_funds"
                                ? "warn"
                                : "neutral"
                        }
                      >
                        {item.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {tab === "vault" && (
          <>
            <form
              onSubmit={handleAddContact}
              className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
                  Save Recipient (Encrypted Locally)
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const name = newNick.trim() || "Kemi";
                    if (!newNick.trim()) setNewNick(name);
                    setNewPayAddr(await generateSamplePayAddress(name));
                    setContactError(null);
                  }}
                  className="text-[11px] text-[var(--accent-sand)] hover:underline cursor-pointer"
                >
                  Fill non-fundable test address
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Nickname, like Kemi"
                  value={newNick}
                  onChange={(e) => setNewNick(e.target.value)}
                />
                <Input
                  placeholder="Note (e.g. Designer)"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                />
              </div>
              <Input
                placeholder="184-char Pay Address (sample addresses are non-fundable)"
                value={newPayAddr}
                onChange={(e) => setNewPayAddr(e.target.value)}
                className="font-mono text-xs"
              />
              {contactError && <p className="text-xs text-[#F87171]">{contactError}</p>}
              <Button size="sm" variant="primary" type="submit" disabled={savingContact}>
                {savingContact ? "Validating…" : "Save payee"}
              </Button>
            </form>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Contacts ({contacts.length})
              </h3>
              {contacts.length === 0 ? (
                <EmptyState
                  icon={<Users className="w-4 h-4" />}
                  title="No saved payees"
                  description="Add a payee above to pay by nickname."
                />
              ) : (
                <div className="space-y-2">
                  {contacts.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{c.nickname}</span>
                          {c.note && <span className="text-xs text-[var(--text-muted)]">· {c.note}</span>}
                        </div>
                        <div className="mt-1">
                          <CopyChip value={c.payAddress} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setPendingChatPrompt(`Pay ${c.nickname} 1 USDT`)}
                        >
                          Pay
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeContact(c.id)}
                          title="Delete contact"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleSaveRules}
              className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
                  Spending rules
                </span>
                {savedRulesFlash && (
                  <Badge tone="shield">
                    <CheckCircle2 className="w-3 h-3" />
                    Encrypted
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                    Per-payment cap (USD)
                  </label>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={perCap}
                    onChange={(e) => setPerCap(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--text-muted)] mb-1">
                    Daily 24h cap (USD)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    value={dailyCap}
                    onChange={(e) => setDailyCap(e.target.value)}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rules.requireExtraConfirmNewPayee}
                  onChange={(e) =>
                    updateRules({ requireExtraConfirmNewPayee: e.target.checked })
                  }
                  className="accent-[#7EC4EA]"
                />
                Require extra confirmation for first-time payees
              </label>
              <Button size="sm" variant="secondary" type="submit">
                Save rules
              </Button>
            </form>

            {schedules.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Schedules ({schedules.length})
                </h3>
                {schedules.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-sm">
                        {s.nickname} · {s.amount} {s.token}
                      </div>
                      <div className="text-[var(--text-muted)]">
                        {s.cadence} · {s.status}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => toggleScheduleStatus(s.id)}>
                        {s.status === "active" ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => removeSchedule(s.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "privacy" && (
          <>
            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-sand)]">
                  BscScan Observer Comparison
                </h3>
                {network.bscRaw && (
                  <a
                    href={`https://bscscan.com/address/${network.bscRaw.protocolAdapterAddress}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Protocol Adapter
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-[#0C1C2E] border border-[#F87171]/25 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-[#F87171]">
                    <Eye className="w-3.5 h-3.5" />
                    Plain BEP-20 Transfer
                  </div>
                  <div className="font-mono text-[11px] space-y-1 text-[var(--text-secondary)]">
                    <div>From: <span className="text-[#FCA5A5]">0xYourWallet</span></div>
                    <div>To: <span className="text-[#FCA5A5]">0xKemiWallet</span></div>
                    <div>Token: <span className="text-[#FCA5A5]">USDT</span></div>
                    <div>Amount: <span className="text-[#FCA5A5]">1.00</span></div>
                  </div>
                </div>

                <div className="rounded-lg bg-[#0C1C2E] border border-[#3DCDC0]/30 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-[#3DCDC0]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Manil via AnomaPay
                  </div>
                  <div className="font-mono text-[11px] space-y-1 text-[var(--text-secondary)]">
                    <div>From: <span className="text-[#3DCDC0]">Hidden (Relayer)</span></div>
                    <div>To: <span className="text-[#3DCDC0]">Hidden (Shielded)</span></div>
                    <div>Token: <span className="text-[#3DCDC0]">Encrypted</span></div>
                    <div>Amount: <span className="text-[#3DCDC0]">Encrypted</span></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#3DCDC0]" />
                  Live IndexedDB Ciphertext Proof
                </h3>
                <Badge tone="shield">AES-GCM · SDK encryptJson</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Your contacts, Pay Addresses, schedules, and spending rules are encrypted with your keyring key before touching IndexedDB. Nothing readable is written to localStorage or any server.
              </p>
              <div className="space-y-2 pt-1">
                {rawCiphertexts.map((rec) => (
                  <div
                    key={rec.collection}
                    className="rounded-lg bg-[#081522] border border-[var(--border-subtle)] p-2.5 font-mono text-[11px]"
                  >
                    <div className="flex items-center justify-between text-[var(--text-secondary)] mb-1">
                      <span className="text-[var(--accent-sand)]">{rec.collection}</span>
                      <span>{rec.bytes} bytes</span>
                    </div>
                    <div className="text-[var(--text-muted)] break-all leading-snug">{rec.preview}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-2 text-xs">
              <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
                Trust model
              </h3>
              <ul className="space-y-1.5 text-[var(--text-secondary)] leading-relaxed list-disc pl-4">
                <li><strong className="text-[var(--text-primary)]">Deposits & withdrawals:</strong> public on BSC.</li>
                <li><strong className="text-[var(--text-primary)]">Anoma prover:</strong> briefly sees witness data to build proofs; cannot spend.</li>
                <li><strong className="text-[var(--text-primary)]">Galileo indexer:</strong> holds discovery key to scan incoming notes.</li>
                <li><strong className="text-[var(--text-primary)]">LLM proxy:</strong> nicknames, amounts, and caps only.</li>
              </ul>
            </div>
          </>
        )}

        {tab === "network" && (
          <>
            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Wallet & Vault
                </h3>
                <Badge tone={keyringMode === "wallet" ? "shield" : keyringMode === "local-test" ? "sand" : "neutral"}>
                  {keyringMode === "wallet" ? "Wallet Keyring" : keyringMode === "local-test" ? "Local test vault — cannot hold funds" : "Locked"}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                {!isConnected ? (
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={connecting}
                    onClick={() => {
                      const injectedConn = connectors[0];
                      if (injectedConn) connect({ connector: injectedConn, chainId: bsc.id });
                    }}
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    {connecting ? "Connecting…" : "Connect BSC"}
                  </Button>
                ) : wrongChain ? (
                  <Button size="sm" variant="danger" onClick={() => switchChain({ chainId: bsc.id })}>
                    Switch to BSC
                  </Button>
                ) : (
                  <>
                    {keyringMode !== "wallet" && (
                      <Button size="sm" variant="shield" disabled={unlocking} onClick={unlockWithWallet}>
                        <KeyRound className="w-3.5 h-3.5" />
                        {unlocking ? "Signing…" : "Derive Keyring"}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        disconnect();
                        lockVault();
                      }}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Disconnect
                    </Button>
                  </>
                )}
                <Button size="sm" variant="secondary" onClick={onOpenDeposit}>
                  <ArrowDownToLine className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
                  Deposit
                </Button>
                {keyringMode === "locked" ? (
                  <Button size="sm" variant="secondary" disabled={unlocking} onClick={unlockLocalTestVault}>
                    <Lock className="w-3.5 h-3.5" />
                    Unlock Vault
                  </Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={lockVault}>
                    <Lock className="w-3.5 h-3.5" />
                    Lock Vault
                  </Button>
                )}
              </div>
              {isConnected && address && (
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Connected wallet</span>
                  <CopyChip value={address} label={address.slice(0, 6) + "…" + address.slice(-4)} />
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Live AnomaPay v2 Probe
                </h3>
                <Button size="sm" variant="ghost" onClick={refreshNetwork}>
                  <RefreshCw className={`w-3.5 h-3.5 ${network.loading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>

              {network.error ? (
                <div className="rounded-lg bg-[var(--warn-amber-dim)] border border-[#FBBF24]/25 p-3 text-xs text-[#FDE68A]">
                  {network.error}
                </div>
              ) : (
                <div className="space-y-2 text-xs font-mono">
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">Backend</span>
                    <span className="text-[#3DCDC0]">
                      v{network.backendHealth?.version ?? "n/a"} ({network.backendHealth?.api_version ?? "v2"})
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">Transactions enabled</span>
                    <span>{String(network.backendHealth?.transactions_enabled ?? false)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">Galileo Indexer</span>
                    <span className="text-[#3DCDC0]">
                      v{network.indexerHealth?.version ?? "n/a"} · BSC #{network.bscIndexedBlock?.toLocaleString() ?? "n/a"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">BSC Chain / Testnet</span>
                    <span>56 · mainnet only (no testnet)</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)]">SDK Version</span>
                    <span>@anomaorg/anoma-app-sdk@2.0.1</span>
                  </div>
                  {network.bscRaw && (
                    <>
                      <div className="pt-2 space-y-1.5">
                        <div className="text-[var(--text-muted)]">Protocol Adapter (BSC)</div>
                        <CopyChip value={network.bscRaw.protocolAdapterAddress} />
                      </div>
                      <div className="pt-1 space-y-1.5">
                        <div className="text-[var(--text-muted)]">Forwarder (BSC)</div>
                        <CopyChip value={network.bscRaw.forwarderAddress} />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-2 text-xs">
              <h3 className="font-semibold text-[var(--text-primary)]">AnomaPay v2 Integration Status</h3>
              <ul className="space-y-1.5 text-[var(--text-secondary)]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#3DCDC0] shrink-0" />
                  Live BSC config, prices, Permit2 allowance, wallet balances & CORS
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#3DCDC0] shrink-0" />
                  SDK 2.0.1 keyring derivation, 184-char Pay Address & AES-GCM vault
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#3DCDC0] shrink-0" />
                  Confirmed v2 wire schema (HTTP 200 on /estimate-duration & /estimate-fee) + Galileo x-discovery-key header
                </li>
                <li className="flex items-center gap-2">
                  <Badge tone="warn">Pending Funds</Badge>
                  Live BSC Permit2 deposit & shielded transfer submit (requires real BSC USDT/USDC)
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-[#10243A] border border-[var(--border-subtle)] p-4 space-y-2.5 text-xs">
              <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
                About Manil
              </h3>
              <p className="text-[var(--text-secondary)] leading-relaxed">
                Encrypted local payment memory with shielded AnomaPay transfers on BSC mainnet.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-[11px]">
                <Link
                  href="/"
                  onClick={onCloseDrawer}
                  className="text-[var(--accent-sand)] hover:text-[var(--accent-sand-strong)] hover:underline"
                >
                  Homepage
                </Link>
                <a
                  href="https://github.com/onlysniper447-stack/manil"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--accent-sand)] hover:text-[var(--accent-sand-strong)] hover:underline"
                >
                  GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );

  if (embedded) {
    return <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{inner}</div>;
  }

  return (
    <Card className="flex flex-col h-[calc(100vh-9.5rem)] lg:h-[calc(100vh-6rem)] min-h-[520px] overflow-hidden">
      {inner}
    </Card>
  );
}

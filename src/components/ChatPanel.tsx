"use client";

import { buildAgentRequestPayload } from "@/lib/agent/sanitize";
import { reconcileAgentProposal } from "@/lib/agent/reconcile";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  Bot,
  CalendarClock,
  CheckCircle2,
  Lock,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import { useManil } from "@/components/Providers";
import { computeNextDueAt, evaluatePaymentPolicy } from "@/lib/policy/engine";
import { generateSamplePayAddress, validatePayAddress } from "@/lib/anomapay/sdk";
import { Badge, Button, Card, Input } from "@/components/ui/primitives";
import type { AgentProposal, ChatMessage, TokenSymbol } from "@/lib/types";

const STARTER_PROMPTS = [
  {
    label: "Set a spending cap",
    prompt: "Cap each payment at 5 USDT, and 20 USDT a day",
  },
  {
    label: "Pay a saved payee",
    prompt: "Send Kemi 2 USDT",
  },
  {
    label: "See a cap stop a payment",
    prompt: "Send Kemi 40 USDT",
  },
  {
    label: "Set up a weekly payment",
    prompt: "Pay Tunde 15 USDT every week",
  },
];

export function ChatPanel({ onOpenDeposit }: { onOpenDeposit: () => void }) {
  const {
    network,
    contacts,
    rules,
    intents,
    addContact,
    addSchedule,
    updateRules,
    logIntent,
    pendingChatPrompt,
    setPendingChatPrompt,
  } = useManil();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [inlinePayAddr, setInlinePayAddr] = useState<Record<string, string>>({});
  const [inlineError, setInlineError] = useState<Record<string, string>>({});
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending]);

  useEffect(() => {
    if (pendingChatPrompt) {
      const p = pendingChatPrompt;
      setPendingChatPrompt(null);
      handleSend(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingChatPrompt]);

  async function handleSend(textOverride?: string) {
    const raw = (textOverride ?? input).trim();
    if (!raw || sending) return;
    if (!textOverride) setInput("");

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: raw,
      createdAt: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);

    try {
      // Build minimal scrubbed payload: no payment history, caps only when limit is mentioned,
      // known contact Pay Addresses replaced with [CONTACT] client-side.
      const payload = buildAgentRequestPayload({
        rawMessage: raw,
        contacts,
        rules,
      });
      const safeMessage = payload.message;

      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Agent request failed");

      const reconciled = data.proposal
        ? reconcileAgentProposal({
            message: raw,
            proposal: data.proposal,
            reply: typeof data.reply === "string" ? data.reply : "",
            context: {
              knownNicknames: contacts.map((c) => c.nickname),
              perPaymentCapUsd: rules.perPaymentCapUsd,
              dailyCapUsd: rules.dailyCapUsd,
            },
          })
        : null;
      const proposal: AgentProposal | undefined = reconciled?.proposal ?? data.proposal;
      if (reconciled) data.reply = reconciled.reply;
      let policy = undefined;
      let proposalState: ChatMessage["proposalState"] = "pending";

      if (proposal?.type === "propose_payment") {
        const tokenPrice =
          network.pricesUsd[proposal.token ?? "USDT"] ?? 1;
        policy = evaluatePaymentPolicy({
          proposal,
          contacts,
          rules,
          intents,
          tokenUsdPrice: tokenPrice,
        });
        if (!policy.allowed) {
          proposalState = "blocked";
          await logIntent({
            prompt: safeMessage,
            actionType: "propose_payment",
            nickname: proposal.nickname,
            amount: proposal.amount,
            token: proposal.token,
            status: "blocked",
            policyReason: policy.reasons.join(" "),
          });
        }
      } else if (proposal?.type === "recall_history" || proposal?.type === "answer") {
        proposalState = "executed";
      }

      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: data.reply,
        createdAt: Date.now(),
        engine: data.engine,
        model: data.model,
        proposal,
        policy,
        proposalState,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: "assistant",
          content: err instanceof Error ? err.message : "Could not reach agent route.",
          createdAt: Date.now(),
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function handleApproveProposal(msg: ChatMessage) {
    if (!msg.proposal) return;
    const p = msg.proposal;

    if (p.type === "set_limit") {
      await updateRules({
        ...(p.perPaymentCapUsd !== undefined ? { perPaymentCapUsd: p.perPaymentCapUsd } : {}),
        ...(p.dailyCapUsd !== undefined ? { dailyCapUsd: p.dailyCapUsd } : {}),
      });
      await logIntent({
        prompt: p.summary,
        actionType: "set_limit",
        status: "completed",
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? { ...m, proposalState: "executed", executionNote: "Spending rules encrypted and saved locally." }
            : m
        )
      );
      return;
    }

    if (p.type === "create_schedule" && p.nickname && p.amount) {
      const cadence = p.cadence ?? "weekly";
      await addSchedule({
        nickname: p.nickname,
        amount: p.amount,
        token: (p.token ?? "USDT") as TokenSymbol,
        cadence,
        nextDueAt: computeNextDueAt(cadence),
        status: "active",
      });
      await logIntent({
        prompt: p.summary,
        actionType: "create_schedule",
        nickname: p.nickname,
        amount: p.amount,
        token: p.token,
        status: "completed",
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? { ...m, proposalState: "executed", executionNote: `Recurring ${cadence} schedule saved to encrypted vault.` }
            : m
        )
      );
      return;
    }

    if (p.type === "add_contact" && p.nickname) {
      const candidate = (inlinePayAddr[msg.id] ?? "").trim();
      const valid = await validatePayAddress(candidate);
      if (!valid) {
        setInlineError((e) => ({
          ...e,
          [msg.id]: "Invalid AnomaPay Pay Address. Must pass SDK 2.0.1 isValidPayAddress() checksum.",
        }));
        return;
      }
      setInlineError((e) => ({ ...e, [msg.id]: "" }));
      await addContact({
        nickname: p.nickname,
        payAddress: candidate,
        note: p.note,
      });
      await logIntent({
        prompt: p.summary,
        actionType: "add_contact",
        nickname: p.nickname,
        status: "completed",
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? { ...m, proposalState: "executed", executionNote: `Saved ${p.nickname}'s Pay Address to encrypted IndexedDB.` }
            : m
        )
      );
      return;
    }

    if (p.type === "propose_payment") {
      // Re-run policy check deterministically at approval time
      const policy = evaluatePaymentPolicy({
        proposal: p,
        contacts,
        rules,
        intents,
        tokenUsdPrice: network.pricesUsd[p.token ?? "USDT"] ?? 1,
      });
      if (!policy.allowed) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id ? { ...m, policy, proposalState: "blocked" } : m
          )
        );
        return;
      }

      // Honest Phase A boundary: no funded shielded BSC resources in pool yet.
      const parsedAmount = Number.parseFloat(p.amount ?? "0");
      const token = p.token ?? "USDT";
      const usdPrice =
        token === "USDT" || token === "USDC"
          ? 1
          : (network.pricesUsd[token] ?? 1);
      const convertedAmount = Number.isNaN(parsedAmount)
        ? Number.NaN
        : parsedAmount * usdPrice;
      const amountUsd = Number.isFinite(convertedAmount) ? convertedAmount : undefined;

      await logIntent({
        prompt: p.summary,
        actionType: "propose_payment",
        nickname: p.nickname,
        amount: p.amount,
        amountUsd,
        token: p.token,
        status: "approved_needs_funds",
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? {
                ...m,
                proposalState: "needs_funds",
                executionNote:
                  "Rules passed. Shielded balance is $0; deposit BSC USDT or USDC to submit.",
              }
            : m
        )
      );
    }
  }

  function handleRejectProposal(msgId: string, proposal?: AgentProposal) {
    if (proposal) {
      logIntent({
        prompt: proposal.summary,
        actionType: proposal.type,
        nickname: proposal.nickname,
        amount: proposal.amount,
        token: proposal.token,
        status: "rejected",
      });
    }
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, proposalState: "rejected", executionNote: "Dismissed by user." }
          : m
      )
    );
  }

  return (
    <Card className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[520px] overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 bg-[#081320]">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            Payment Agent
          </h2>
          <p className="text-xs text-[var(--text-muted)] truncate">
            Local rules · You always sign
          </p>
        </div>
        <Badge tone="shield" className="shrink-0">
          <Lock className="w-3 h-3" aria-hidden="true" />
          Nicknames only
        </Badge>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
        {messages.length === 0 ? (
          <div className="min-h-full flex flex-col justify-start sm:justify-center max-w-xl mx-auto py-3 sm:py-6 manil-reveal">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[var(--accent-sand)] mb-2">
              <Shield className="w-3.5 h-3.5" />
              Private payments
            </div>
            <h3 className="text-2xl font-semibold leading-[1.18] tracking-[-0.025em] text-[var(--text-primary)]">
              Pay repeat contacts off BscScan.
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mt-2.5 leading-relaxed">
              Save payees once. Type what to send, check caps, and sign.
            </p>

            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#081522]/70">
              <div className="px-4 pt-3 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                Try one of these
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSend(item.prompt)}
                  className="w-full text-left px-4 py-3 hover:bg-[#14304A]/70 transition-colors cursor-pointer group flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)]">{item.label}</div>
                    <div className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                      {item.prompt}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[var(--accent-sand)] opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3DCDC0]" />
                Local AES-GCM
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7EC4EA]" />
                Local caps
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                You sign
              </span>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#173552] text-[var(--text-primary)] border border-[var(--border-strong)] rounded-br-sm"
                    : "bg-[#10243A] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-bl-sm"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="flex items-center gap-2 mb-1.5 text-[11px] text-[var(--text-muted)]">
                    <Bot className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
                    <span>Manil</span>
                    {msg.engine === "local-parser" && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.04] border border-[var(--border-subtle)]">
                        Local parser, no model key
                      </span>
                    )}
                    {msg.engine === "llm" && msg.model && (
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--shield-emerald-dim)] text-[#3DCDC0]">
                        {msg.model}
                      </span>
                    )}
                  </div>
                )}
                <p className="whitespace-pre-line">{msg.content}</p>
              </div>

              {/* Structured Proposal Card */}
              {msg.proposal && msg.proposal.type !== "answer" && (
                <div className={`w-full max-w-[92%] mt-2.5 rounded-xl bg-[#081522] border border-[var(--border-strong)] border-l-2 p-4 space-y-3  ${msg.proposalState === "blocked" ? "border-l-[#F87171]" : msg.proposalState === "executed" || msg.policy?.allowed ? "border-l-[#3DCDC0]" : "border-l-[#7EC4EA]"}`}>
                  {/* Proposal Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                      {msg.proposal.type === "propose_payment" && (
                        <Shield className="w-4 h-4 text-[var(--shield-emerald)]" />
                      )}
                      {msg.proposal.type === "create_schedule" && (
                        <CalendarClock className="w-4 h-4 text-[var(--accent-sand)]" />
                      )}
                      {msg.proposal.type === "add_contact" && (
                        <UserPlus className="w-4 h-4 text-[var(--accent-sand)]" />
                      )}
                      <span>{msg.proposal.summary}</span>
                    </div>
                    {msg.proposalState === "blocked" && (
                      <Badge tone="danger">
                        <ShieldAlert className="w-3 h-3" />
                        Blocked by Policy
                      </Badge>
                    )}
                    {msg.proposalState === "executed" && (
                      <Badge tone="shield">
                        <CheckCircle2 className="w-3 h-3" />
                        Saved
                      </Badge>
                    )}
                    {msg.proposalState === "needs_funds" && (
                      <Badge tone="warn">
                        <Wallet className="w-3 h-3" />
                        Needs Funded BSC Wallet
                      </Badge>
                    )}
                    {msg.proposalState === "rejected" && (
                      <Badge tone="neutral">Dismissed</Badge>
                    )}
                    {msg.proposalState === "pending" && msg.policy?.allowed && (
                      <Badge tone="shield">
                        <ShieldCheck className="w-3 h-3" />
                        Policy Passed
                      </Badge>
                    )}
                  </div>

                  {/* Payment details & Policy evaluation */}
                  {msg.proposal.type === "propose_payment" && (
                    <div className="space-y-2 text-xs">
                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#081522] border border-[var(--border-subtle)] p-2.5 font-mono">
                        <div>
                          <span className="text-[var(--text-muted)] block text-[10px]">RECIPIENT</span>
                          <span>{msg.proposal.nickname}</span>
                        </div>
                        <div>
                          <span className="text-[var(--text-muted)] block text-[10px]">AMOUNT</span>
                          <span className="tabular-nums text-[var(--accent-sand)]">
                            {msg.proposal.amount} {msg.proposal.token ?? "USDT"}
                          </span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-[var(--border-subtle)]">
                          <span className="text-[var(--text-muted)] block text-[10px]">
                            LOCAL PAY ADDRESS RESOLUTION
                          </span>
                          {msg.policy?.resolvedContact ? (
                            <span className="text-[#3DCDC0]">
                              Resolved locally: {msg.policy.resolvedContact.payAddress.slice(0, 16)}…
                              {msg.policy.resolvedContact.payAddress.slice(-8)}
                            </span>
                          ) : (
                            <span className="text-[#F87171]">Not found in encrypted contacts</span>
                          )}
                        </div>
                      </div>

                      {msg.policy && !msg.policy.allowed && (
                        <div className="rounded-lg bg-[var(--danger-coral-dim)] border border-[#F87171]/30 p-2.5 text-[#FCA5A5] space-y-1">
                          <div className="font-medium flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Blocked by spending rules
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5 opacity-90">
                            {msg.policy.reasons.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {msg.policy?.allowed && msg.policy.requiresExtraConfirmation && (
                        <div className="rounded-lg bg-[var(--warn-amber-dim)] border border-[#FBBF24]/25 px-2.5 py-2 text-[#FDE68A]">
                          First payout to {msg.proposal.nickname}. Extra confirmation active.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Add contact inline local Pay Address input */}
                  {msg.proposal.type === "add_contact" && msg.proposalState === "pending" && (
                    <div className="space-y-2">
                      <Input
                        placeholder="Paste 184-char AnomaPay Pay Address (stays in browser)"
                        value={inlinePayAddr[msg.id] ?? ""}
                        onChange={(e) =>
                          setInlinePayAddr((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        className="font-mono text-xs"
                      />
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={async () => {
                            const sample = await generateSamplePayAddress(
                              msg.proposal?.nickname ?? "contact"
                            );
                            setInlinePayAddr((prev) => ({ ...prev, [msg.id]: sample }));
                          }}
                          className="text-[11px] text-[var(--accent-sand)] hover:underline cursor-pointer"
                        >
                          Generate valid SDK test Pay Address for {msg.proposal.nickname}
                        </button>
                      </div>
                      {inlineError[msg.id] && (
                        <p className="text-xs text-[#F87171]">{inlineError[msg.id]}</p>
                      )}
                    </div>
                  )}

                  {/* Recall history inline results */}
                  {msg.proposal.type === "recall_history" && (
                    <div className="rounded-lg bg-[#081522] border border-[var(--border-subtle)] p-3 text-xs space-y-1.5">
                      {(() => {
                        const nick = msg.proposal.filterNickname?.toLowerCase();
                        const matched = intents.filter((i) =>
                          nick ? i.nickname?.toLowerCase() === nick : true
                        );
                        if (matched.length === 0) {
                          return (
                            <p className="text-[var(--text-muted)]">
                              No recorded payment intents in your encrypted vault yet.
                            </p>
                          );
                        }
                        return matched.slice(0, 6).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 py-1 border-b border-[var(--border-subtle)] last:border-0"
                          >
                            <span className="truncate text-[var(--text-primary)]">
                              {item.prompt}
                            </span>
                            <Badge
                              tone={
                                item.status === "completed"
                                  ? "shield"
                                  : item.status === "blocked"
                                    ? "danger"
                                    : "neutral"
                              }
                            >
                              {item.status}
                            </Badge>
                          </div>
                        ));
                      })()}
                    </div>
                  )}

                  {/* Execution note */}
                  {msg.executionNote && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {msg.executionNote}
                    </p>
                  )}

                  {/* Action Buttons */}
                  {msg.proposalState === "pending" && (
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleApproveProposal(msg)}
                      >
                        {msg.proposal.type === "propose_payment"
                          ? "Approve & Build Shielded Tx"
                          : "Confirm & Encrypt"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRejectProposal(msg.id, msg.proposal)}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}

                  {msg.proposalState === "needs_funds" && (
                    <div className="flex items-center gap-2 pt-1">
                      <Button size="sm" variant="shield" onClick={onOpenDeposit}>
                        Open BSC Permit2 Deposit
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pl-1">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-sand)] animate-pulse" />
            Proposing structured action…
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-4 border-t border-[var(--border-subtle)] bg-[#081522]/90"
      >
        <div className="flex items-center gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Try "Send Kemi 2 USDT" or "Who have I paid?"'
            className="flex-1 bg-[#10243A]"
          />
          <Button
            type="submit"
            variant="primary"
            disabled={!input.trim() || sending}
            className="px-3"
          >
            <ArrowUp className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </Card>
  );
}

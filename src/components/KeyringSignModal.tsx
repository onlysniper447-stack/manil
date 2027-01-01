"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Info, KeyRound } from "lucide-react";
import { Button, Modal } from "@/components/ui/primitives";

const V2_NOTICE_KEY = "manil:v2-vault-notice-dismissed";

export function KeyringSignModal({
  open,
  message,
  signing,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  message: string;
  signing: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [showV2Notice, setShowV2Notice] = useState(false);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    try {
      setShowV2Notice(window.localStorage.getItem(V2_NOTICE_KEY) !== "1");
    } catch {
      setShowV2Notice(true);
    }
  }, [open]);

  function dismissV2Notice() {
    setShowV2Notice(false);
    try {
      window.localStorage.setItem(V2_NOTICE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Verify keyring signature"
      subtitle="Review the exact message before signing in your wallet."
    >
      <div className="space-y-4">
        <div className="rounded-lg bg-[var(--warn-amber-dim)] border border-[#FBBF24]/30 p-3 text-xs text-[#FDE68A] flex gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" />
          <div>
            <p className="font-semibold">Only sign this on manil-pay.netlify.app.</p>
            <p className="opacity-85 mt-0.5">
              This signature derives your shielded keyring locally. Never sign it on another domain.
            </p>
          </div>
        </div>

        {showV2Notice && (
          <div className="rounded-lg bg-[#10243A] border border-[#7EC4EA]/30 p-3 text-xs text-[var(--text-secondary)] flex items-start justify-between gap-2.5">
            <div className="flex gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-sand)]" />
              <p>
                Keyring format upgraded to <strong className="text-[var(--text-primary)]">manil-keyring:v2</strong>. Any v1 vaults need re-signing and aren&apos;t readable under v2.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissV2Notice}
              className="text-[11px] text-[var(--accent-sand)] hover:underline shrink-0 cursor-pointer"
            >
              Got it
            </button>
          </div>
        )}

        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
            Message to sign
          </div>
          <pre className="rounded-lg bg-[#081522] border border-[var(--border-subtle)] p-3 text-xs font-mono text-[var(--text-primary)] whitespace-pre-wrap break-all leading-relaxed">
            {message}
          </pre>
        </div>

        {error && (
          <div className="rounded-lg bg-[var(--danger-coral-dim)] border border-[#F87171]/30 p-3 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose} disabled={signing}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm} disabled={signing}>
            <KeyRound className="w-3.5 h-3.5" />
            {signing ? "Waiting for wallet…" : "Sign in Wallet"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

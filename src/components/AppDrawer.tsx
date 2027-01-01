"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { ManilLogo } from "@/components/ui/primitives";
import { PaymentsPanel } from "@/components/PaymentsPanel";

interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenDeposit: () => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AppDrawer({ open, onClose, onOpenDeposit, returnFocusRef }: AppDrawerProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const focusTimer = window.setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 30);

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
          return;
        }
        if (e.key !== "Tab" || !panelRef.current) return;
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panelRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      };

      document.addEventListener("keydown", onKeyDown);
      return () => {
        window.clearTimeout(focusTimer);
        document.body.style.overflow = prevOverflow;
        document.removeEventListener("keydown", onKeyDown);
      };
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef.current?.focus();
    }
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" aria-hidden={false}>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#030912]/75"
      />

      <div
        id="manil-drawer"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Vault and Settings"
        className="fixed top-0 right-0 bottom-0 z-10 w-full max-w-[440px] bg-[var(--bg-canvas)] border-l border-[var(--border-strong)] shadow-2xl flex flex-col"
      >
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <ManilLogo size={22} />
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Vault &amp; Settings
            </span>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] border border-transparent hover:border-[var(--border-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <PaymentsPanel
            embedded
            onOpenDeposit={() => {
              onClose();
              onOpenDeposit();
            }}
            onCloseDrawer={onClose}
          />
        </div>
      </div>
    </div>
  );
}

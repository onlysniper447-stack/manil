"use client";

import React, { useEffect, useRef } from "react";
import { ArrowDownToLine, X } from "lucide-react";
import { Button, ManilLogo } from "@/components/ui/primitives";
import { PaymentsPanel } from "@/components/PaymentsPanel";

interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenDeposit: () => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AppDrawer({
  open,
  onClose,
  onOpenDeposit,
  returnFocusRef,
}: AppDrawerProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const timer = window.setTimeout(() => {
        closeBtnRef.current?.focus();
      }, 20);

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
          return;
        }
        if (e.key === "Tab" && panelRef.current) {
          const focusables = Array.from(
            panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
          ).filter((el) => el.offsetParent !== null);
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first || !panelRef.current.contains(document.activeElement)) {
              e.preventDefault();
              last.focus();
            }
          } else {
            if (document.activeElement === last || !panelRef.current.contains(document.activeElement)) {
              e.preventDefault();
              first.focus();
            }
          }
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = prevOverflow;
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      returnFocusRef.current?.focus();
    }
  }, [open, onClose, returnFocusRef]);

  return (
    <div
      className={
        "fixed inset-0 z-50 transition-opacity duration-200 motion-reduce:transition-none " +
        (open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none")
      }
      aria-hidden={!open}
    >
      <div
        className="absolute inset-0 bg-[#020810]/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        id="manil-drawer"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Vault, rules, and settings"
        className={
          "absolute top-0 right-0 h-full w-full max-w-[460px] bg-[#081522] border-l border-[var(--border-strong)] shadow-2xl flex flex-col transition-transform duration-250 ease-out motion-reduce:transition-none " +
          (open ? "translate-x-0" : "translate-x-full")
        }
      >
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] bg-[#0A1828] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <ManilLogo size={24} />
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Vault & Settings
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                onClose();
                onOpenDeposit();
              }}
            >
              <ArrowDownToLine className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
              Deposit
            </Button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.06] border border-transparent hover:border-[var(--border-subtle)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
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

"use client";

import React, { useState } from "react";
import { TopBar } from "@/components/TopBar";
import { ChatPanel } from "@/components/ChatPanel";
import { PaymentsPanel } from "@/components/PaymentsPanel";
import { DepositModal } from "@/components/DepositModal";

export default function AppWorkspacePage() {
  const [depositOpen, setDepositOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"chat" | "panel">("chat");

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar onOpenDeposit={() => setDepositOpen(true)} />

      {/* Mobile workspace switcher */}
      <div className="lg:hidden px-4 pt-3">
        <div
          role="tablist"
          aria-label="Workspace view"
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0A1828] border border-[var(--border-subtle)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "chat"}
            onClick={() => setMobileView("chat")}
            className={`py-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              mobileView === "chat"
                ? "bg-[#16324e] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
            }`}
          >
            Agent Console
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === "panel"}
            onClick={() => setMobileView("panel")}
            className={`py-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
              mobileView === "panel"
                ? "bg-[#16324e] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
            }`}
          >
            Vault & Privacy
          </button>
        </div>
      </div>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`lg:col-span-7 ${mobileView === "chat" ? "block" : "hidden lg:block"}`}>
            <ChatPanel onOpenDeposit={() => setDepositOpen(true)} />
          </div>
          <div className={`lg:col-span-5 ${mobileView === "panel" ? "block" : "hidden lg:block"}`}>
            <PaymentsPanel onOpenDeposit={() => setDepositOpen(true)} />
          </div>
        </div>
      </main>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  );
}

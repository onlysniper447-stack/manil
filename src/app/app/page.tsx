"use client";

import React, { useRef, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { ChatPanel } from "@/components/ChatPanel";
import { AppDrawer } from "@/components/AppDrawer";
import { DepositModal } from "@/components/DepositModal";

export default function AppWorkspacePage() {
  const [depositOpen, setDepositOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((prev) => !prev)}
        menuBtnRef={menuBtnRef}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex flex-col">
        <ChatPanel onOpenDeposit={() => setDepositOpen(true)} />
      </main>

      <AppDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenDeposit={() => setDepositOpen(true)}
        returnFocusRef={menuBtnRef}
      />

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
    </div>
  );
}

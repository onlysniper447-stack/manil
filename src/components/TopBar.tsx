"use client";

import React from "react";
import Link from "next/link";
import { useAccount, useConnect, useSwitchChain } from "wagmi";
import { bsc } from "wagmi/chains";
import { Menu, Wallet } from "lucide-react";
import { useManil } from "@/components/Providers";
import { Badge, Button, CopyChip, ManilLogo, Skeleton } from "@/components/ui/primitives";

interface TopBarProps {
  menuOpen: boolean;
  onToggleMenu: () => void;
  menuBtnRef: React.RefObject<HTMLButtonElement | null>;
}

export function TopBar({ menuOpen, onToggleMenu, menuBtnRef }: TopBarProps) {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending: connecting } = useConnect();
  const { switchChain } = useSwitchChain();
  const { network } = useManil();

  const wrongChain = isConnected && chainId !== bsc.id;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#07111d]/95 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md"
            aria-label="Manil home"
          >
            <ManilLogo size={26} />
            <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
              Manil
            </span>
          </Link>

          <div className="hidden sm:flex items-center">
            {network.loading ? (
              <Skeleton className="h-5 w-20" />
            ) : network.error ? (
              <Badge tone="warn">v2 offline</Badge>
            ) : (
              <Badge tone="shield">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--shield-emerald)]" />
                BSC · v2
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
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
              <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
              {connecting ? "Connecting…" : "Connect BSC"}
            </Button>
          ) : wrongChain ? (
            <Button
              size="sm"
              variant="danger"
              onClick={() => switchChain({ chainId: bsc.id })}
            >
              Switch to BSC
            </Button>
          ) : (
            <CopyChip
              value={address ?? ""}
              label={address ? address.slice(0, 6) + "…" + address.slice(-4) : ""}
            />
          )}

          <button
            ref={menuBtnRef}
            type="button"
            onClick={onToggleMenu}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="manil-drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Menu className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

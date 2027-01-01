"use client";

import React from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { bsc } from "wagmi/chains";
import {
  ArrowDownToLine,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useManil } from "@/components/Providers";
import { Badge, Button, CopyChip, ManilLogo, Skeleton } from "@/components/ui/primitives";

export function TopBar({ onOpenDeposit }: { onOpenDeposit: () => void }) {
  const { address, isConnected, chainId } = useAccount();
  const { connect, connectors, isPending: connecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const {
    network,
    keyringMode,
    payAddress,
    unlocking,
    unlockWithWallet,
    unlockLocalTestVault,
    lockVault,
  } = useManil();

  const wrongChain = isConnected && chainId !== bsc.id;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[#06101C]/80 backdrop-blur-xl">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 rounded-md focus-visible:outline-none" aria-label="Manil home">
            <ManilLogo size={28} />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                  Manil
                </span>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest text-[var(--accent-sand)] bg-[var(--accent-sand-dim)] border border-[#7EC4EA]/25 px-1.5 py-0.5 rounded">
                  AnomaPay v2
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-[var(--text-muted)]">
                Private payment memory · BSC
              </p>
            </div>
          </Link>

          {/* Live v2 network indicator */}
          <div className="hidden lg:flex items-center gap-2 pl-3 ml-1 border-l border-[var(--border-subtle)]">
            {network.loading ? (
              <Skeleton className="h-5 w-36 rounded-full" />
            ) : network.error ? (
              <Badge tone="warn">v2 offline / geo-limited</Badge>
            ) : (
              <Badge tone="shield">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3DCDC0] manil-pulse-dot" />
                BSC Mainnet (56) · {network.bscRaw?.tokens.length ?? 0} tokens
              </Badge>
            )}
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {/* Pay Address chip */}
          {payAddress && (
            <div className="hidden xl:flex items-center gap-1.5">
              <span className="text-[11px] text-[var(--text-muted)]">Pay Address</span>
              <CopyChip value={payAddress} />
            </div>
          )}

          {/* Keyring status */}
          {keyringMode === "wallet" ? (
            <Badge tone="shield" className="hidden sm:inline-flex">
              <ShieldCheck className="w-3 h-3" />
              Wallet Keyring
            </Badge>
          ) : keyringMode === "local-test" ? (
            <Badge tone="sand" className="hidden sm:inline-flex">
              <KeyRound className="w-3 h-3" />
              Local Vault
            </Badge>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              onClick={unlockLocalTestVault}
              disabled={unlocking}
            >
              <Lock className="w-3.5 h-3.5" />
              Unlock Vault
            </Button>
          )}

          {/* Deposit CTA */}
          <Button size="sm" variant="secondary" onClick={onOpenDeposit}>
            <ArrowDownToLine className="w-3.5 h-3.5 text-[var(--accent-sand)]" />
            <span className="hidden sm:inline">Deposit</span>
          </Button>

          {/* Wallet connect / derive */}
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
            <Button
              size="sm"
              variant="danger"
              onClick={() => switchChain({ chainId: bsc.id })}
            >
              Switch to BSC
            </Button>
          ) : (
            <div className="flex items-center gap-1.5">
              {keyringMode !== "wallet" && (
                <Button
                  size="sm"
                  variant="shield"
                  disabled={unlocking}
                  onClick={unlockWithWallet}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {unlocking ? "Signing…" : "Derive Keyring"}
                </Button>
              )}
              <CopyChip
                value={address ?? ""}
                label={address ? `${address.slice(0, 6)}…${address.slice(-4)}` : ""}
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  disconnect();
                  lockVault();
                }}
                title="Disconnect wallet & lock vault"
              >
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { useAccount, useSignTypedData } from "wagmi";
import { bytesToHex, formatUnits, parseUnits, type Address, type Hex } from "viem";
import { AlertTriangle, CheckCircle2, ExternalLink, Shield, Sparkles } from "lucide-react";
import { useManil } from "@/components/Providers";
import { anomaClient } from "@/lib/anomapay/client";
import {
  buildDepositParameters,
  buildPermit2TypedData,
  generatePermit2Nonce,
  PERMIT2_ADDRESS,
} from "@/lib/anomapay/sdk";
import { Badge, Button, Input, Modal } from "@/components/ui/primitives";
import { assertPinnedDepositTarget, bscScanAddressUrl, PINNED_BSC_CONFIG } from "@/lib/config/chains";
import type { PinnedTokenSymbol } from "@/lib/config/chains";

export function DepositModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { address, isConnected } = useAccount();
  const { signTypedDataAsync } = useSignTypedData();
  const { network, keyring, keyringMode } = useManil();

  const [tokenSymbol, setTokenSymbol] = useState<PinnedTokenSymbol>("USDT");
  const [amount, setAmount] = useState("1");
  const [allowance, setAllowance] = useState<string | null>(null);
  const [walletTokenBalance, setWalletTokenBalance] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const [builtSummary, setBuiltSummary] = useState<{
    resourceCount: number;
    amountWei: string;
    tokenAddress: string;
    forwarder: string;
    estSeconds?: number;
    feeText?: string;
    note: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedToken = network.bscConfig?.tokens.find(
    (t) => t.symbol === tokenSymbol
  );

  useEffect(() => {
    if (!open || !address || !selectedToken) return;
    let cancelled = false;
    (async () => {
      try {
        const [allowRes, balRes] = await Promise.all([
          anomaClient.getPermit2Allowance("bsc", address, selectedToken.address),
          anomaClient.getWalletBalances("bsc", address),
        ]);
        if (cancelled) return;
        setAllowance(allowRes.erc20Allowance);
        const found = balRes.find(
          (b) => b.address.toLowerCase() === selectedToken.address.toLowerCase()
        );
        setWalletTokenBalance(
          found ? formatUnits(BigInt(found.value), found.decimals) : "0"
        );
      } catch {
        // Non-fatal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, address, selectedToken]);

  async function handleDryBuild() {
    setError(null);
    setBuiltSummary(null);
    if (!network.bscConfig || !selectedToken || !keyring) {
      setError("BSC config or keyring not ready.");
      return;
    }
    const parsedNum = Number.parseFloat(amount);
    if (!Number.isFinite(parsedNum) || parsedNum <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }

    setBuilding(true);
    try {
      const amountWei = parseUnits(amount, selectedToken.decimals);
      const nonce = generatePermit2Nonce();
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);
      const evmAddr: Address =
        address ?? "0x0000000000000000000000000000000000000001";

      const dummySig = new Uint8Array(65); dummySig[64] = 27; let signature: Hex = bytesToHex(dummySig);
      let signedLive = false;

      // Verify remote config matches pinned BSC addresses before any signing or payload build
      assertPinnedDepositTarget({
        chainId: network.bscConfig.chainId,
        spender: network.bscConfig.forwarderAddress,
        tokenSymbol,
        tokenAddress: selectedToken.address,
        tokenDecimals: selectedToken.decimals,
      });

      if (isConnected && address && keyringMode === "wallet") {
        // Request real EIP-712 Permit2 signature (off-chain, no gas spent)
        const typed = buildPermit2TypedData({
          tokenAddress: selectedToken.address,
          amountWei,
          spenderForwarder: network.bscConfig.forwarderAddress,
          nonce,
          deadline,
          chainId: 56,
        });
        signature = await signTypedDataAsync(typed);
        signedLive = true;
      }

      const { parameters } = await buildDepositParameters({
        chainConfig: network.bscConfig,
        token: selectedToken,
        amountHuman: amount,
        userAddress: evmAddr,
        permit2Data: { nonce: nonce.toString(), deadline: Number(deadline), signature },
        keyring,
      });

      // Run live read-only v2 duration & fee estimation against pay.v2.prod.heliax.app
      let estSeconds: number | undefined;
      let feeText: string | undefined;
      try {
        const [dur, fee] = await Promise.all([
          anomaClient.estimateDuration("bsc", parameters),
          anomaClient.estimateFee("bsc", selectedToken.address, parameters),
        ]);
        estSeconds = dur.estimatedTotalSeconds;
        feeText = `${fee.baseFee} base · ${fee.percentageFee}% (${fee.token.symbol})`;
      } catch {
        // Non-fatal if user is in a geo-restricted region (HTTP 451)
      }

      setBuiltSummary({
        resourceCount: parameters.resources.length,
        amountWei: amountWei.toString(),
        tokenAddress: selectedToken.address,
        forwarder: network.bscConfig.forwarderAddress,
        estSeconds,
        feeText,
        note: signedLive
          ? "Permit2 signature + SDK 2.0.1 Mint payload built locally. Submission is paused in Phase A until your wallet holds BSC funds and Permit2 approval is confirmed."
          : "Dry-run Mint payload built via SDK 2.0.1 WASM bindings. Connect a funded BSC wallet and derive your wallet keyring to sign Permit2 for a live deposit.",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to build mint payload");
    } finally {
      setBuilding(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Deposit to shielded pool"
      subtitle="BSC mainnet (56) · Permit2 Mint · No testnet"
    >
      <div className="space-y-4">
        <div className="rounded-lg bg-[var(--warn-amber-dim)] border border-[#FBBF24]/25 p-3 text-xs text-[#FDE68A] flex gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" />
          <div>
            <p className="font-medium">Public BSC mainnet step</p>
            <p className="opacity-85 mt-0.5 leading-relaxed">
              Deposits show on BscScan. Transfers inside AnomaPay are shielded. BSC USDT/USDC use <strong>18 decimals</strong>.
            </p>
          </div>
        </div>

        {/* Token selector */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
              Asset (BSC Mainnet)
            </label>
            <div className="flex gap-2">
              {(["USDT", "USDC"] as PinnedTokenSymbol[]).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setTokenSymbol(sym)}
                  className={`flex-1 rounded-lg py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    tokenSymbol === sym
                      ? "bg-[var(--accent-sand-dim)] border-[#7EC4EA]/50 text-[var(--accent-sand)]"
                      : "bg-[#0C1C2E] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
              Amount ({tokenSymbol})
            </label>
            <Input
              type="number"
              min="0.01"
              step="0.5"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        {network.configMismatches.length > 0 && (
          <div className="rounded-lg bg-[var(--danger-coral-dim)] border border-[#F87171]/35 p-3 text-xs text-[#FCA5A5] space-y-1">
            <p className="font-medium">Remote BSC config mismatch — signing blocked</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {network.configMismatches.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Pinned BSC contract metadata with BscScan links */}
        <div className="rounded-lg bg-[#0C1C2E] border border-[var(--border-subtle)] p-3 space-y-1.5 text-xs font-mono">
          <div className="flex justify-between items-center gap-2">
            <span className="text-[var(--text-muted)]">Pinned {tokenSymbol}</span>
            <a
              href={bscScanAddressUrl(PINNED_BSC_CONFIG.tokens[tokenSymbol].address)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent-sand)] hover:underline"
            >
              {PINNED_BSC_CONFIG.tokens[tokenSymbol].address.slice(0, 10)}…{PINNED_BSC_CONFIG.tokens[tokenSymbol].address.slice(-6)} ({PINNED_BSC_CONFIG.tokens[tokenSymbol].decimals} dec)
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-[var(--text-muted)]">Pinned Forwarder</span>
            <a
              href={bscScanAddressUrl(PINNED_BSC_CONFIG.forwarderAddress)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent-sand)] hover:underline"
            >
              {PINNED_BSC_CONFIG.forwarderAddress.slice(0, 10)}…{PINNED_BSC_CONFIG.forwarderAddress.slice(-6)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-[var(--text-muted)]">Protocol Adapter</span>
            <a
              href={bscScanAddressUrl(PINNED_BSC_CONFIG.protocolAdapterAddress)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent-sand)] hover:underline"
            >
              {PINNED_BSC_CONFIG.protocolAdapterAddress.slice(0, 10)}…{PINNED_BSC_CONFIG.protocolAdapterAddress.slice(-6)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-[var(--text-muted)]">Permit2</span>
            <a
              href={bscScanAddressUrl(PERMIT2_ADDRESS)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent-sand)] hover:underline"
            >
              {PERMIT2_ADDRESS.slice(0, 10)}…{PERMIT2_ADDRESS.slice(-6)}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          {isConnected && (
            <>
              <div className="flex justify-between pt-1 border-t border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Wallet {tokenSymbol} balance</span>
                <span className="text-[var(--text-primary)]">
                  {walletTokenBalance ?? "Checking…"} {tokenSymbol}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Permit2 allowance</span>
                <span className="text-[var(--text-primary)]">
                  {allowance === null ? "Checking…" : allowance === "0" ? "0 (approval needed)" : "Approved"}
                </span>
              </div>
            </>
          )}
        </div>

        {error && (
          <div className="rounded-lg bg-[var(--danger-coral-dim)] border border-[#F87171]/30 p-3 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        {builtSummary && (
          <div className="rounded-lg bg-[var(--shield-emerald-dim)] border border-[#3DCDC0]/30 p-3 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-[#3DCDC0] font-medium">
              <CheckCircle2 className="w-4 h-4" />
              Mint payload built ({builtSummary.resourceCount} resources)
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">{builtSummary.note}</p>
            <div className="font-mono text-[11px] text-[var(--text-muted)] pt-1 space-y-0.5">
              <div>amountWei: {builtSummary.amountWei}</div>
              {builtSummary.estSeconds !== undefined && (
                <div className="text-[#3DCDC0]">
                  Live v2 proving estimate: ~{builtSummary.estSeconds.toFixed(1)}s · Fee: {builtSummary.feeText}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Badge tone="neutral">
            <Shield className="w-3 h-3" />
            Proving takes about 15 to 60s
          </Badge>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" onClick={handleDryBuild} disabled={building}>
              <Sparkles className="w-3.5 h-3.5" />
              {building
                ? "Building WASM payload…"
                : isConnected && keyringMode === "wallet"
                  ? "Sign Permit2 & Build Mint"
                  : "Build Mint Payload (Dry Run)"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

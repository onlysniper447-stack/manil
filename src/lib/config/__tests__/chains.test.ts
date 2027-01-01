import { describe, expect, it, vi } from "vitest";
import {
  assertPinnedDepositTarget,
  bscScanAddressUrl,
  PINNED_BSC_CONFIG,
  verifyRemoteBscConfig,
} from "@/lib/config/chains";

const VALID_REMOTE = {
  chainId: 56,
  forwarderAddress: PINNED_BSC_CONFIG.forwarderAddress,
  protocolAdapterAddress: PINNED_BSC_CONFIG.protocolAdapterAddress,
  tokens: [
    {
      symbol: "USDT",
      name: "Tether USD",
      decimals: 18,
      address: PINNED_BSC_CONFIG.tokens.USDT.address,
      kind: "token",
    },
    {
      symbol: "USDC",
      name: "USD Coin",
      decimals: 18,
      address: PINNED_BSC_CONFIG.tokens.USDC.address,
      kind: "token",
    },
  ],
};

describe("PINNED_BSC_CONFIG verification", () => {
  it("accepts matching remote BSC config (case-insensitive)", () => {
    const upper = {
      ...VALID_REMOTE,
      forwarderAddress: VALID_REMOTE.forwarderAddress.toUpperCase() as `0x${string}`,
    };
    const res = verifyRemoteBscConfig(upper);
    expect(res.ok).toBe(true);
    expect(res.mismatches).toEqual([]);
  });

  it("flags mismatched forwarder, token address, or decimals", () => {
    const tampered = {
      ...VALID_REMOTE,
      forwarderAddress: "0x000000000000000000000000000000000000dEaD" as `0x${string}`,
      tokens: [
        { ...VALID_REMOTE.tokens[0], address: "0x1111111111111111111111111111111111111111" as `0x${string}` },
        { ...VALID_REMOTE.tokens[1], decimals: 6 },
      ],
    };
    const res = verifyRemoteBscConfig(tampered);
    expect(res.ok).toBe(false);
    expect(res.mismatches.length).toBeGreaterThanOrEqual(3);
  });

  it("blocks signing before signTypedDataAsync when spender or token mismatches", async () => {
    const signTypedDataAsync = vi.fn();

    async function guardedSign(spender: string, tokenAddress: string, decimals = 18) {
      assertPinnedDepositTarget({
        chainId: 56,
        spender,
        tokenSymbol: "USDT",
        tokenAddress,
        tokenDecimals: decimals,
      });
      return signTypedDataAsync();
    }

    await expect(
      guardedSign(
        "0x000000000000000000000000000000000000dEaD",
        PINNED_BSC_CONFIG.tokens.USDT.address
      )
    ).rejects.toThrow(/Refusing to sign Permit2: spender/);

    await expect(
      guardedSign(
        PINNED_BSC_CONFIG.forwarderAddress,
        "0x1111111111111111111111111111111111111111"
      )
    ).rejects.toThrow(/Refusing to sign Permit2: USDT address/);

    await expect(
      guardedSign(
        PINNED_BSC_CONFIG.forwarderAddress,
        PINNED_BSC_CONFIG.tokens.USDT.address,
        6
      )
    ).rejects.toThrow(/Refusing to sign Permit2: USDT decimals/);

    expect(signTypedDataAsync).not.toHaveBeenCalled();
  });

  it("builds valid BscScan address URLs", () => {
    expect(bscScanAddressUrl(PINNED_BSC_CONFIG.forwarderAddress)).toBe(
      "https://bscscan.com/address/0x4902fdf89caa9f5957892367fe6ef2fa65daa607"
    );
  });
});

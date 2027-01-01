# Manil

Shielded payment memory on BNB Chain, built for the BNB Chain Privacy Hackathon (AnomaPay track).

Manil remembers who you pay, recurring schedules, and spending caps in encrypted browser storage, then routes payouts as shielded AnomaPay transfers on BSC so recipients and amounts stay off BscScan.

- **Live app:** https://manil-pay.netlify.app
- **Repo:** https://github.com/onlysniper447-stack/manil
- **Workspace:** `/app`

## Stack

- Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- `@anomaorg/anoma-app-sdk@2.0.1` (keyring derivation, Pay Addresses, AES-GCM `encryptJson`/`decryptJson`, WASM Mint/Transfer builders)
- AnomaPay v2 APIs on BNB Smart Chain (chain 56)
- wagmi + viem (BSC wallet connection, Permit2)
- IndexedDB (`idb`) for local encrypted vault storage
- Vercel AI SDK (`ai`) with deterministic local parser fallback when no LLM key is set

## Run locally

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000` for the landing page and `http://localhost:3000/app` for the workspace.

No LLM API key is required to test locally; without `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`, `/api/agent` falls back to the built-in deterministic parser.

## Honest privacy model

- **Hidden on a shielded transfer:** recipient, amount, and sender identity (settled via the AnomaPay Protocol Adapter). Pay Addresses, schedules, rules, and keys stay encrypted locally in IndexedDB and are never sent to the LLM.
- **Still visible:** deposits (Permit2 Mint) and withdrawals (Burn) are public on BSC; Anoma's proving service temporarily sees unencrypted witness data while generating ZK proofs (cannot spend funds); the Galileo indexer holds your discovery key to scan incoming notes.
- **Mainnet only:** AnomaPay runs on BSC mainnet (chain 56) with no testnet. Live transfers require a small amount of real BSC USDT or USDC (18 decimals).
- **Region note:** All AnomaPay API calls run client-side from the user's browser (the Heliax v2 backend returns HTTP 451 to US IPs).

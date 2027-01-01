# Manil — Vercel Deployment & Geo-Block Mitigation Guide

> Do NOT deploy until Yusuf approves. This guide makes deployment a single step once approved.

---

## 1. US Geo-Block Mitigation (HTTP 451)

**Finding:** `https://pay.v2.prod.heliax.app` returns `HTTP 451 {"message":"service not available in your region"}` when called from US IPs (e.g. CloudFront `IAD55-P6`), while non-US IPs return `200 OK`.

**How Manil mitigates this by architecture:**
1. **Zero server-side AnomaPay calls:** Verified across the entire codebase — `src/app/api/agent/route.ts` ONLY talks to the configured LLM provider (or local parser) and never calls `pay.v2.prod.heliax.app` or `galileo.v2.prod.heliax.app`.
2. **All AnomaPay v2 + Galileo v2 calls run in the user's browser** (`src/lib/anomapay/client.ts`), where CORS is already open (`Access-Control-Allow-Origin` echoes the browser origin and allows `POST`). Hosting Manil on Vercel will NOT trigger HTTP 451 for non-US users or judges.
3. **Graceful 451 UX:** If a judge opens Manil from a US IP without a VPN, the app catches HTTP 451 cleanly with an explicit banner (`Geo-restricted (HTTP 451): pay.v2.prod.heliax.app is unavailable from US/restricted regions`), while the encrypted local vault, contacts, schedules, policy engine, and agent console remain fully usable.
4. **Function region recommendation:** Pin Vercel Functions to `fra1` (Frankfurt, EU) in `vercel.json` for low latency to Africa/Europe and non-US routing if any future route touches AnomaPay:
```json
{
  "regions": ["fra1"]
}
```

---

## 2. Recommended Vercel Project Settings

- **Framework Preset:** Next.js
- **Root Directory:** `/` (if repo root is `manil/`) or `manil` (if monorepo)
- **Node.js Version:** `22.x` (or `24.x`)
- **Install Command:** `pnpm install`
- **Build Command:** `pnpm build`
- **Output Directory:** `.next` (default)
- **Function Region:** `fra1`

---

## 3. Environment Variables (Vercel Dashboard -> Settings -> Environment Variables)

| Variable | Required | Scope | Notes |
|---|---|---|---|
| `OPENAI_API_KEY` | Optional (recommended) | Server only (Production + Preview) | Enables Vercel AI SDK tool-calling (`gpt-4o-mini`). Never prefix with `NEXT_PUBLIC_`. |
| `ANTHROPIC_API_KEY` | Optional alternative | Server only | Used if `OPENAI_API_KEY` is not set (`claude-3-5-haiku-latest`). |
| `MANIL_OPENAI_MODEL` | Optional | Server only | Override default `gpt-4o-mini`. |
| `NEXT_PUBLIC_ANOMAPAY_BACKEND_URL` | Optional | Client + Server | Defaults to `https://pay.v2.prod.heliax.app`. |
| `NEXT_PUBLIC_ANOMAPAY_INDEXER_URL` | Optional | Client + Server | Defaults to `https://galileo.v2.prod.heliax.app`. |

> If neither `OPENAI_API_KEY` nor `ANTHROPIC_API_KEY` is set, `/api/agent` falls back to Manil's deterministic local parser so the deployed app never crashes.

---

## 4. One-Step Deploy (Once Approved)

```bash
cd /workspace/anoma-hackathon/manil
pnpm typecheck && pnpm build
npx vercel --prod
```

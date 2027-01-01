# Manil — BNB Chain Privacy Hackathon Submission Tracker

- **Hackathon:** BNB Chain Privacy Hackathon (HackQuest) — https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon
- **Track:** AnomaPay — *"Onchain Privacy Made Easy"* ($10,000 total prize pool, allocation pending)
- **Submission Deadline:** **January 15, 2027, 23:59 UTC** (**January 16, 2027, 00:59 WAT**) — *re-verified on HackQuest Jan 1, 2027*
- **Judging Ends / Reward Announcement:** January 22, 2027, 23:59 UTC (January 23, 00:59 WAT)

---

## Required Submission Links (4 mandatory)

| # | Requirement | Status | Link / Notes |
|---|---|---|---|
| 1 | **Project Codebase (public GitHub repo)** | [ ] Pending user push approval | Local repo ready at `/workspace/anoma-hackathon/manil`. Includes `README.md`, `V2_SCHEMA.md`, `DEPLOY.md`, pinned `@anomaorg/anoma-app-sdk@2.0.1`, and honest privacy model. |
| 2 | **Live App Website (Vercel URL)** | [ ] Pending user deploy approval | Deployment guide ready in `DEPLOY.md`. All AnomaPay calls are client-side to avoid US Vercel 451 geo-blocks. |
| 3 | **X Post introducing Manil** | [~] Draft ready for review | Drafted in `assets/x-post.md` (2 options, Yusuf's voice). Needs final URLs & user approval before posting. |
| 4 | **Video Pitch (2-3 min)** | [~] Script ready for recording | Full timestamped script in `assets/video-script.md`. Needs screen recording after live BSC demo tx. |

---

## AnomaPay Track Eligibility & Judging Checklist

### Provisional Judging Criteria
- [x] **AnomaPay integration or use:** Uses `@anomaorg/anoma-app-sdk@2.0.1` + confirmed v2 wire schema (`V2_SCHEMA.md`, verified HTTP 200 on `/transactions/bsc/estimate-duration` and `/estimate-fee` + Galileo v2 `x-discovery-key` header).
- [ ] **Live end-to-end BSC shielded transfer proof:** Code-complete and wire-verified; requires funding a BSC mainnet wallet with a small amount of real USDT/USDC (AnomaPay has no testnet) to execute one real Permit2 Mint + shielded Transfer for the demo video.
- [x] **Real user value:** Targets freelancers & small teams making repeat crypto payments; solves both UX friction and public payroll exposure on BscScan.
- [x] **Ease of use:** Plain-English chat proposals, structured confirmation cards, deterministic policy engine, instant Local Vault mode for judges without a funded wallet.
- [x] **Quality & technical depth:** Custom obsidian fintech design system, AES-GCM encrypted IndexedDB with live ciphertext proof, strict Pay Address scrubbing before LLM calls, zero build/typecheck warnings.

### Pre-Submission Final Checks (Before Jan 15, 2027 23:59 UTC)
- [x] Re-checked HackQuest page on Jan 1, 2027: `2027-01-15T23:59` UTC deadline, $10,000 AnomaPay track *"Onchain Privacy Made Easy"*, and 4 required links all unchanged.
- [ ] Re-check HackQuest once more right before submitting in case AnomaPay adds a partner form or extra track requirement.
- [ ] Verify in browser Network tab during video recording that zero Pay Addresses appear in `POST /api/agent` payloads.

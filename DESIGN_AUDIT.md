# Manil Design Audit & Direction

## Product & Audience
Manil is a private payment workspace on BNB Smart Chain (BSC) powered by AnomaPay v2. Its users pay recurring contractors, vendors, and teammates privately without exposing payroll or amounts on BscScan, while keeping payee addresses, schedules, and spending caps encrypted in local browser storage.

The interface should communicate **financial reliability, restraint, and clarity** — closer to a precision financial instrument (Linear, Stripe, Vercel, Raycast discipline) than a promotional Web3 template.

---

## Audit: 8 Real Design Problems

1. **Glossy gradients, specular highlights, and dot-grid noise (`globals.css`, `primitives.tsx`)**
   - `.manil-btn-primary` uses a 3D vertical gradient (`#9ad6f3 -> #5aaed8`), white top specular inset, and glowing blue drop shadow.
   - `.manil-canvas` layers dual ambient radial gradients and a 28px dot grid behind every screen.
   - `.manil-surface` and `.manil-vault-card` stack gradients, radial sheens, and heavy box shadows instead of crisp, flat architectural surfaces.

2. **Raw placeholder & dead-end section on the homepage (`src/app/page.tsx`)**
   - The footer renders literal placeholder text `[ADD_VIDEO_URL]`.
   - The "Walkthrough video coming soon" box is a dead-end CTA block that repeats "Open Manil" right above the footer.

3. **Hero typography wrapping & mobile preview clipping (`src/app/page.tsx`)**
   - The hero H1 breaks awkwardly across 3 uneven lines ("Remember who you / pay. / Keep it off BscScan.") on both desktop and mobile.
   - On 390px mobile, the hero preview's "Policy passed" pill wraps to two lines and the bottom comparison addresses truncate mid-word.

4. **Mobile chat header crowding & decorative AI icon (`src/components/ChatPanel.tsx`)**
   - On 390px mobile, the `Nicknames only` badge wraps onto two lines and the subtitle wraps awkwardly beside a decorative `Sparkles` icon-in-a-box.

5. **Redundant Deposit CTAs & accessibility gap in the menu drawer (`src/components/AppDrawer.tsx`, `src/components/PaymentsPanel.tsx`)**
   - Opening the menu drawer displays two "Deposit" buttons simultaneously (one in the drawer header, one directly below in the Shielded Pool card).
   - `AppDrawer` remains mounted in the DOM when closed (`opacity-0 pointer-events-none`), leaving `role="dialog"` in the accessibility tree even after pressing Escape.

6. **Inconsistent corner radii & missing keyboard focus states (`src/components/ui/primitives.tsx`, all views)**
   - Components mix `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, and `rounded-full` arbitrarily.
   - Buttons, links, tabs, and icon triggers lack visible `focus-visible` rings, making keyboard navigation invisible on dark navy.

7. **Sub-AA muted text contrast & legacy token naming (`src/app/globals.css`)**
   - `--text-muted: #7d90a6` drops near or below WCAG AA (4.5:1) for small labels on elevated surfaces (`#10243a`).
   - Primary sky-blue accent tokens are still named `--accent-sand`, and hardcoded hex colors (`#081522`, `#0C1C2E`, `#10243A`) are duplicated across components.

8. **Repetitive card-inside-card nesting on the homepage (`src/app/page.tsx`)**
   - Both "Repeat payouts leak privacy" and "Three steps. You always sign." rely on heavy rounded card grids with nested boxes and decorative icon squares rather than clean hairline-separated editorial layouts.

---

## Design Direction

### Colour Roles (Dark Navy + Sky Blue Identity, Restrained)
- **Canvas:** `#07111d` (solid flat dark navy — no radial blobs, no dot grid).
- **Surface (primary containers):** `#0b1828` with crisp 1px `rgba(148, 190, 230, 0.12)` border.
- **Elevated surface (controls, inputs, nested rows):** `#102236` / `#081320` recessed inputs.
- **Border strong (hover/active):** `rgba(148, 190, 230, 0.24)`.
- **Text hierarchy (WCAG AA+):**
  - Primary: `#eef4fb` (~16:1 on canvas)
  - Secondary: `#aec0d4` (~9.5:1)
  - Muted: `#8ca1b8` (~5.5:1 on elevated surfaces, >= 4.5:1 everywhere)
- **Primary action (Sky Blue):** Solid flat `#7ec4ea` with `#05131f` dark ink text; hover `#9ad4f2`. Zero gradients, zero drop-shadow glow.
- **Semantic accents (used strictly for state/meaning):**
  - Shielded / Private: `#3dcdc0` (teal)
  - Public exposure / Error: `#f87171` (coral)
  - Warning / Caution: `#f5b942` (amber)

### Typography & Pairing
- **UI Sans:** `Plus Jakarta Sans` with tight display tracking (`-0.025em`) and balanced line wrapping (`text-wrap: balance`).
- **Technical / Numeric:** `JetBrains Mono` with `tabular-nums` for addresses, amounts, caps, and status metadata.
- **Type Scale:** Display H1 `clamp(2rem, 3.6vw, 3rem)` (never oversized), Section H2 `1.5rem–1.875rem`, Body `0.9375rem` (15px) / `0.875rem` (14px), Micro metadata `0.75rem` (12px).

### Spacing, Radius & Elevation
- **Spacing scale:** 4px base rhythm; generous but purposeful section padding (`py-16 sm:py-20`), compact component padding (`p-4` / `p-5`).
- **Radius scale:**
  - `rounded-md` (6px): small badges, pills, icon buttons
  - `rounded-lg` (8px): buttons, inputs, inner list rows
  - `rounded-xl` (12px): primary containers, panels, modals (no `rounded-2xl` bloat)
- **Elevation:** Flat 1px hairline borders + subtle surface step contrast. Shadows reserved strictly for floating overlays (drawer, modal).
- **Motion:** Functional state transitions only (150ms color/border/opacity); remove pulsing glow dots and unnecessary entrance choreography.
- **Accessibility:** Consistent 2px `focus-visible` sky-blue ring (`offset-2` on `--bg-canvas`), proper unmount/focus-trap on drawer and modals, Escape handling, and clean ARIA roles.

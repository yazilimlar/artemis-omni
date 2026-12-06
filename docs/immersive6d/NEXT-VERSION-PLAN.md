# Immersive6D — Next-Version Plan (Integrated)
Artemis Art · Digital Museum Series · 2026-12-05
Panel: DeepSeek (geometry verification) · Grok grok-4.5 (product/presentation challenge) · Claude claude-sonnet-5 (architecture/engineering) · Muse (integrator/registrar)
Full returns: `deepseek-*.md`, `grok-return.md`, `claude-return.md` in this folder and `~/workspace/sala-rotonda-fix/`.

## 1. Geometry rectification — DONE and verified (code + data level, not yet live)
File: `~/workspace/sala-rotonda-fix/octagon-building-fixed.html` (patched from the live exhibit source; JS syntax-checked).
- Wall panels: octagon radius 0.69 → **0.58**; rows 1.05/2.88/4.71/6.54 → **1.05 / 2.342 / 5.308 / 6.60** (reserved central medallion zone); still 64 panels.
- Art medallion: radius 1.02 → **0.92**, centred at exact wall mid-height **y = 3.825**.
- Z-order (wall offsets): wall 0 < panel front **0.120** < glow **0.145** < art home **0.165** < art active max **0.235**. Art can never cross the panel front again.
- Glow ring: 1.08/1.15 → **1.00 / 1.07**, scale clamped **0.98–1.02** (inner radius at min scale 0.98 > art 0.92).
- Roof panels: radius 0.69 → **0.52** (diagonal neighbours no longer overlap).
- Verification: Muse polygon (SAT) test — old layout overlaps art↔4 panels/side and roof diagonals; new layout zero overlaps, min art↔panel gap **0.267**. DeepSeek independent check: **PASS on all checks C1–C5** (note: DeepSeek v4-pro burned its full reasoning budget twice with empty replies; the PASS came from deepseek-flash on a compact verification packet, cross-checked against Muse's SAT script).
- NOT yet live: the exhibit is hosted on the external ChatGPT site, which Artemis only iframes. Going live = the in-house build in §3 (Phase 5 cutover), or re-publishing the exhibit at its source.

## 2. Taxonomy — owner's ruling, with Grok's dissent on record
Owner-directed paths:
- `/art/immersive6d` — series hub
- `/art/immersive6d/temples/` — collection index
- `/art/immersive6d/temples/sala-rotonda` — first temple (native build replaces the iframe)
- Legacy `/departments/art/sala-rotonda` → 308 redirect to the new temple path at cutover.

**Grok's challenge (challenger lane, not a ruling):** kill `immersive6d` ("6D is vapor marketing"), drop the forced `temples/` level until ≥2 strong chambers exist, ship place-first `/art/rotunda` + `/art/rotunda/sala-rotonda`. Muse's note: the paths above stand as the owner's example/direction; if Gokmen wants Grok's naming, it's a one-line registry change before launch — cheaper now than after. Decision item for Gokmen.

## 3. Architecture & engineering (Claude, builder lane — adopted with one correction)
- **Registry-driven routes:** `app/art/immersive6d/{page.tsx, layout.tsx, temples/page.tsx, temples/[slug]/page.tsx}` + `lib/immersive6d/registry/temples/<slug>.ts` per temple. New temple = config + assets, zero new route code.
- **In-house Three.js component family:** RoomScene, RoomBuilder, PanelGrid (InstancedMesh, 1 draw call), Medallion, CameraDirector, ControlsRig, OverlayUI, AudioDock. No external exhibit domain.
- **Parametric geometry engine** (`lib/immersive6d/geometry/octagonRoom.ts`): `sides` is a parameter (6/8/12-sided temples reuse it). The rectified rules become named tests: no panel in reserved zone; z-order chain; min art↔panel gap; panel radius ≤ 0.58; medallion ≤ 0.92 at mid-height.
  - **Registrar correction to Claude's test list:** his `active-art-never-crosses-panel-front` test asserted the inequality backwards (max z < panelFront). Correct assertion: art z stays **above** panel front across the whole animation range (min art z 0.165 > 0.120). Fixed in this plan.
- **Budgets:** ≤280KB gz route JS, ≤40 draw calls, ≤96MB texture memory (KTX2 + webp fallback, per-wall lazy load), 60fps desktop / 30fps mobile floor.
- **Fallbacks/SEO:** SSR metadata + poster from registry (SEO never depends on canvas), no-WebGL static carousel of the 8 medallions, reduced-motion hard-cut chapters, sitemap + per-temple OG generated from the registry.

## 4. Series / archive model (Claude data model × Grok curatorial model)
- Data: **Series → Season → Temple → Chapter** (one wall = one Chapter = one Artwork + its panel set). Temple status: draft / live / retired.
- Grok's curatorial layer: a "season" is a themed cluster of 3–5 chambers under one thesis, not a TV season. First visit = guided glide; completion unlocks free-roam + a second interpretation layer (alternate narration / technique overlay); hub shows per-chamber state (new / in progress / completed) and resume.
- **Archive:** retired chambers, full narration texts, high-res stills, museum credits, scholarly notes — the deep shelf, so live chambers stay lean. Moment-level deep links (every medallion shareable with its own OG card) and one-tap postcard/still export are the distribution mechanics.
- Kill list (Grok, adopted as cautions): no gamification, no autoplay narration without obvious mute/skip, no new collection levels until two strong chambers exist.

## 5. Build sequence (Claude's phases, acceptance-gated)
1. Geometry engine extraction — tests pass on the rectified values above.
2. Component family — local sala-rotonda matches the current exhibit visually, budgets met.
3. Registry + routes — the three new paths live in-house, SSR metadata + sitemap.
4. Fallbacks & a11y — Lighthouse a11y ≥95, low-end mobile ≥30fps, no-WebGL fallback renders.
5. Cutover — old department URL 308s to `/art/immersive6d/temples/sala-rotonda`; iframe domain removed.
6. Second temple, config-only — proves the registry (zero geometry/component code changes).

## 6. Staged in this workspace (ready for Gokmen's ship decision)
- `octagon-building-fixed.html` — rectified exhibit (drop-in for the exhibit source).
- `routes/app/art/immersive6d/page.tsx`, `routes/app/art/immersive6d/temples/page.tsx`, `routes/app/art/immersive6d/temples/sala-rotonda/page.tsx` — route shells in the repo's existing style: hub + index + temple page (temple page embeds the exhibit today; Phase 2–3 swaps the iframe for the native RoomScene without changing the URL).

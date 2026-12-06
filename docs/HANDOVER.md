# Handover: Session 2026-10-01 — Governance: Phase 1 inventory and registry sync

Standardized, parse-friendly handover. Historical states remain available through Git, pull requests, issues, and dated files under `docs/evolution/` and `docs/history/`. The previous handover (2026-07-11, CivicBid canonical bridge integration) is preserved at commit `7d620ff` (`git show 7d620ff:docs/HANDOVER.md`).


## 2026-12-06 update — Sign in with Google for /go/mentor, beside the password (MENS-001)

- Branch `feature/mentor-google-signin` from `main` @ `5c6eefd`. Same classification as the /go/mentor entries below: Division UNREVIEWED (personal project), product MENS-001, lifecycle prototype, visibility private pilot (noindex), data mode private approved live (owner's own Google Calendar), change type product-specific.
- Owner instruction: George, 2026-12-06 15:36Z: "Can you create google sign in too?" (answering the coordinator's offer of Google sign-in limited to his account), after "You should do your own merge and actions." (15:35Z).
- Change: the gate shows "Sign in with Google" when three settings are present in Vercel: `MENTOR_GOOGLE_CLIENT_ID`, `MENTOR_GOOGLE_CLIENT_SECRET`, and `MENTOR_GOOGLE_EMAILS` (the allowed Google addresses, comma separated). The password stays as a fallback. OAuth 2.0 code flow with PKCE and a state cookie; the code is exchanged on the server; only a verified address on the list, issued for this client, gets a session (`mentor_session` = `g.<expiry>.<HMAC>`, keyed from the client secret and the list, so editing the list ends sessions). Scope `openid email calendar.readonly`. The refresh token is kept AES-256-GCM sealed in an httpOnly cookie for the session's 12 hours; Lock clears it. Signed in with Google, `/go/mentor/days` and the month list read the calendars ticked in the owner's Google Calendar through the Calendar API (expanded single events), so `MENTOR_ICS_URL` becomes optional; both sources can run together.
- Owner setup (his, in Google Cloud and Vercel): OAuth consent screen External, Testing, himself as test user; Web client with redirect URI `https://artemis.agoraxai.com/go/mentor/google/callback`; the three settings in Vercel Production; redeploy. Secrets are never in the repo or chat.
- Files: `lib/mentor/google.ts` (new), `app/go/mentor/google/{route.ts,callback/route.ts}` (new), `lib/mentor/{live.ts,fetch-calendar.ts,feeds.ts}`, `app/go/mentor/{page.tsx,days/route.ts,logout/route.ts}`, `tests/unit/gate-mentor-google.test.ts` (new), `tests/unit/{gate-mentor,gate-mentor-live}.test.ts`, this entry.

## 2026-12-06 update — MENS v0.6 live at /go/mentor: mentor road and morning cards from the live calendar (MENS-001)

- Branch `feature/mens-v06-mentor` from `main` @ `9566995`; draft PR. Same classification as the /go/mentor entries below: Division UNREVIEWED (personal project), product MENS-001 personal digital twin, lifecycle prototype, visibility private pilot (password, noindex), data mode private approved live (owner's own Google Calendar) plus generated guidance, change type product-specific.
- Owner instruction: George, 2026-12-06 05:59Z, answering the offer to put MENS behind the /go/mentor password: "yes I want our latest & greatest product takes place and become live! Also please utilize the good ideas to increase content quality and auto-generate the process cleverly from the attached scripts" (attached: Mentor Calendar 2026 v2; Start The Day Morning Cards, two identical copies).
- Change: signed in, /go/mentor now shows MENS v0.6 full screen (iframe of `/go/mentor/app`; the old month list stays at `?view=calendar`). `/go/mentor/app` (page), `/go/mentor/days` (calendar days JSON, one year per request) and `/go/mentor/anatomy` (Sport meshes, fetched only when Sport opens) each check the session first; signed out they send a redirect or 401 and nothing else. New `lib/mentor/guide.ts`: 52-week mentor road (the owner's list, counsel labelled "in our words, not a quotation"), Do · Read · Go · Leave from the day's entries (deadline words, open stretches, online vs in-person, leave-by labelled a 45-minute planning assumption), week plan, briefing, 14-day loose ends, and a 15-card morning deck (puzzle answers computed; curated words, Turkish proverbs, meditations). MENS gains Mentor road and Start-the-day windows; edition, goals, CHRONOS, DODECA and the plan panel read the live calendar.
- Dropped from the attachments: hardcoded events and per-date override texts (personal; now generated from the live calendar), the 2026-only year (any year now), and the cards that need outside sources or hand authorship (headlines, bid news, NYC events, music, picture, history, article, engineering essay, app idea, lesson learned, council mentoring, chess, CJK words, translation).
- Files: `app/go/mentor/{page.tsx,app/route.ts,days/route.ts,anatomy/route.ts}`, `lib/mentor/{guide.ts,live.ts}`, `lib/mentor/mens/src/*` (MENS source), `lib/mentor/mens/{app-html,anatomy}.generated.ts` (built by `scripts/build-mens.mjs`), `tests/unit/{gate-mentor-guide,gate-mentor-live}.test.ts`, this entry.
- Verification: vitest `gate-mentor-guide` + `gate-mentor-live` + existing `gate-mentor*` 36/36 locally; MENS kit (jsdom 25) live-page 6/6, v0.5 DOM checks 19/19, workspace logic 20/20, GPT contract 8/8. CI runs typecheck, lint, tests and build. Not seen in a real browser.
- Known risks: page weight 207 KB plus 817 KB anatomy on first Sport open (browser-cached 24 h, private); anyone with the password sees the calendar and the page; deadline detection is by title words only.
- Next: owner merges; opens /go/mentor, signs in, checks MENS and the morning deck with real events.

## 2026-12-06 update — /go/mentor: say why events don't show; read several calendars (MENS-001 · CHRONOS)

- Branch `fix/go-mentor-feed-diagnostics` from `main` @ `79c8753`; draft PR. Same classification as the entry below (private pilot, owner's own live calendar, product-specific).
- Owner report: George, 2026-12-06 05:30Z, after signing in: "I can't see event. I just see a calendar."
- Cause found so far: the page had one generic failure line and no logs, so the reason could not be seen. Google gives each calendar its own secret iCal address, and the owner keeps events on several calendars, so one address shows only that calendar.
- Change: `MENTOR_ICS_URL` takes one or several addresses (comma, space or new line; up to 12; quotes stripped; webcal:// accepted). Each feed is reported by its calendar name with plain advice (public address on a private calendar, a non-iCal Google link, 404 after a reset, timeouts, not a calendar). A note appears when the month is empty. One `[mentor]` log line per request carries kinds, counts and problems only, never an address or event.
- Files: `lib/mentor/{feeds.ts (new),fetch-calendar.ts,ics.ts}`, `app/go/mentor/page.tsx`, `tests/unit/gate-mentor-feeds.test.ts` (new), this entry.
- Verification: `tests/unit/gate*` 54/54, typecheck and lint clean locally; Google-shaped feed test (VTIMEZONE, folded lines, 3-weekly series with renamed and cancelled instances).
- Next: owner reloads /go/mentor and reads the feed line; adds other calendars' secret addresses if wanted.

## 2026-12-06 update — /go/mentor: owner's live calendar behind a server-side password (MENS-001 · CHRONOS)

- Branch `feature/go-mentor-calendar` from `main` @ `802beb1`; draft PR. Division: UNREVIEWED (personal project; owner to place, likely studio-media personal_demo). Product: MENS-001 personal digital twin, CHRONOS calendar. Lifecycle prototype; visibility private pilot (password, robots noindex,nofollow); data mode private approved, live (owner's own Google Calendar); change type product-specific. No registry entry added (follow-up governance PR).
- Owner instruction: George, 2026-12-06 04:12Z: "Please create publishing my calendar with my password under artemis.agoraxai.com/go/mentor"; 04:15Z, asked which calendar: "Live Google Calendar".
- Files: `app/go/mentor/{page.tsx,login/route.ts,logout/route.ts}`, `lib/mentor/{session.ts,ics.ts,fetch-calendar.ts}`, `tests/unit/gate-mentor.test.ts`, this entry.
- Design: password only in env `MENTOR_PASSWORD` (12+ characters, set by the owner in Vercel; gate stays shut if unset); session = signed httpOnly cookie (HMAC-SHA256 keyed from the password, 12 h, path `/go/mentor`); wrong password waits ~0.9 s. Calendar = owner's private iCal address in env `MENTOR_ICS_URL`, fetched on the server only after the password check; never sent to the browser. Recurrence, moved and cancelled instances, all-day spans; times shown in New York time. No client-side crypto, no secret or calendar data in the repo.
- Verification: lib logic run with Node 22 type stripping; CI runs typecheck, lint, `tests/unit/gate*` (includes gate-mentor) and build.
- Known risks: no persistent rate limit (serverless); strength rests on a long password. Anyone with the password sees the whole calendar.
- Next: owner sets the two env vars in Vercel (Production), merges, then checks /go/mentor locked and unlocked.

## 2026-11-03 update — ArtLoop logo v2 (canonical files; v1 retired)

- Branch `labs/artloop-logo-v2` from `main` @ `6c95776`; draft PR. Division: infrastructure-construction. Product: ArtLoop (brand assets). Visibility public (files under `public/brand/artloop/`); data mode n/a; change type product-specific. No page, route, registry or dependency changes.
- Owner instruction: George, 2026-11-03: the ArtLoop logo in use is to be retired permanently and replaced with the two attached images (full lockup; compact lockup).
- Files: `public/brand/artloop/{artloop-lockup-full.svg, artloop-lockup.svg, artloop-mark.svg}` (traced vectors), the two source images under `docs/brand/reference/`, and `docs/brand/ArtLoopLogo.md` (rule, canonical files, where v1 still appears, swap plan).
- Verification: rendered all three SVGs side by side against the sources, and the mark at 260/64/32/16 px. They match the sources; at 16 px the infinity is very small.
- Next recommended task: after #290, #291 and #294 merge, one PR replaces every v1 instance listed in `docs/brand/ArtLoopLogo.md`, including the #290 animated hero geometry and the favicon, icon and OG card. Done when `git grep 'translate(435,16)'` is empty.

## 2026-11-03 update — ArtPlex logo v2 (draft 2, in review with the owner)

- Branch `labs/artplex-logo-v2` from `main` @ `6c95776`; draft PR. Division: infrastructure-construction. Product: ArtPlex (brand assets). Visibility public (files under `public/brand/artplex/`); change type product-specific. No page, route, registry or dependency changes.
- Owner direction 2026-11-03: use the compass logo from the attached concept sheet, finalize with Claude. Owner decisions: no claim symbol; tagline "ESTIMATION PLATFORM"; credit line uses the existing official Artemis mark (owner to supply); new vector hero instead of the generated poster.
- Files: 8 SVGs in `public/brand/artplex/`, generator `scripts/brand/build_artplex_logo.py`, two sources in `docs/brand/reference/`, and `docs/brand/ArtPlexLogo.md`.
- Verification: rendered review sheet (lockups light and dark, app icon 512 to 16 px, one-colour marks, detailed mark, hero). Ruler 0–5 reads clear of the legs.
- **Final** (owner, 2026-11-03 05:06 EST): draft 3 approved; the credit line stays text only until the owner supplies the Artemis mark.
- Draft 3 (owner, 2026-11-03): ruler 13 units (0–13, in front of the legs), semicircle removed, hero logo-only (temple and city removed).
- Next: owner feedback and the Artemis mark; then mark final, and swap together with ArtLoop v2 after #290, #291 and #294 merge.

## 2026-11-02 update — ArtPlex command room (registered 3D scene)

- Branch `labs/artplex-command-room` from `main` @ `0279478`; draft PR. Division: infrastructure-construction (Artemis Construction, estimating). Product: ArtPlex introduction page. **Not** the gated ArtPlex control panel; no data from it.
- Lifecycle active_lab; visibility public_safe_demo with `approved_public: true` (approval = owner merge of this PR); data mode synthetic (pursuits A–F in `components/scenes/artplex-command-room/pursuits.ts`); change type product-specific. Governing ADR-015; ADR-017 native visual (a pursuit command board); ADR-014 unchanged for `/labs/artplex`.
- Owner instruction: George, 2026-11-02, after approving the ArtLoop scene preview (PR #288): "How about the other page (for ArtPlex)?"
- Files: new `components/scenes/artplex-command-room/{index.tsx,pursuits.ts,passport.md}`, new `public/textures/artplex-command-room/fallback.svg`; one appended entry in `data/scene-registry.json`; one line in `components/scenes/SceneIsland.tsx`; one link paragraph under "The command picture" in `public/standalone/artplex.html` (new tab).
- Shows the page's three ideas on six synthetic pursuits: countdown arcs (Pursuit D shows NOT SET, no arc), ball-in-court token hopping between the six named owners, five gates with Pursuit E at a red hard stop; bid closes fly packets into a central experience ledger.
- Merge note: #288 merged first (`d68bfea`); main merged into this branch and the append conflicts in `data/scene-registry.json`, `SceneIsland.tsx` and this file resolved by keeping both entries.
- Verification (after merging main with #288): `npm run typecheck` clean; eslint clean on touched files; `validate-scenes` 9 scenes valid; scene unit tests 49/49; `npm run build` exit 0 with placeholder public Supabase values (known `/control` environment limit otherwise); 3D island 261.7 KB gz with both scenes (budget 400 KB); homepage hero unchanged. Browser check on `next start` (software WebGL, simulated 8 cores): overview, labels, NOT SET and hard stop render; the Gates view button focuses Pursuit E; hand-off to the SVG fallback with no page errors. Real-GPU fps not measured.
- Known risks: scene page indexable while `/labs/artplex` is noindex (same open decision as #288).
- Next recommended task: owner eyeball on the Vercel preview; merge #288 and this PR, resolving the append conflict.

## 2026-11-02 update — ArtLoop agents office (registered 3D scene)

- Branch `labs/artloop-agents-office` from `main` @ `0279478`; draft PR. Division: infrastructure-construction (Artemis Construction, estimating). Product: ArtLoop introduction page. **Not** the gated `artloop-ws` workspace; no data from it.
- Lifecycle active_lab; visibility public_safe_demo with `approved_public: true` (approval = owner merge of this PR); data mode synthetic; change type product-specific. Governing ADR-015; ADR-017 native visual (an estimating office); ADR-014 unchanged for `/labs/artloop`.
- Owner instruction: George, 2026-11-02, after reviewing a single-file prototype: "Agreed. Please go ahead" (an agents-office 3D animation for ArtLoop, in the style of ploy.ai).
- Files: new `components/scenes/artloop-agents-office/{index.tsx,stages.ts,passport.md}`, new `public/textures/artloop-agents-office/fallback.svg`; one appended entry in `data/scene-registry.json`; one line in `components/scenes/SceneIsland.tsx` (dynamic import); one link paragraph under "The loop" in `public/standalone/artloop.html` ("Walk the loop in 3D: the agents office →", new tab, as the page's other links).
- Design boundary: ADR-015 allows 3D only on registered scene routes, so the scene lives at `/labs/scenes/artloop-agents-office` and `/labs/artloop` links to it. Embedding it in `/labs/artloop` (or scroll-driving it there) needs an ADR-015 amendment first.
- Verification: `npm run typecheck` clean; `npm run lint` clean; `validate-scenes` 8 scenes valid; `tests/unit/scene-registry.test.ts` + `scene-island-decision.test.ts` 49/49 pass; `npm run build` exit 0 with placeholder public Supabase URL/anon key (without them the build stops at `/control` prerender, the known environment limit); 3D island 257.5 KB gz (budget 400 KB); homepage hero unchanged (1.5 KB gz). Browser check on `next start` (software WebGL, simulated 8 cores): all five desk labels render, label click focuses the desk, the scene hands over to the SVG fallback with no page errors; the fallback also shows on the real 2-core container (low-device rule). In software rendering both this scene and botanical-garden drop under the 20 fps floor after ~3 s and fall back as designed; real-GPU fps not measured here.
- Known risks: the scene page is indexable (approved public_safe_demo) while `/labs/artloop` is noindex; the owner may want it noindex.
- Next recommended task: owner eyeball on the Vercel preview (desktop and phone); then an ArtPlex command-room scene as its own PR.

## 2026-10-29 update — /demo/pending-contracts/a1-estimates-01.01 forwards to the gated ArtLoop workspace

- Branch `feature/demo-pending-contracts-a1-estimates`. Division: Artemis Construction (estimating). Product: ArtLoop 2WTC HVAC estimating workspace (owned and built in `yazilimlar/artloop-ws`, release R0.7-rc1).
- Visibility class: **authenticated**. Data mode: **private approved** (WDF-authorized controlled bid material). Artemis holds none of it.
- Change: `next.config.mjs` only. A redirect sends the entry URL to `…/app`; two `beforeFiles` rewrites forward `…/app` and `…/<path>` to `https://artloop-ws.vercel.app`; a noindex header rule. The ArtLoop gate (George + @wdfinc.net + @tutorperini.com, emailed one-time code) runs in that project and decides every request.
- Owner instruction: George, 2026-10-29, publish at this URL, gated (ArtLoop GD-12).
- Risks: the ArtLoop session cookie is set on artemis.agoraxai.com (`__Host-`, Path=/, HttpOnly, SameSite=Strict), so the browser also sends it to other Artemis paths; Artemis cookies are forwarded to artloop-ws on these paths. Mail delivery (Resend) must be configured in artloop-ws before @wdfinc.net / @tutorperini.com users can sign in.
- Verification: rules evaluated from the config (redirect, both rewrites, noindex). Live check after merge: signed-out request to the entry URL ends at the ArtLoop access page.

## 2026-10-15 update — Radcliffe split: its own Diana style; the classic Gallery restored

- Branch/PR: `labs/radcliffe-separate-style` from `main` @ `7d72e16`, new draft PR (this PR). Owner design correction 2026-10-15 after #204 merged: the Radcliffe should not have taken over the Gallery style — the five grid layouts (Wall, 3×5, 4×4, 4×12, 6×8) became ring configurations and the classic Gallery was lost.
- What changed (`components/labs/LabsAtlas.tsx` only + this record): a new AtlasStyle `radcliffe` (union, `ATLAS_STYLES`, `ATLAS_STYLE_META`, `ATLAS_ENV` — same env values as gallery — and `DIANA_STYLES`). The v2 building scene is re-keyed from `gallery` to `radcliffe` with behaviour unchanged, except its layout table is replaced by one fixed config `RADCLIFFE_RING_LAYOUT` (rings [7, 6], ringYs [4.6, 9.3], sizes [[3.6, 2.24], [3.1, 1.94]], plateScale 0.8 — the former "Wall" ring entry); the four ring-form layout entries are deleted. The Gallery is restored verbatim from the pre-Radcliffe file at `c603b39`: `GalleryLayout` type/data (rows/cols; storage key `labs-gallery-layout` and ids unchanged), the gallery scene branch (Architect's wall, pedestal Diana via `buildDianaCenterpiece(0, 0, 5)`, arrow shot from the pedestal Diana), layout-dependent camera framing, and the gallery meta blurb. The chain-final `else` (Radial) block is the v2 file's, preserved once, after the radcliffe link.
- Gates: layout selector renders for gallery only; Outside|Inside toggle and the view-swap veil are radcliffe-only; the view key is renamed `labs:gallery-view` → `labs:radcliffe-view` with a one-time fallback read of the old key; room tint controls render in both gallery and radcliffe (both styles carried rooms historically); the world-still root-rotation skip now applies to radcliffe only (gallery rotates again, as the classic did); the shot click gate accepts both styles, each firing from its own active Diana. Rooms, finishes, and the size slider behave as before.
- Ownership: Artemis Labs incubation (`artemis-labs`), Labs Atlas surface, route `/labs`, active lab, public, data mode unchanged (public-safe demo content), change type product-specific. ADR-006 (Labs incubation) and ADR-015 (3D layer) boundaries unchanged — no routing, dependency, rendering-engine, or registry change. Executor: Muse (OctopusG), at the owner's direct instruction 2026-10-15 ("take care of this from start to finish") — a one-task executor exception in the same pattern as DeepSeek's Radcliffe v1/v2 execution. The executor is also this concern's usual integrator, so the independent gates matter: Grok challenges the frozen SHA and the owner's preview eyeball is the acceptance gate.
- One-writer check (2026-10-15, GitHub API): open PRs #205, #134, #53, #52, #42 — file lists checked; none touches `components/labs/LabsAtlas.tsx`.
- Verification: `npm run typecheck` clean (`tsc --noEmit`, no errors). `npm run lint` clean (no ESLint warnings or errors). `npm run build`: compiled successfully in 117s and passed type validation; static export then stops at the `/control` prerender ("Supabase is not configured") because the executor sandbox has no Supabase env vars — verified identical on the unmodified base `7d72e16` in the same environment (same error, same digest `3362779873`), so this is a pre-existing environment limitation, not a regression from this change; CI provides the full-build gate. Dev-server smoke: `/labs` served 200, and the compiled `/labs` chunk contains the new radcliffe meta title, the restored gallery blurb, and the `labs:radcliffe-view` key. Code-level parity: per-style branch comparison against the base file shows the eleven other scene branches byte-identical; the restored gallery segment is byte-identical to the `c603b39` source segment. Visual pass was NOT run in the executor environment (no GPU/browser there).
- Governance note: `docs/GOVERNANCE-TOOLS.md`, `docs/PR_REVIEW_OWNER_GUIDE.md`, and `SPEC-CONFLICTS.md` do not exist in this repo (confirmed in the v2 run); governance followed per `AGENTS.md`, `CLAUDE.md`, `ENGINEERING/AI_SESSION_START_PROTOCOL.md`, `ENGINEERING/AI_AGENT_RULES.md`, `ENGINEERING/PROJECT_GENOME.yaml`.
- Next recommended task: Grok challenge on the frozen SHA; owner eyeball on the Vercel preview of BOTH styles (Gallery in all five layouts — real grids with dormant frames in 4×12/6×8; Radcliffe with no layout selector — orbit + Inside unchanged; Pantheon and Constellation unchanged; repeated Gallery↔Radcliffe switching); owner merges; Muse verifies live at /labs.

## 2026-10-14 update — Radcliffe Gallery v2 re-scope: Diana in orbit + the reading room

- Branch/PR: same `labs/gallery-radcliffe-camera`, same PR **#204** (still draft; title and body rewritten for v2). This entry **supersedes the 2026-10-13 v1 entry below** — v1's pedestal design was replaced per the owner's chosen directions 2 + 3 before any merge; v1's SHA was never merged.
- Gallery v2: the Radcliffe Camera (drum r 7.4, dome apex ≈ 15.46, lantern ≈ 17.6) replaces the Architect's wall as the Gallery building — world-still at (0, 0, 5), on a plaza with Diana's gold orbit ring at r 11.5. The 13 screens ring the drum in two rings by default (lower 7 / upper 6, r 8.35, flagship boost kept); the five layouts re-interpret as ring configurations (Wall 7+6; 3×5 5/4/4; 4×4 4/3/3/3; 4×12 4×4 with 3 book-spine slots; 6×8 5/5/5 with 2) from one data table. Dormant and category-filtered slots show dark book-spine panels with three gold ticks. Diana rides the orbit (0.11 rad/s, bow toward the drum) — pausing on hover, during a shot, and entirely under reduced motion (parked front-left). A View toggle (Outside | Inside, localStorage `labs:gallery-view`, ~300 ms veil swap) opens the reading room: inward-facing screens at r 7.05 (their own planes — titles read correctly, not mirrored), 8 desks with warm lamps, central catalogue table, balcony ring, dome interior with two coffer rings, and the room tint washing the interior wall. Inside, Diana stands at the room's centre on the table at 0.55× of her orbit scale, facing the entrance. The arrow shot machinery is unchanged; it recomputes the active Diana's bow at every shot.
- Files: `components/labs/LabsAtlas.tsx` only (+ this record). `buildDianaCenterpiece` is reverted to its pre-v1 3-arg form; the five other Diana styles and the other 12 Atlas styles are byte-identical. No new files, assets, dependencies, routes, or registry entries.
- Declared deviations from the v2 pack (flagged, not silent): drum h 5.6 → 8.6 (only value consistent with the pack's own dome-apex target ≈ 15.5 and its layout scales); 4-ring layouts at 0.68× (pack ≈ 0.75; same fit arithmetic); 4×12 / 6×8 scales chosen (0.68 / 0.85, unspecified); exterior ring radius 8.35 (pack ≈ 7.95; screens must clear the column shafts at r ≈ 8.19); inside maxDistance 6.6 (pack 9 — 9 leaves the room through the wall); inside polar clamp added after the visual pass caught the camera dipping below the floor line; interior Diana scale clamped (0.55× slider, ≤ 0.21) so the room always contains her; interior floor disc and tint-wash overlay added (implied by the interior list); exterior camera tuned to (0, 12, 44) for full-building framing.
- Verification: `npm run typecheck` clean; `npm run lint` clean; `npm run build` exit 0 (compiled 23.2s; `/labs` 19.9 kB / 131 kB; scene validators OK). Visual pass on local dev: building still while Diana completes an orbit; screens legible on both rings; book spines under filtering and in padded layouts; 3×5 and 4×4 re-ring without overlap; Diana grounded at 0.20× and 1.00×; arrow shots from four orbit positions each opened the clicked lab (troy-time-atlas ×2, sewer-utility-intelligence-bridge, nyc-sewer-simulator); reduced motion parks her front-left and opens directly; Inside reads correctly (no mirrored titles), desks/lamps/table/balcony/dome visible, Diana centred on the table, camera stays in the room, and toggling back restores the exterior camera and orbit; pantheon unchanged. 0 console errors. Owner eyeball on the Vercel preview remains the acceptance gate; Grok challenges the frozen SHA; the executor does not merge or deploy.
- Worktree note: probe artifacts removed; `feature/exhibition-recovery` (HEAD `61421ec`) untouched.
- Next recommended task: owner eyeball, outside + inside, and a decision on the declared deviations; after merge, Muse verifies live at /labs.

## 2026-10-13 update — Radcliffe Camera in the Labs gallery (Gallery style only; superseded 2026-10-14 by the v2 re-scope above)

- Branch: `labs/gallery-radcliffe-camera` (artemis-labs incubation, `/labs` gallery, active_lab, public, no data change). Draft PR; the owner merges.
- In the Gallery style only, `buildDianaCenterpiece` gains an optional 4th param `radcliffe = false`: Diana's plain stone pedestal becomes a scale Radcliffe Camera (Gibbs, Oxford, 1737–49) — plinth, rusticated ground floor, columned circular drum (8 windows, 16 columns), entablature, octagonal drum, lead dome, terrace — and she stands on the terrace where the lantern would be. The stack folds to exactly 3.60 (her existing dais height) and never exceeds radius 5.28 (her existing footprint), so the statue, `BOW_LOCAL (0, 26, −1)`, the charge glow and the shot state machine are untouched. Adds the "Radcliffe Camera · Oxford 1749" nameplate and names the new centerpiece in the Gallery blurb.
- The other five Diana styles (pantheon, agora, geodesic, octagon, rotonda) keep 3-arg calls and the plain pedestal, byte-identical. One file changed: `components/labs/LabsAtlas.tsx` (three spots). No new files, assets, dependencies, routes, or registry entries; screens, layouts, room tints, arrow/charge/trail/flash code, finishes and the size slider are not touched.
- Verification: `npm run typecheck` clean; `npm run lint` clean; `npm run build` exit 0 (compiled in 17.4s, 114/114 static pages, scene validators OK). Owner eyeball on the Vercel preview is the acceptance gate, then Grok challenges the frozen SHA; the executor does not merge or deploy.
- Visual pass on local dev (executor, browser): stack renders in layers at 0.20×/1.00×; the 8 windows read between the 16 columns; both nameplates legible and clear of each other; Wall/4×4/6×8 layouts and Abyss/Bone rooms read with screens unobstructed; screen click runs charge → arrow → open in normal motion and opens directly under `prefers-reduced-motion`; pantheon still shows the plain pedestal (no Radcliffe leak). 0 console errors (only the pre-existing THREE.Clock deprecation warning).
- Known visual notes for the review, kept exactly as the launch-pack geometry table specifies (not improvised): (1) the rustication ring nearer the wide end of the tapered ground-floor wall tucks ≈0.02 units inside it, so only the other ring reads as a band; (2) the acceptance line "statue feet sit exactly on the terrace" does not hold with the literal table — the statue's base is a moon sphere whose ground-contact geometry sits ≈3.7 group units off the dais axis (≈0.2 above y 3.60), so it hovers beside the dome rather than resting on the r 1.0 terrace; the old pedestal's top disc (r 4.2) covered that offset, which is why the previous design read as seated. Computed by replicating `getDianaStatue`'s fit against `public/labs/diana.glb` (lowest vertex at group-local (3.56, 3.81, −1.09), r 3.73; base patch r 2.35–5.16) and confirmed visually at 1.00×. Any remedy (e.g. a balustrade ring near the dome base at y 3.60) changes the geometry table and is for Muse/owner/Grok, not the executor.
- Worktree note: `feature/exhibition-recovery` (another session's local work, HEAD `61421ec`) is untouched; `main` was fast-forwarded `16461bb → c603b39` by owner instruction before this branch was cut.
- Next recommended task: owner Gallery eyeball at 0.20×/1.00× in light and dark rooms plus a decision on the terrace-vs-statue-base note above; after merge, Muse verifies live at /labs.

## 2026-10-04 update — bubble sort via hand-written canvas (ADR-020 Tier 2)

- Branch: `feat/bubble-sort-canvas` (core-platform, site-shell, active_lab, public_safe_demo, synthetic). Draft PR.
- The Tier 2 gate evaluation (`docs/history/adr-020-tier2-gate-report.md`) found no viable npm package, so Tier 2 uses the ADR-020 fallback: hand-written Canvas 2D, no library. ADR-020 carries the amendment; no new dependency.
- New registered scene `bubble-sort` (`/labs/scenes/bubble-sort`, approved public, `type: "canvas-2d"`): 20 bars, seeded shuffle (no `Math.random`), one comparison per step, pure step generator in `algorithm.ts`, static SVG fallback of a mid-sort state.
- Scene `type` enum is now `"3d" | "canvas-2d"` (the unused `manim` value is gone). `validate-scenes.mjs` rejects unknown types. `SceneIsland` skips the WebGL check for canvas-2d scenes (`CANVAS_2D_SCENES`), since they do not need it.
- Next recommended task: a second Tier 2 figure (graph traversal or dynamic programming), or Tier 3 (ManimCE explainer video).

## 2026-10-04 update — Gaussian surface via plain R3F (ADR-020 Tier 1)

- Branch: `feat/gaussian-surface-r3f` (core-platform, site-shell, active_lab, public_safe_demo, synthetic). Draft PR.
- MathBox was rejected at Gate 3 (it imports `WebGL1Renderer`, `LuminanceFormat`, `LuminanceAlphaFormat`, all removed from three in r163; unmaintained since 2023-05). ADR-020 carries the amendment; no new dependency.
- New registered scene `gaussian-surface` (`/labs/scenes/gaussian-surface`, approved public, `type: "3d"`): z = exp(-(x²+y²)/2σ²), σ = 1, 4,225 vertices, blue → cyan → gold, static SVG fallback generated from the same maths.
- The scene registry schema gains the optional `type` field (`"3d" | "manim"`, default `"3d"`); the validator is unchanged until the first Tier 2 PR.
- Next recommended task: Tier 2 gates for Manim-Web (bubble sort, 20 items).

## 2026-10-04 update — ADR-020 (algorithm visualizations)

- Branch: `governance/adr-020-algorithm-visualizations` (core-platform, site-shell, governance, internal_operations). Draft PR; takes effect on merge.
- ADR-020 picks a three-tier path: R3F + MathBox (3D surfaces, existing island), Manim-Web (2D algorithm animations, separate island with its own budget), ManimCE (pre-rendered explainer videos, offline, never in CI). Each library is adopted only after license, size, compatibility, accessibility and fallback gates in its implementing PR; no library is installed or evaluated here.
- Amends ADR-015 (allows MathBox over the single `three` instance; scene registry gains optional `type: "3d" | "manim"`). Starting Manim island budget of 150 KB gz is an assumption for the owner to confirm.
- Not changed: no code, no dependencies, no registry or schema files. The schema and validator update comes with the first Tier 2 PR.
- Next recommended task: Tier 1 proof (MathBox Gaussian surface), starting with the adoption gates.

## 2026-10-04 update — native_visuals applied (ADR-017 follow-up)

- Branch: `governance/adr-017-native-visuals-apply` (core-platform, site-shell, governance, internal_operations). Non-draft PR; the owner merges.
- Applied the optional `native_visuals` field: five products (civicbid, construction-intelligence, utility-field-claims, artemisix19, turkiye-atlas) and five divisions (infrastructure-construction, atlas-places, finance-decision-systems, knowledge-academy, natural-systems). Every other entry is unchanged; absent means the site shell grammar.
- `lib/registry/load.ts` types gain `native_visuals?: string[]` (undefined when unset); `/control` gains a "native visuals" column. No product page was reworked.
- Next recommended task: extend `native_visuals` to the remaining products, one division at a time, as their pages are reworked.

## 2026-10-03 update — ADR-019 (DayOS compositional architecture)

- Branch: `governance/adr-019-dayos-compositional-architecture` (core-platform, dayos, governance, internal_operations, mixed_explicit). Draft PR; takes effect on merge.
- ADR-019: DayOS owns the Daily Ledger and correlation layer; Dawarich (location) and Immich (media) run unmodified as separate self-hosted AGPL services behind `lib/dayos/interfaces/` with adapters as the only integration code. Read-only in v1, single Mac, no public deployment, no real personal data in the repo.
- Facts about Dawarich's MCP endpoint, Immich's API and the AGPL reading come from the owner's brief and are verified at adapter time; legal confirmation is needed before any distribution or modification.
- Not changed: no code, no deployments, no dependencies, no registry YAML. The `dayos` registry entry (division, family, maturity, data mode) needs a follow-up registry PR; the existing v0.9.8 prototypes are unchanged.
- Next recommended task: build step 2, deploy Dawarich and Immich locally with Docker (outside this repo's deploy path).

## 2026-10-03 update — DayOS v0.9.8c rebased (PR #56, stack part 3 of 3)

- Branch: `feature/dayos-v098c-scenario-overlay`, rebased onto `main` (d961272) after #54 and #55 were squash-merged. The owner merges.
- Boundary: #55's branch was force-pushed after #56 stacked on it, so the merge-base of the two branches (`4d171ca`) is not #56's parent and would have replayed 16 stale commits. The real parent is the old #55 tip `858c7cf`; `git rebase --onto origin/main 858c7cf` replayed only #56's 7 commits, with no conflicts.
- `/dayos-v098c` is `noindex` through a new `layout.tsx`. It is not in the sitemap or navigation. There was no duplicate `src/app` copy.
- Registry: one comment line on the existing `dayos` entry lists all three routes; `canonical_route` is unchanged and there is no second entry.
- With `tests/` now in the vitest include (#55), `tests/v098c_scenario_core.test.ts > recomputes timing` failed: it expected leaveBy 1900 / slack 900, which only holds if the 5-minute `prepDeltaMin` in its own input is ignored. The engine gives 1600 / 600 (transit 2100 s, prep 900 s). The test was corrected to the engine's values (same call as the owner's #55 decision); the engine is unchanged. Owner: confirm.
- DayOS stack complete (#54, #55 merged; #56 ready for the owner). Remaining DayOS items: unpkg Leaflet (#54) and Open-Meteo (#55) runtime fetches, accepted at noindex_review only; maturity, data mode, division and family are still UNREVIEWED.

## 2026-10-03 update — DayOS v0.9.8b test fix and vitest scope (PR #55)

- Branch: `feature/dayos-v098b-telemetry-critical-timing` (core-platform, dayos, active_lab, noindex_review). The owner merges.
- Owner decision: trust the engine. `tests/v098b_battery_projection.test.ts` now expects 29.75 (1.2 + 8.5*0.5 + 4.8 = 10.25 %/h over one hour from 40%), with the formula in a comment. `src/dayos/engines/batteryEngine.ts` is unchanged.
- `vitest.config.ts` now includes `tests/**/*.test.ts(x)`, so the DayOS gate tests under `tests/` (v098a, v098b) run in `npm test` and CI. 218 tests run, up from 211.
- Registry: unchanged. Next: #56.

## 2026-10-03 update — DayOS v0.9.8b rebased (PR #55, stack part 2 of 3)

- Branch: `feature/dayos-v098b-telemetry-critical-timing`, rebased onto `main` after #54 was squash-merged. Only #55's own nine commits were replayed (`git rebase --onto origin/main 3697d91`); the six old #54 commits were dropped. The owner merges.
- `/dayos-v098b` is `noindex` through a new `layout.tsx`. It is not in the sitemap or navigation. There was no duplicate `src/app` copy of this page.
- Open-Meteo: the runtime fetch to `api.open-meteo.com` in `src/dayos/connectors/openMeteo.ts` is kept and now carries a comment. Accepted at noindex_review; it must be blocked or replaced before any public_safe_demo upgrade.
- Registry: only a comment on the existing `dayos` entry records `/dayos-v098b` as an additional route; `canonical_route` is unchanged and no second entry was added.
- Next: #56 (scenario overlay).

## 2026-10-03 update — DayOS v0.9.8a rebased (PR #54, stack part 1 of 3)

- Branch: `feature/dayos-v098a-spatial-intelligence`, rebased onto `main` (core-platform, dayos, active_lab, noindex_review, product-specific). The owner merges from `~/Projects/artemis-admin`.
- `/dayos-v098a` is now `noindex` through a new `layout.tsx` (the page is a client component). It is not in the sitemap or navigation.
- Removed the dead duplicate `src/app/dayos-v098a/page.tsx` (C8); nothing imported it. `src/dayos/` stays: the `app/` page imports it.
- Registry `dayos`: `lifecycle: active_lab`, `visibility: noindex_review` (owner decision), `canonical_route: /dayos-v098a`, `canonical_branch: main`. Maturity, data mode, division and family are still UNREVIEWED.
- Remaining item: the page loads Leaflet from unpkg at runtime. Acceptable under noindex_review; it must be self-hosted or pinned with SRI before any public_safe_demo upgrade.
- Next: #55 (telemetry; Open-Meteo runtime fetch), then #56.

## 2026-10-03 update — Evolution Archive visualization layer

- Branch: `feat/evolution-visualization` (core-platform, artemis-evolution-archive, active_lab, internal_operations, live_derived). Draft PR; builds on ADR-018, PRs #99-#102.
- `/evolution` now shows stats, a GSAP scroll timeline, an ADR lineage graph and a registry-flow area chart (Observable Plot), and a 3D architecture map. The earlier structure record moved unchanged to `components/evolution/StructureRecord.tsx` at the bottom of the page.
- New scene `evolution-architecture-map` is registered in `data/scene-registry.json` (internal_operations) so the 3D map stays inside the ADR-015 island; MathBox is not used.
- New dependencies: `gsap` (standard "no charge" license) and `@observablehq/plot` (ISC, depends on d3).
- New route `/api/evolution-data` (auth, 404 otherwise, `no-store`).
- Not verified: a signed-in browser render of `/evolution` (needs the allowlist and a session).
- Next recommended task: browser QA of the page; decide the public home of the structure record.

## 2026-10-02 update — Evolution Archive extraction pipeline

- Branch: `feat/evolution-extraction` (core-platform, site-shell, active_lab, internal_operations, live_derived). Draft PR; builds what ADR-018 (PR #99, merged) authorizes.
- Added: `scripts/extract-evolution.mjs`, generated `data/evolution.json`, `.github/workflows/evolution-update.yml` (bot branch + PR, never pushes to main), `tests/unit/evolution-extraction.test.ts`.
- `/evolution` is now noindex and behind `requireAuth()`, removed from the sitemap. Its existing content is kept; no UI rebuild (Session 3).
- Registry: the existing `artemis-evolution-console` entry was updated in place (no duplicate): core-platform, platform-governance, active_lab, internal_operations, live_derived, canonical route `/evolution`.
- Owner setup: enable "Allow GitHub Actions to create and approve pull requests" for the bot PR to open.
- Next recommended task: Session 3 visualization layer (timeline, supersession graph, flow, matrix).

## 2026-10-02 update — ADR-018 (Evolution Archive) proposed

- Branch: `governance/adr-018-evolution-archive` (core-platform, site-shell, governance, internal_operations). Draft PR; ADR-018 takes effect on merge.
- ADR-018 authorizes a generated archive at `/evolution` (`data/evolution.json`, `scripts/extract-evolution.mjs`) and fixes the v1 visualization stack and approved dependencies.
- The `/evolution` route will be reclassified from UNREVIEWED to internal_operations and noindex. Today it is a public, indexable page listed in the sitemap; that change, the fate of `/api/public/artemis-structure`, and the registry entry are implementation-PR work.
- Not changed: no code, no dependencies, no `data/evolution.json`, no route or registry changes.
- Next recommended task: implementation PR (extractor + data file + route reclassification), then the visuals one at a time.

## 2026-10-02 update — corrections to stale facts

Full acceptance state: see docs/VERIFICATION.md

- Branch for this record: `governance/verification-and-design-language` (governance, core-platform, site-shell, internal_operations, mixed_explicit).
- Scenes: the "1 scene (`hello-orb`)" line in the M1–M7 closure below is stale. `data/scene-registry.json` now registers 4 scenes: hello-orb, spatial-proof-surface, botanical-garden, site-hero.
- Auth and proposals: "M3 magic-link email delivery not yet verified" and "M5 live end-to-end test deferred" are closed. The owner verified both on 2026-10-02 (PR #97 opened from /control/propose).
- Since the closure record: ADR-016 and the homepage hero scene (#93), standalone lab sandboxing and CDN pins (#94), role-aware AGENTS.md (#95), and the homepage video section and /integrate page (#96) are merged.
- New: ADR-017 (contextual design language) is accepted. The `native_visuals` registry field is proposed only; a follow-up registry PR applies it.
- Not changed in this update: no code, no schema, no registry YAML. Everything below is preserved as history.

## Session 2026-10-01 21:45 — M1–M7 programme closure

- State at closure: `main` @ `ed955e9` (PR #86). PRs #66–#86 are all merged.
- Branch for this record: `governance/handover-m1-m7`. The sections below this one are earlier same-day records, kept as history; their "current state" lines are superseded by this section.

### What shipped
- M0: governance foundation:
  - CLAUDE.md pointer (PR #66);
  - Phase 1 inventory (PR #67);
  - Sala Rotonda noindex (PR #68);
  - registry sync (PR #69);
  - governance backlog (`docs/history/governance-backlog.md`).
- M1: /labs reads PRODUCT_REGISTRY.yaml (PR #70)
- M2: /control and /system-map (PR #71)
- M3: magic-link auth with allowlist (PR #76, ADR-011 via PR #75)
- M4: per-user profiles and roles, /dashboard per role (PR #78, ADR-012 via PR #77)
- M5: /control/propose opens GitHub PRs (PR #80, ADR-013 via PR #79)
- M6: sandboxed HTML execution with audit log (PR #83, ADR-014 via PR #81)
- M7: /labs/scenes/[id] immersive layer (PR #86, ADR-015 via PR #84; supersedes ADR-002)
- Governance:
  - ADRs:
    - ADR-007 through ADR-010 (PR #72)
    - ADR-011 (PR #75)
    - ADR-012 (PR #77)
    - ADR-013 (PR #79)
    - ADR-014 (PR #81)
    - ADR-015 (PR #84)
  - registry refinement (PR #73);
  - route noindex and division families alignment (PR #74);
  - docs (PRs #82, #85).
- Registries: 20 products, 7 divisions, 1 scene (`hello-orb`), 0 sandbox artifacts.
- CI: `governance-check.yml` moved from Node 20 to Node 22 (this PR; Vercel deprecated Node 20 on 2026-10-01).

### Known open items (backlog)
- M5 live end-to-end test deferred
- M3 magic-link email delivery not yet verified end to end (it blocks the M5 live test and the signed-in paths of M4–M6)
- Standalone labs load CDN Three.js and run same-origin (security follow-up)
- ~~Vercel Node 20 deprecation — bump CI to Node 22 or 24~~ (done in this PR: CI on Node 22)
- Component fallbacks for scenes (ADR-015 future)
- Drei installed but unused (useGLTF/Text need self-hosted DRACO/font)
- /login error and success messages render simultaneously
- ADR-008 bucket naming: client_or_owner_related vs client_or_partner_work
- BidRoom canonical URL (`/products/bidroom/contractor` vs `/labs/bidroom-exemplary-contractor`)
- `src/app/labs/bidroom-atlasiq` is live code imported by three routes (ADR-010 archive needs a move first)
- prime-industrial-erp still lists the `great_order_relationship_requires_adr` blocker after ADR-009

### Owner setup still required for M6
- `ARTEMIS_IP_SALT` in Vercel and `.env.local`
- The `execution_logs` migration applied

These are needed before any sandbox artifact is registered.

### Next recommended work
- Standalone-lab dispositions (sandbox or accept risk)
- Add a second real scene
- Migrate /labs/scenes/hello-orb to a real deliverable or remove

## Current State

- Repo: `yazilimlar/artemis-omni`
- Canonical branch: `main` (GitHub default branch: `main`)
- `main` at session start: `e2b833df76e7e41af325428b62a9d28e05b1e1a1` (PR #67)
- Work branch: `governance/registry-sync-2026-10`
- Production deployment state: **not verified in this session**. The last recorded verification is PR #12 (2026-07-11): Vercel READY on `artemis.agoraxai.com`.

## Session Ownership

- Division: core-platform (platform-governance)
- Product: none (governance)
- Lifecycle: governance · Maturity: n/a
- Visibility: internal_operations · Data mode: mixed_explicit
- Change type: governance
- Governing ADRs: ADR-005, ADR-006
- Source inventory: `docs/history/phase-1-inventory-proposal.md` (PR #67)

## Merged Since the Previous Handover (#13 → #68)

| Concern | PRs |
|---|---|
| CivicBid | #13 canonical bridge integration · #16 The Bid Room v2.1 · #18 deadline-sanity hotfix |
| LEVARA L28 / Artemis Nomad | #20 · #21 · #22 |
| Prime Industrial ERP | #23 public MVP · #58 controlled access route · #59 persistent backend prep |
| BidRoom suite | #24 Exemplary Contractor · #25 AtlasIQ · #26 route fix · #27 Evidence Engine V1 · #28 color fix · #29 switchboard |
| Geometric Workbench | #33 · #34 · #35 · #36 · #37 · #38 · #39 · #40 · #41 · #43 |
| Pınar Evleri | #45 · #46 · #47 · #48 · #49 · #50 · #51 |
| Anastasia Fantasia | #60 · #61 |
| Governance | #63 · #64 · #65 · #66 · #67 Phase 1 inventory · #68 Sala Rotonda noindex |

## Open Pull Requests

- #19 CivicBid: Bid Room public visibility and release safety
- #30 Pilot request owner notifications (touches `/api/pilot-requests`; see C15)
- #31 Artemis 2 foundation workspace
- #32 Vercel Speed Insights
- #42, #44 Geometric Workbench
- #52 Pınar Evleri Manager Operations MVP
- #53 Rainbow Botanics Atlas v10
- #54, #55, #56 DayOS v0.9.8a/b/c
- #62 Anastasia editorial chapters

Closed without merge: #57.

## Registry State After This PR

- `ENGINEERING/PRODUCT_REGISTRY.yaml` now has entries for: bidroom-suite, bidroom-exemplary-contractor, artemis-nomad, diana-moonshot, anastasia-fantasia-demo, dayos, pinar-evleri, prime-industrial-erp, geometric-workbench, sala-rotonda.
- Every new entry keeps division, family, lifecycle and maturity as `UNREVIEWED`. Owner classifications are recorded as comments.
- `civicbid`: PR #13 recorded as merged; `active_integration_branch` cleared; lifecycle still `rescue`.
- `artemis-evolution-console`: comment added; link to `/evolution` remains UNREVIEWED.
- Proposed schema fields are listed in the file header and **not** applied.
- `DIVISION_REGISTRY.yaml`, `TESTBED_MIGRATION_REGISTRY.yaml` and `PROJECT_GENOME.yaml` are unchanged.

## Known Unregistered Surfaces (not added; see inventory Table A)

- Division-level routes without a product entry: utility-intelligence-bridge (index, 3d-model, dual-story), george-aegean-quest, developmentandtest/kings-highway, developmentandtest/troy-time-atlas, finance-architecture-5d, artemis-tax-efficacy-alpha, rainbow-house-botanical, academy, library, insights, tools
- No evidence of ownership: geodesic-intelligence, Meander/Auremeander static assets
- Marketing product pages: /products/connect, /construct, /docs, /flow, /twin-atlas (C10)
- Site shell routes (/, /about, /solutions, /for, /case-studies, …)
- `/api/pilot-requests` (C15)

## Known Risks

- C9: Sala Rotonda iframes external content; noindex applied (#68), ADR pending.
- C12: `/labs/rainbow-house-botanical` and possibly `/rainbowbotanics` are indexable while Rainbow Botanics is registered noindex.
- C15: `/api/pilot-requests` has no owner and may handle personal data; PR #30 open.
- C7 / C8: duplicate surfaces and a shadow `src/app/` directory.
- U1: Great Order organizational relationship is unrecorded in governance.
- C14: many remote branches use prefixes outside the approved branch classes.
- CivicBid: Socrata schema-drift monitoring and automated integration tests remain production gates (see `ENGINEERING/FEATURE_PASSPORTS/CIVICBID_LIVE_COCKPIT_V1.md`).

## Verification (this session)

- Only `ENGINEERING/PRODUCT_REGISTRY.yaml` and `docs/HANDOVER.md` changed.
- `PRODUCT_REGISTRY.yaml` parsed successfully as YAML.
- No code or route changed, so typecheck, lint and build are not affected.

## Next Recommended Tasks

1. Sala Rotonda follow-up ADR (C9).
2. Client-work classification ADR (C13).
3. Great Order organizational relationship ADR (U1).
4. BidRoom registry review: division, family, canonical route (C10).
5. Prime ERP registry review after data boundary and Great Order are resolved.
6. Workbench consolidation: resolve duplicate code locations.
7. CivicBid: record the deployed-route review and decide on `rescue` → `active_lab`.

## Session 2026-10-01 — ADR batch 2026-10

- Branch: `governance/adr-batch-2026-10` (from `main` @ `6a5ad66`)
- Division: core-platform · Product: none (governance) · Visibility: internal_operations · Data mode: mixed_explicit · Change type: governance
- Files: `decisions/ADR-007-sala-rotonda.md`, `decisions/ADR-008-client-work.md`, `decisions/ADR-009-great-order.md`, `decisions/ADR-010-bidroom-registry.md`, `decisions/ADR-INDEX.md`, `docs/HANDOVER.md`
- Closes PR #67 items: C9 (Sala Rotonda), C13 (client work), U1 (Great Order), C10/C8 (BidRoom).
- Not changed: no code, no routes, no registry YAML. The ADRs decide values that the registry does not record yet:
  - ownership bucket and `operator` fields;
  - BidRoom division, family and lifecycle `rescue` (the registry currently says `UNREVIEWED`).
- Open items:
  - mapping Pınar Evleri's `client_or_owner_related` to `client_or_partner_work`;
  - where signed relationship records are stored;
  - whether `bidroom-exemplary-contractor` joins the `bidroom` family.

### Next recommended tasks

1. Registry refinement (governance):
   - apply ADR-008/009/010 values;
   - record visibility and canonical routes for hidden products;
   - resolve `artemis-labs` (incubation vs division) for `artemisix19`.
2. M3: auth for `/control` and `/system-map`.

## Session 2026-10-01: ADR-014 (sandboxed artifact execution)

- Branch: `governance/adr-014-sandboxed-execution` (from `main` @ `87789f3`)
- Division: core-platform · Product: site-shell · Change type: governance · Visibility: internal_operations
- Files: `decisions/ADR-014-sandboxed-artifact-execution.md`, `decisions/ADR-INDEX.md`, `docs/HANDOVER.md`
- Not changed: no code, no routes, no registries.
- Facts recorded in ADR-014:
  - no existing iframe uses `sandbox`;
  - Supabase session cookies are JS-readable (`httpOnly: false`);
  - `public/` files bypass route-handler headers.
- Known risk: existing standalone labs run same-origin and can read the session cookie. A per-lab disposition is a follow-up.

### Next recommended task

M6 implementation:
- `sandbox/<id>/` sources and `data/artifact-registry.json`;
- `/api/sandbox/[id]` with strict CSP including `sandbox allow-scripts`;
- `/labs/run/[id]`;
- an `execution_logs` migration with a `security definer` logging and rate-limit function;
- the `/control` artifact list.

## Session 2026-10-01: ADR-015 (immersive 3D layer)

- Branch: `governance/adr-015-immersive-layer` (from `main` @ `9de52be`)
- Division: studio-media (cross-division: core-platform rendering island) · Product: site-shell · Change type: governance
- Files: `decisions/ADR-015-immersive-layer.md`, `decisions/ADR-INDEX.md` (ADR-015 row; ADR-002 row marked superseded), `docs/HANDOVER.md`
- Not changed: no code, no dependencies, no registries.
- Facts recorded:
  - ADR-002 Phase 1 exists in `components/cinematic/` but no route mounts it;
  - the R3F path was never built;
  - `public/models` and `public/textures` are empty;
  - the standalone labs load Three.js from third-party CDNs at mixed versions;
  - `app/labs/[slug]` occupies the `/labs` dynamic segment, so scenes use `/labs/scenes/[id]`.
- Known risk (ADR-014 track): CDN-loaded Three.js in same-origin standalone labs.

### Next recommended task

M7 implementation:
- dependencies (fiber, drei, three);
- `data/scene-registry.json` and `scripts/validate-scenes.ts` wired into CI and the build;
- the island with runtime fallbacks;
- `/labs/scenes/[id]`;
- a synthetic first scene with a passport;
- self-hosted DRACO decoder and font.

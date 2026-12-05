# Claude return — Immersive6D next-version architectural + engineering plan

- Model: claude-sonnet-5 (Anthropic, via custom.legacy-anthropic helper)
- Date: 2026-12-05
- Status: completed (single API call, first attempt)
- Prompt: claude-prompt.md in this folder

---

# Artemis Immersive6D — Build Plan

## (a) Routes & Registry

```
app/art/immersive6d/page.tsx                    — series hub (hero reel, season list)
app/art/immersive6d/layout.tsx                   — shared OG/canonical base, WebGL capability check
app/art/immersive6d/temples/page.tsx             — collection index (grid, SSR cards)
app/art/immersive6d/temples/[slug]/page.tsx      — temple shell (loads registry entry → <TempleRoom/>)
app/art/immersive6d/temples/[slug]/opengraph-image.tsx — per-temple static OG render

lib/immersive6d/registry/
  index.ts              — getTemple(slug), listTemples(), listSeries()
  series.ts             — Series + Season typed arrays
  temples/
    sala-rotonda.ts      — TempleConfig object (one file per temple)
    (future) hypostyle.ts, naos-minor.ts

lib/immersive6d/geometry/   — shared parametric room engine (see c)
lib/immersive6d/components/
  RoomScene.tsx, RoomBuilder.ts, Medallion.tsx, PanelGrid.tsx,
  CameraDirector.ts, ControlsRig.tsx, OverlayUI.tsx, AudioDock.tsx

app/departments/art/sala-rotonda/page.tsx  — becomes redirect stub (see e)
```

Registry is the single source of truth: adding temple #2/#3 = new `temples/<slug>.ts` + assets folder, zero new route code.

## (b) In-house Three.js architecture

**Component family** (shared, parametrized by `TempleConfig`):
- `RoomScene` — canvas, renderer, scene graph root, suspense boundary, disposes on unmount.
- `RoomBuilder` — builds octagon shell, floor, ceiling from config (sides, radius, height).
- `PanelGrid` — instances 64 memory panels via `InstancedMesh` (1 draw call/material).
- `Medallion` — per-wall art medallion, swappable texture, glow ring, z-order enforced via geometry engine.
- `CameraDirector` — chapter-glide state machine (idle/axon/face/roof/transit), tween via `damp`-based lerp, drives OrbitControls target.
- `ControlsRig` — wraps `OrbitControls`, exposes view-preset API.
- `OverlayUI` — React overlay (DOM) for nav, layer toggles, narration dock — never inside canvas.
- `AudioDock` — HTMLAudioElement-backed, lazy-loaded per chapter.

**Asset pipeline**
- Source art: `public/immersive6d/temples/<slug>/art/*.ktx2` (Basis-compressed, generated at build from PNG via `toktx`), fallback `.webp` for non-KTX2 GPUs.
- Panel textures: shared atlas per temple, `panels-atlas.ktx2` (2048×2048, 4×2 grid per wall × 8 walls baked into 2 atlases max).
- Sizes: medallion art 1024×1024 max (8 walls = 8 textures); panel atlas 2 files ≤2048² each.
- Loading: `useGLTF`/`useTexture`-style loader via `three/examples/jsm/loaders/KTX2Loader`, Draco off (no geometry compression needed, procedural geometry). Textures lazy-loaded per visible wall + 1 neighbor prefetch; LRU-evict textures for walls >2 away from camera.
- Static assets served from same Next.js app/CDN — no external domains.

**Performance budget**
- JS bundle (three + deps) ≤ 280KB gzipped added to route chunk (code-split, not in root bundle).
- Texture memory ≤ 96MB resident (8 medallions @1024² KTX2 ~2-3MB each + 2 panel atlases ~6MB each + mipmaps).
- Draw calls ≤ 40 steady-state (shell: 3, panels: 1 instanced, medallions: 8, glow rings: 1 instanced, misc: ≤10).
- FPS target: 60fps desktop, 30fps floor on mobile mid-tier (throttle pixelRatio to 1.5 max, disable glow bloom pass on mobile).
- Mobile: touch-drag orbit, tap-to-advance chapter, disable roof preset pinch-zoom conflicts, texture quality halved via `devicePixelRatio`-gated atlas choice.

**Accessibility/fallback**
- `prefers-reduced-motion`: CameraDirector skips tweened glides, hard-cuts between chapter presets; narration still plays.
- No-WebGL: `RoomScene` feature-detects on mount; renders `RoomStaticFallback.tsx` — server-rendered image carousel of the 8 medallions with same metadata/alt text, same nav.

**SSR/SEO**
- `page.tsx` is a server component rendering head metadata + a static hero poster `<img>` (LQIP) behind the canvas mount point; canvas hydrates client-side only (`dynamic(..., {ssr:false})`).
- Metadata (title/description/OG) generated server-side from registry data, not from canvas — guarantees crawlable content even if WebGL never initializes.
- `app/sitemap.ts` includes hub, temples index, and each `[slug]` from registry (`listTemples()`), with `lastModified` from config field.

## (c) Parametric geometry engine (shared, tested)

`lib/immersive6d/geometry/octagonRoom.ts`:
```
buildRoom(cfg: RoomGeometryConfig): RoomMeshes
cfg = { sides, radius, height, wallPanelRadius, medallionRadius,
        medallionZ: {home:0.165, glowRing:0.145, panelFront:0.120, wall:0},
        panelGrid: {rows:4, cols:2}, reservedMedallionZone: BoxUV }
```
Encodes the settled rules as pure functions: `reservedZoneFor(wallIndex)`, `panelLayout(wallIndex)`, `medallionTransform(wallIndex)`, `zOrderOf(layer)`.

**Automated tests** (`lib/immersive6d/geometry/__tests__/`):
- `no-panel-in-reserved-zone.test.ts` — assert no panel UV rect intersects reserved medallion zone, for all 8 walls.
- `zorder-chain.test.ts` — assert `wall.z < panelFront.z < glowRing.z < artHome.z` holds for config and all overrides.
- `active-art-never-crosses-panel-front.test.ts` — simulate medallion "active" animation range, assert max z < panelFront.z always.
- `panel-radius-bounds.test.ts` — wall panel octagon radius clamped ≤0.58.
- `medallion-radius-centered.test.ts` — medallion radius ≤0.92, centered at exact wall mid-height (y == height/2).
- `min-gap-panel-medallion.test.ts` — minimum gap invariant between medallion edge and nearest panel edge > epsilon, parametrized across sides=6/8/12 for future temples.
- `instance-count.test.ts` — PanelGrid instance count == sides × rows × cols, draw-call count assertion.
- `config-roundtrip.test.ts` — every registry temple config passes all above (loop over `listTemples()`).

Engine takes `sides` as a parameter (not hardcoded 8) so hexagon/dodecagon temples reuse the same component — this is the "not a fork" guarantee.

## (d) Data model

```ts
Series   { id, slug, title, description, heroImage, seasons: SeasonRef[] }
Season   { id, seriesId, slug, title, order, temples: TempleRef[] }
Temple   { id, slug, seasonId, title, sides, radius, height,
           geometry: RoomGeometryConfig, chapters: Chapter[],
           audio?: AudioDockConfig, updatedAt, status: 'draft'|'live'|'retired' }
Artwork  { id, title, artist, year, medium, imageRef(ktx2/webp), altText, credits }
Chapter  { id, templeId, wallIndex (0-7), artworkId, panelImages: string[8*? / per wall],
           cameraPreset, narrationAudio?, caption }
```
One wall = one `Chapter` = one `Artwork` on the medallion + its panel set (8 panels/wall typical, config-driven).

**Sitemap/canonical/OG per level:**
- Hub (`/art/immersive6d`): canonical self, OG = series hero image, priority 0.8.
- Temples index: canonical self, OG = composite grid image, priority 0.7.
- `[slug]`: canonical self, OG = per-temple generated image (medallion collage via `opengraph-image.tsx`), Twitter `summary_large_image`, structured data `VisualArtwork`/`ExhibitionEvent` schema from Chapter/Artwork fields.

## (e) Phased build sequence

1. **Geometry engine extraction** — port rectified math into `lib/immersive6d/geometry`. *Done when:* all geometry tests pass against sala-rotonda's rectified values.
2. **Component family** — build RoomScene/RoomBuilder/Medallion/PanelGrid/CameraDirector off engine. *Done when:* local dev route renders sala-rotonda visually matching current external exhibit (manual diff + screenshot compare), budget met (draw calls ≤40, bundle ≤280KB).
3. **Registry + routes** — add `temples/sala-rotonda.ts`, wire `[slug]` page, hub, index. *Done when:* `/art/immersive6d/temples/sala-rotonda` live in-house, SSR metadata present, sitemap includes all 3 levels.
4. **Fallbacks & a11y** — no-WebGL static fallback, reduced-motion path, mobile tuning. *Done when:* Lighthouse a11y ≥95, manual test on low-end device ≥30fps, fallback renders with JS-disabled WebGL mock.
5. **Cutover** — retire iframe. `app/departments/art/sala-rotonda/page.tsx` → 308 redirect to `/art/immersive6d/temples/sala-rotonda`; remove iframe src/domain from CSP allowlist. *Done when:* old URL 308s, no console CSP errors, analytics confirms redirect traffic flows.
6. **Second temple (config-only)** — add `temples/<slug2>.ts` + assets, no new components. *Done when:* new temple live with zero geometry/component code changes — proves reusability.

**Graduate beyond in-repo registry** when: >~15 temples, non-engineer content editors needed, or Chapter/Artwork fields require versioned editorial workflow — then introduce headless CMS feeding the same `TempleConfig` shape, registry becomes a build-time cache, not hand-authored.

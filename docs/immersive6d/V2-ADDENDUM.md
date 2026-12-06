# Sala Rotonda — V2 Addendum: resolution & surface fit (2026-12-05)

Owner feedback on the PR #548 preview (phone screenshots): "Resolution looks very bad. Images still not overlay on surface area perfectly." Panel: DeepSeek (flash, verification) · Claude claude-sonnet-5 (builder review, two calls) · Gemini gemini-3.1-pro-preview (focal register) · Muse (registrar, diagnosis + build).

## Root causes (proven, not inferred)
1. **UV bug (the overlay defect).** THREE.ShapeGeometry writes UVs equal to the shape's raw XY coordinates. Measured headlessly on the v1 medallion: UV range u [-0.575, 0.575], v [-0.910, 0.910] instead of [0,1] — the texture was sampled from the wrong region: small, offset, misregistered inside a dark slab. This — not the panel z-order — is what the screenshots show.
2. **Square-canvas crush (the resolution defect).** Portrait sources (~800–1120 × 1500) were re-encoded into a 768×768 square canvas with an octagon clip rotated −90° against the geometry, plus a darkening gradient. Detail and registration were destroyed before texturing.
3. **NPOT trap (Claude (d)1).** The sources are non-power-of-two; on a WebGL1 context three r128 silently disables mipmaps/anisotropy for NPOT textures.
4. Note: the preview the owner reviewed still embeds the OLD external exhibit — v1's geometry fix was never live there. V2 is the first version of the exhibit source that fixes all of the above; it goes live at the in-house cutover (plan Phase 5), or immediately if re-published at the exhibit's own host.

## V2 build (`octagon-building-v2.html`)
- **Portrait altarpiece medallion:** stretched-octagon frame rx 0.575 × ry 0.91 (aspect 0.632 ≈ the paintings' own), built from one shared shape function for frame and glow ring (same phase — Claude (d)4 applied by construction).
- **True UVs:** per-vertex remap u = x/(2rx)+½, v = y/(2ry)+½ on the geometry's local coordinates (DeepSeek check A condition). Headless proof: position extent exactly ±0.575 / ±0.910, UV range exactly [0,1] × [0,1].
- **Texture pipeline:** per-artwork canvas 1280×2048 (power-of-two → mipmaps + anisotropy 16 everywhere), cover-drawn with **focal anchoring** from Gemini's register (faces/embrace stay in the protected zone; crops of 1–16% are spent on the opposite side — per-art table computed and checked). ClampToEdge wrapping set explicitly (Claude (d)2). No clip, no rotation, no gradient darkening.
- **Layout:** panels shrink to effective radius 0.535, rows 0.85 / 2.05 / 5.60 / 6.80 around the taller frame. Polygon (SAT) test: zero overlaps, min frame↔panel gap **0.585** (DeepSeek check D independently derived the same 0.585). Z-order from v1 unchanged: 0 < 0.120 < 0.145 < 0.165–0.235.
- **Claude (d)3 NOT applied, with reason:** he proposed rotating the portrait mesh −90° to compensate for the old canvas clip. In v2 there is no clip to compensate — the image is drawn upright and the geometry does the clipping, so a −90° rotation would turn upright portraits sideways. The misregistration he aimed at is removed by deleting the clip, not by rotating the mesh.
- **Resolution honesty (DeepSeek check E):** at full chapter view on a DPR-2 phone the medallion wants ~1000 device px wide; sources are 800–1120 px wide, so the best cases are ~1:1 and the narrowest source upscales ~20%. The POT resample restores correct mip filtering (the visible blur was mostly the UV/clip damage, now removed), but true detail is source-limited until higher-resolution captures of the artworks replace the current files.

## Panel verdicts
- DeepSeek: A PASS · B PASS for the measured dimensions (its 850-wide worst case does not occur; actual widths 801–1119, handled per-artwork by focal cover) · C PASS · D PASS (0.585) · E PASS/marginal.
- Claude: UV fix confirmed; NPOT + filter/wrap + phase-consistency items folded in as above; (d)3 declined with reason.
- Gemini: 8-row focal register (anchors are curatorial estimates, flagged as such in `panel/gemini-return.md`).

Verification levels: geometry — data (SAT + headless three.js run); code — syntax-checked; live/render — NOT checked (file not hosted yet).

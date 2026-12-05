# Claude v2 review — combined (call 1 + follow-up for section (d) items 2-4)
- Model: claude-sonnet-5 (Anthropic API, custom.legacy-anthropic helper)
- Date: 2026-12-05
- Note: call 1 was truncated mid-(d)1; the follow-up call (with the earlier text pasted back in, API is stateless) supplied (d)2-4 verbatim below the marker.

# Claude return — Octavian Rotunda medallion v2 review

- Model: claude-sonnet-5 (Anthropic API, custom.legacy-anthropic helper)
- Date: 2026-12-05 (America/New_York)
- Status: completed — full reply saved verbatim below
- Prompt: claude-prompt.md (same folder)

---

# Builder/Architect Review — Medallion v2

## (a) UV remap — correct in principle, two traps

**Confirmed:** r128 `ShapeGeometry` writes UV = raw (x,y) per vertex (see `ShapeGeometry._addShape`), so the proposed `u=x/(2rx)+0.5, v=y/(2ry)+0.5` is the right fix. Apply it **by rewriting `geometry.attributes.uv.array` after construction**, not via `texture.repeat/offset`. Reason: repeat/offset is a uniform affine transform and would give the *same numeric result* here, but it breaks the moment you add a hole-based ring or reuse the material across medallion+panel geometries with different rx/ry — per-geometry UV is the only version that stays correct everywhere. Set `uv.needsUpdate = true` after edit, and do this **before** any `BufferGeometryUtils.mergeBufferGeometries` call.

**flipY trap:** `TextureLoader` defaults `texture.flipY = true` (standard upload flip), matching "+Y up, v=1 at top." If any old code copied `texture.flipY = false` from the deleted canvas pipeline (canvases often disable flip to avoid double-flipping during 2D-context drawing), **remove that override** — leaving it will mirror every portrait vertically.

**Winding trap:** Shape points must be wound CCW as seen from +Z, or ShapeGeometry's triangulation yields a normal facing −Z (dark/backface-culled front). Verify octagon point order is CCW.

**Orientation trap:** the old canvas clip was rotated −90° versus the geometry octagon to compensate for a mismatch. With the canvas step deleted, that compensation disappears — the raw JPEG's "up" must now align with the shape's own angular phase (see (d)3).

## (b) Geometry construction

Flat shape + flat ring, both `ShapeGeometry` (no extrude needed, keeps everything coplanar for the existing z-offset stack):

```js
function octPoints(rx, ry, phase=Math.PI/2) {
  const pts = [];
  for (let i=0;i<8;i++){
    const a = phase + i*(Math.PI/4);
    pts.push(new THREE.Vector2(rx*Math.cos(a), ry*Math.sin(a)));
  }
  return pts;
}
// frame
const outer = octPoints(rx, ry);
const frameShape = new THREE.Shape(outer);
const frameGeo = new THREE.ShapeGeometry(frameShape);
remapUV(frameGeo, rx, ry);

// ring (hole-based, stays flat, single draw call)
const ringShape = new THREE.Shape(outer);
const inner = octPoints(rx-w, ry-w*(ry/rx)).reverse(); // hole must be opposite winding
ringShape.holes.push(new THREE.Path(inner));
const ringGeo = new THREE.ShapeGeometry(ringShape);
```
Use **the same `octPoints` function and phase** for shape, hole, and ring — this is required for (d)4.

## (c) Sharpness — ranked

1. **Source texture resolution** (ceiling on all detail) — keep native 850×1500, do not resize down to 768.
2. **Mipmaps + POT correctness** — `generateMipmaps=true`, `minFilter=THREE.LinearMipmapLinearFilter`. Critical because r128 on a WebGL1 context **silently disables mipmaps and forces ClampToEdge/Linear** for NPOT textures — and 850×1500 is NPOT. This alone will undo everything else.
3. **Anisotropy** — `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` (cap 16), only effective once mipmaps are actually enabled.
4. **pixelRatio cap** — `renderer.setPixelRatio(Math.min(devicePixelRatio,2))`, secondary, phone-retina crispness.
5. **sRGB encoding** — `texture.encoding/renderer.outputEncoding = THREE.sRGBEncoding`, affects contrast/gamma correctness, not actual resolution.

**Two that matter most here:** source resolution, and mipmap/POT correctness (because item 2's NPOT trap is specific and currently unaddressed — see (d)1).

## (d) What will still look wrong

1. **NPOT mipmap kill (biggest risk).** Raw 850×1500 JPEGs loaded via `TextureLoader` into a WebGL1 context get mipmaps/aniso disabled by three.js automatically → blurry/ali

---
## Follow-up call: (d) items 2-4 (verbatim)

(d)2. Texture min-filter/wrap mismatch: default `THREE.Texture` minFilter is `LinearMipmapLinearFilter`, which on a non-mipmapped NPOT texture under WebGL1 silently renders black/undefined in some drivers rather than just blurring. Fix: explicitly set `texture.minFilter = THREE.LinearFilter` (and `magFilter = THREE.LinearFilter`) whenever mipmaps are unavailable, and set `wrapS = wrapT = THREE.ClampToEdgeWrapping` (NPOT textures cannot use `RepeatWrapping`, which three.js silently downgrades but only after warning — don't rely on that fallback; set it yourself to avoid console spam and guarantee edge sampling is correct for the portrait crop).

3. Orientation phase: the old setup cropped portraits via a canvas clip rotated -90° relative to the octagon geometry's angular phase, so the canvas's "up" ≠ geometry's vertex-0 angle. Deleting the canvas removes that compensating rotation, so raw JPEGs will appear rotated 90° against the frame corners. Fix: apply the same -90° offset directly to the UV remap or mesh rotation — either rotate `octPoints`' phase argument by -Math.PI/2 when generating the *portrait* mesh specifically (not the frame/ring), or bake a static `rotation.z = -Math.PI/2` on the portrait mesh only, so corners re-align without touching frame/ring phase.

4. Ring/frame phase desync: because glow ring and frame are built from the same `octPoints(rx, ry, phase)` call, any future edit that changes one call site's `phase` argument (e.g., tweaking ring rotation for a glow animation) breaks corner registration silently, since nothing enforces equality. Fix: do not pass `phase` as a literal at each call site — define a single module-level `const OCT_PHASE = ...` and reference it in both frame and ring constructors, and add a runtime assertion (dev-only) comparing the two generated point arrays' angular offsets to fail loudly if they ever diverge.

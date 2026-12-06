# Claude return — Sala Rotonda v4 fix + enhance spec

- Model: claude-sonnet-5 (Anthropic API, custom.legacy-anthropic helper)
- Date: 2026-12-05
- Note: main call truncated at the end of section 3; a follow-up call (earlier text pasted back in) supplied the section-3 completion + sections 4-5, appended after the marker. Registrar filtering: section 5's "stateless API" item does not apply to this single-file client app and was not used; the hi-res LOD geometry swap was not applicable (textures are already the hi-res source) — its hold-still sibling was applied.

---

# Sala Rotonda v4 — UV fix + free-orbit spec

## 1. Per-cell UV rewrite (focal-windowed v)

```js
const su = 1 / (2 * Math.SQRT2);      // 0.353553 — unchanged, full width
const sv = su / 1.6;                  // 0.220971 — half-height of the band

// texture is flipY=true (default) → image-top (fy=0) maps to texture v=1
const vCenterRaw = 1 - fy;
const vCenter = THREE.MathUtils.clamp(vCenterRaw, sv, 1 - sv); // 0.220971 / 0.779029

const halfTexelU = 0.5 / 1280;        // 0.000390625 (canvas width)
const halfTexelV = 0.5 / 2048;        // 0.000244141 (canvas height)

for (const v of faceVerts) {
  let u = 0.5 + v.du * su;
  let vv = vCenter + v.dv * sv;
  u  = THREE.MathUtils.clamp(u,  halfTexelU, 1 - halfTexelU);
  vv = THREE.MathUtils.clamp(vv, halfTexelV, 1 - halfTexelV);
  uvAttr.setXY(i, u, vv);
}
```
`vCenter` clamp bounds are exactly `sv` and `1-sv` (0.221/0.779 per spec), so the window never runs off-canvas; `du/dv` keep their existing per-vertex face-local values from the rhombus builder.

## 2. v half-texel inset — yes, apply it, minimal side-effect

Only engages when `vCenter` is pinned at a clamp extreme (focal very near top/bottom of the portrait), where the band would otherwise touch row 0/2047 exactly. It nudges that edge in by one half-texel (~0.00024, <0.03% of band height) — invisible, but prevents the clamp-to-edge mip chain from bleeding the border texel into the acute tips (reinforces E2/E3 mitigation). No change to the 0.441942 window size; it only ever clips the one boundary that was already at the texture edge.

## 3. Free orbit/rotate/zoom/pan

```js
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 1.0;
controls.zoomSpeed   = 1.0;
controls.panSpeed    = 1.0;
controls.screenSpacePanning = true;
controls.minDistance = 2.2; controls.maxDistance = 40;
```

Bookkeeping:
```js
let lastInteractionTime = -Infinity;
let isUserDriving = false;
let chapterEasing = false;
const HOLD_MS = 3000; // chapter/idle stay suppressed this long after last input

function markUserInput() {
  lastInteractionTime = performance.now();
  chapterEasing = false;   // instant release — no fighting mid-tween
}
controls.addEventListener('start',  () => { isUserDriving = true;  markUserInput(); });
controls.addEventListener('change', markUserInput);
controls.addEventListener('end',    () => { isUserDriving = false; lastInteractionTime = performance.now(); });
renderer.domElement.addEventListener('wheel',      markUserInput, {passive:true});
renderer.domElement.addEventListener('pointerdown',markUserInput, {passive:true});
```

Render loop:
```js
const userActive = isUserDriving || (performance.now() - lastInteractionTime) < HOLD_MS;
if (!userActive) {
  if (chapterEasing) easeCameraToChapter(dt);
  else applyIdleDrift(dt);
}
controls.update();
```

`setChapter` frames once, then hands off:
```js
function setChapter(ch) {
  chapterEasing  = true;
  chapterStart   = performance.now();
  chapterFrom    = { pos: camera.position.clone(), target: controls.target.clone() };
  chapterTo      = {
    pos: ch.cameraPos,
    target: mode === 'iznik' ? cellRingCentre(ch.cluster) : ch.lookAt
  };
}
function easeCameraToChapter(dt) {
  const t = Math.min(1, (performance.now() - chapterStart) / 1200);
  camera.position.lerpVectors(chapterFrom.pos, chapterTo.pos, easeOutCubic(t));
  controls.target.lerpVectors(chapterFrom.target, chapterTo.target, easeOutCubic(t));
  if (t >= 1) chapterEasing = false; // auto-release — camera is now plain OrbitControls
}

function cellRingCentre(cluster) {
  const c = new THREE.Vector3();
  cluster.cells.forEach(cell => c.add(cell.position));
  return c.multiplyScalar(1 / cluster.cells.length);
}
```
A chapter tap mid-user-interaction simply never calls `easeCameraToChapter` (since `userActive` guards it) — t

---
## Follow-up call (verbatim)

**(1)** …the transition queue stays empty and the next legitimate tap picks up state cleanly.

**4. Cheap ports**
- Selected-node hi-res LOD: in the per-frame mesh loop, right after `pos.lerp(target, t)`, branch `if (node===selected) useMesh(hiResGeo)` else lowResGeo — swap geometry ref only, no new allocation.
- Hold-still: gate the idle-spin increment (`mesh.rotation.y += idleSpinSpeed*dt`) with `if (node!==selected || !isHolding)` — same line that already runs per node per frame.
- Living light (Iznik): inside the existing `cells.forEach(c => c.rotation.z += spinSpeed*dt)` loop, add `light.intensity = base + amp*Math.sin(t*freq + c.phase)` keyed to the same elapsed-time var already sampled for spin — zero extra state.

**5. Still-wrong in v4 + fixes**
- Stateless API can't hold mid-ease camera state server-side across calls; API should return only target/duration, easing stays client-local, never round-tripped.
- Rapid re-taps during an active ease can desync queue (two `easeCameraToChapter` calls racing); add `transitioning` bool, ignore new taps until `onComplete` fires or force-cancel+restart cleanly.
- Hard LOD swap (low-poly→hi-res) will pop visibly on selection; fix with 2–3 frame opacity crossfade between duplicate meshes instead of instant geometry swap.

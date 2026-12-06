**1. Replacement lines**

```js
// axisX = axisY × normal  (right-handed, det=+1 — do not derive from edge direction)
var normal = new THREE.Vector3(center2.x, 0, center2.y).normalize();
var axisY  = new THREE.Vector3(0, 1, 0);
var axisX  = new THREE.Vector3(normal.z, 0, -normal.x).normalize();
var basis  = new THREE.Matrix4().makeBasis(axisX, axisY, normal);
```
(`edge2`/`b2.sub(a2)` computation can be deleted — no longer referenced.)

**2. Visible consumer changes**

- **Iznik cells**: their in-plane rhombus axes come straight from `axisX/axisY`. On whichever of the 8 sides previously had `edge2` antiparallel to the new `axisX`, the cell lattice was mirrored — those sides will now flip in-plane 180°, meaning the rhombus diagonal that "fronts" the wall (the one aligned with the outward normal's tangent) swaps on that subset of sides. Net effect: the alternating left/right-handed cell chirality across the 8 walls collapses into one consistent chirality. This *will* look different (correctly), not just "fixed."
- **Panel edge lines**: geometry itself is symmetric (rectangle outline), so line *positions* don't move — but any U-texture/UV winding tied to `axisX` reverses sign on the same subset of sides, so decal/art mirroring that previously alternated per-wall becomes uniform.
- **Art medallions / glow rings**: glow rings are rotationally symmetric → no visible change. Medallions with any asymmetric texture/decal lose their per-wall alternating mirror, now all consistent.
- **Camera targets**: untouched (normal/center only, unaffected).

**3. Enhancement (pick one)**

```js
// Handedness contract: basis MUST be right-handed (det=+1) or quaternions
// will mount art/panels mirrored (0–180° off wall normal). Verify in dev:
console.assert(
  Math.abs(basis.determinant() - 1) < 1e-6,
  'sideFrame: basis determinant != +1 — mirrored orientation, check axisX derivation'
);
```

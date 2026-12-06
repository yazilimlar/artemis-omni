**A.** Yes. `makeBasis` with det=-1 yields an improper rotation; `setFromRotationMatrix` therefore produces a quaternion whose effective mapping of local +Z/+X deviates by the observed side-dependent angles (0°–180°), squashing the rectangular art and panels into slivers.

**B.** Correct and sign-correct. For a right-handed frame on ShapeGeometry (local +Z outward), `axisX = axisY × normal` is exactly the required tangent; the given formula `(normal.z, 0, -normal.x)` matches.

**C.** No mirroring. With the corrected basis, local +X points consistently rightward in world space relative to the outward normal, so the texture appears in its source orientation to an external viewer. For normal (0,0,1) the frame is simply `X=(1,0,0), Y=(0,1,0), Z=(0,0,1)`.

**D.** Panels & glow become correct; roof medallions untouched; Iznik cells (near-symmetric) show no visible change.

**E.** Nothing else; the correct shell and the side-varying severity are fully accounted for by the handedness error.

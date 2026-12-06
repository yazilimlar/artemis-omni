# V5 — the orientation fix (the actual overlaying defect)

## Root cause (found 2026-12-05, owner screenshots of v4.1)
`sideFrame()` built its basis as `makeBasis(axisX = footprint edge direction, axisY = up, normal)`.
That basis has determinant **−1** (a reflection) on all 8 sides. `setFromRotationMatrix`
cannot represent a reflection, so every wall-mounted object — art medallions, memory
panels, glow rings, İznik cells — was mounted at a wrong orientation that varies by
side: measured +Z error vs the wall normal = 45°, 0°, 45°, 90°, 135°, 180°, 135°, 90°.
Paintings rendered as narrow slivers/slices; panels as thin capsules; the shell (built
from the footprint directly, not via sideFrame) was always correct. This defect predates
v1 — it was underneath every earlier "overlaying" symptom; v1–v4 fixed sizes, z-order,
UVs and texture resolution, none of which could cure a wrong mount orientation.

## Fix
`axisX = axisY × normal = (normal.z, 0, −normal.x)` — right-handed basis, determinant +1.
Verified in three.js with the exhibit's own frame code: +Z error 0.0° and +X dot 1.000
on all 8 sides. A `console.assert` on the determinant now guards the contract in the code.

## Panel verification (API, 2026-12-05)
- DeepSeek (flash): confirms A–D — det −1 is the root cause, fix sign-correct, no mirroring, no numeric objection.
- GPT (gpt-4.1; gpt-5/5.2 returned HTTP 400 that day): confirms A–E — sole root cause, no mirroring, no unexplained symptoms.
- Grok (grok-4.3): confirms A–E.
- Claude (sonnet-5): supplied the exact replacement lines + the determinant assert; noted İznik cells lose their per-side alternating chirality (now uniform — correct), panels/glow simply become correct, camera targets untouched (normal/center only).

## Visual proof
Local render of the fixed build (render-v5/v5-fixed-chapter.png): memory panels render as
regular octagons and the medallion as a full portrait frame, where the same framing on
v4.1 showed capsules and slivers. Hosted click-path re-walked after push (Build v5 marker).

# Sala Rotonda — V3 Addendum: İznik Cell toggle mode (2026-12-05)

Owner direction: "Use/utilize the attached solution as a toggle mode alternative to present the art in a different geometric pattern." Attached solution: `iznik-cell-reference.html` — "Iznik Cell v2", an interlocking rhombic-dodecahedron block system (Three.js 0.160): the rhombic dodecahedron (FCC Voronoi cell) and its elongated variant ERD(h), per-face Hankin İznik motifs mapped in face-local coordinates, FCC lattice walls with courses and openings.

## What was taken from the solution (and what was not)
- **Taken:** the cell itself (rhombic dodecahedron, vertices (±1,±1,±1) + (±2,0,0)/(0,±2,0)/(0,0,±2), 12 rhombus faces) and its core presentation technique — **face-local texture mapping**: each rhombus face carries the image in its own frame (u along the long diagonal 2√2, v along the short diagonal 2), so the pattern registers exactly on every face with no shared-atlas distortion.
- **Not taken:** the FCC wall builder, course system, openings/static check, and the Hankin motif generator — those belong to the block-wall app; the exhibit needs the cell as an art carrier, not a wall. ERD(h) elongation is the natural next step (noted, not built).

## V3 build (`octagon-building-v3.html`, = v2 + this mode)
- Control deck gains a **Pattern** row: `Octagon | İznik Cell` toggle (Octagon default). Switching hides the shell/panels/edges/medallions/glow and shows the cell ring; layer toggles restore their own state when switching back.
- One rhombic-dodecahedron cell per artwork, ring of 8 at radius 6.0, centre height 3.6, scale 0.95 (adjacent-centre chord 4.59 vs combined extent 3.8 — clear). Each cell carries its artwork on all 12 rhombus faces via the face-local UVs, reusing v2's focal-anchored 1280×2048 POT textures; gold edge lines per cell. Cells counter-rotate slowly; the active chapter's cell spins faster and swells to 1.08. Chapter camera views are unchanged (cells sit on the same 8 wall normals).

## Verification (registrar, headless three.js run on the shipped function)
- 72 vertices = 12 faces × 2 triangles ✓; per-face UV range exactly [0,1] × [0,1] ✓.
- First build had mixed face winding (signed volume 0.000 — half the faces inward, would have lit wrong); fixed by enforcing outward winding per face. Re-test: **signed volume +16.000**, the exact rhombic-dodecahedron volume for this vertex set ✓; all normals unit ✓.
- JS syntax-checked. Render/live level NOT checked (file not hosted yet — same status as v2; goes live at the Phase 5 cutover or on re-publish at the exhibit host).

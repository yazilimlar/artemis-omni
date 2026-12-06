# V8 — Dodeca + Gravity Dome pattern modes

Owner direction (2026-12-05): add a dodecahedron and geodesic domes as alternative
shapes next to Octagon and Iznik Cell, inspired by the attached math scripts —
specifically modes 11 (Mega Dodecahedron, 12 month faces x 31) and 12 (Gravity Dome,
interlocking truncated octahedra) of the supplied Dodeca Day Shafts app (filed
verbatim as dodeca-day-shafts-reference.html).

## What was taken from the script
Its face machinery, adapted: convex solids -> ordered faces with a label frame
(facesFrom), the dodecahedron vertex/normal construction turned so one face fronts
the viewer, and the truncated-octahedron (Kelvin cell) construction — 6 squares +
8 hexagons. NOT taken: the calendar/day-shaft system and the gravity pile solver.

## The two modes
- Dodeca (Mega Dodecahedron): one dodecahedron per artwork on the same ring as the
  Iznik cells. The outward pentagon carries the painting as a flat UV island
  (planar focal window mapped by the face inradius, v scaled by 1280/2048 so texel
  density is isotropic — the same anti-stretch rule as the v4 Iznik fix); the other
  11 pentagons are solid teal with gold edges.
- Dome (Gravity Dome): one truncated octahedron per artwork; the outward square
  face carries the painting (it sits diamond-wise in the cell, as Kelvin squares
  do), hexagons solid around it. A small gravity stack of the same cells (4 + 1)
  stands at the room centre in this mode only.

## Verification (headless, local)
Dodeca cell: solid 99 verts (11 pentagon fans), hero 9 verts, hero UV within [0,1],
hero normal dot wall normal = 1.000. Dome cell: solid 126 verts, hero 6 verts
(square fan), dot = 1.000; dome group = 8 cells + cluster. Screenshots:
render-v5/v8-dodeca.png, render-v5/v8-dome.png (paintings are placeholders under
file://; hosted serves the real textures). Chapter/carousel framing is unchanged —
all cell patterns share the ring positions the chapter camera already targets.

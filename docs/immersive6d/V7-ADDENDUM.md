# V7 — Revit-style right-button pan + prism transparency slider

Owner direction (2026-12-05): (1) right-click pan & move, Revit controls style;
(2) a toggle for the octagon prism's transparency, 0-100%, default 13%.

## 1. Pan
Found why pan never worked: the controls block set `controls.enablePan = true` and a
stray later line set it back to `false` (leftover). Removed the stray line and set the
Revit mouse map explicitly: LEFT = orbit, MIDDLE = dolly, RIGHT = PAN, with
screenSpacePanning on (pan moves in the view plane, as in Revit). OrbitControls
already suppresses the browser context menu on the canvas. CDP test: right-drag moved
the controls target (1.14, 3.75, 1.14) -> (0.68, 3.40, 1.98); enablePan reads true.

## 2. Prism transparency
New PRISM row in the deck: range slider 0-100% (transparency, Revit's convention:
0 = solid, 100 = invisible) with a live % readout, default 13% -> shell opacity 0.87.
Applies to the museum-body shell material only; the edge lines stay drawn so the
prism's outline remains readable at any setting, and the shell stops casting a
shadow at >=50% so a ghost prism doesn't throw a solid shadow. depthWrite follows
the solid/transparent state to avoid sorting artifacts. CDP test: boot opacity 0.87;
slider 85 -> opacity 0.15, readout "85%". Screenshot: render-v5/v7-ghost.png.

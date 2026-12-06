# V6 — Carousel drive mode

Owner direction (2026-12-05): "Add a carousel mode where user scrolls thru with mouse
scroll or by swiping on mobile phone depending on device."

## What shipped
- New DRIVE row in the control deck: **Carousel** (default) | **Free orbit**.
- Carousel mode: mouse wheel steps one artwork at a time (620 ms gesture lock, deltaY
  threshold, ignored over the deck/card/header); touch swipe steps (existing >=42 px
  dominant-axis handler, now gated to this mode). The camera glides to frame each
  artwork via the existing chapter easing — in Octagon pattern face to face, in Iznik
  pattern cell to cell (setChapter already drives the Iznik focus). OrbitControls zoom
  is disabled in this mode so wheel/pinch can't fight the stepping.
- Free orbit mode: wheel/pinch return to OrbitControls zoom; swipe orbits; no stepping.
  This preserves the v4.1/v5 free-orbit behaviour exactly, one tap away.
- Chapter dots: 8 dots in the chapter card, filled dot = current artwork, tap jumps
  straight to that artwork (works in both drive modes). Arrow keys unchanged.
- Device-aware hint in the deck: carousel shows "swipe · browse" on coarse pointers,
  "scroll · browse" otherwise; free shows pinch/scroll zoom wording accordingly.
- Drag-orbit works in both modes; grabbing the scene still cancels the glide instantly
  (v4.1 latch behaviour preserved).

## Verification
Local CDP test on the built file: initial 01/08 + browse hint; wheel -> 02/08; Free
click -> hint switches, wheel no longer steps; dot 5 -> 05/08; Carousel click -> browse
hint restored. Screenshot render-v5/v6-carousel.png shows the Drive row + dots.
Hosted click-path re-walked after push (Build v6 marker).

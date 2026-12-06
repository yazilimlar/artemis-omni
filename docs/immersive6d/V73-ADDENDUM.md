# V7.3 — chapter dots actually clickable (the real cause)

The hosted v6 and v7.1 walks both failed the direct dot click while keyboard
activation worked. Root cause found in the CSS, not the dot size: `.chapter-card`
carries `pointer-events: none` (the card is click-through by design so it never
blocks orbiting), and its children inherit that — the dot buttons could never
receive a mouse click at all. V7.1's larger 24 px targets were therefore not the
fix, though they stay (better tap targets). V7.3 adds `pointer-events: auto` to
the dots row only; the rest of the card stays click-through.
Proof (local CDP): elementFromPoint at dot 3's centre now returns the BUTTON
(before: the canvas), and a real mouse click moves the indicator to 03 / 08.

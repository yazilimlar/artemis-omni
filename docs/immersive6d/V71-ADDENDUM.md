# V7.1 — dot tap targets + gentler wheel stepping

From the hosted v6 verification walk: (1) the chapter dots worked but a direct mouse
click on the 10 px dot was reported as covered/unreliable — the tap target was simply
too small, which matters most on the owner's phone. Dots are now 24 px tap targets
with the same 10 px visual dot (drawn via ::after). (2) A long scroll gesture stepped
several chapters (01 -> 05) inside the old 620 ms lock; the gesture lock is now
1000 ms so one flick = one step for typical wheels/trackpads.

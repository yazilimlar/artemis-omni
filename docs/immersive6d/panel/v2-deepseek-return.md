# DeepSeek return — v2 medallion spec verification (Sala Rotonda)

- **Model:** deepseek-flash
- **Date:** 2026-12-05 (America/New_York)
- **Packet:** deepseek-packet.md (same folder)
- **Finish reason:** stop

---

A: PASS — r128 ShapeGeometry UVs are raw local XY; remap is correct if applied to centered local shape coords (not after y+3.825 translation).

B: PASS for 950×1500: target aspect 0.631868; source 0.633333; cover crop ≈0.23% horizontal / negligible stretch. FAIL if source is actually 850×1500: source aspect 0.566667; cover crop ≈10.3% vertical, not ~0.

C: PASS — side margin 0.3472; bottom/top 0.356; vertical panel gap 0.212; frame→row2 0.371; frame→row3 0.371.

D: PASS — 0.371 is correct vertical bounding-box clearance and sufficient. Actual octagon edge minimum distance is larger, ≈0.585; glow clearance ≈0.301. No overlap.

E: PASS/marginal — 500 CSS px × DPR2 = 1000 device px; 950 px source is ~0.95:1, about 5% upscale. Strict 1:1 requires ≥1000 px source width.

Final verdict: PASS with marginal resolution and source-dimension caveat; FAIL if the source is truly 850×1500 (check B).

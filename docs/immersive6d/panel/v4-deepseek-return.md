# DeepSeek return — Sala Rotonda v4 overlay check (Iznik Cell mode)

- Model: deepseek-flash (DeepSeek API, custom.deepseek connector)
- Date: 2026-12-05
- Packet: deepseek-packet.md (same folder)

---

VERDICT: PASS on A–C and the band choice; residual seam/mip/edge-bleed risks remain (E).

**A. Distortion factor — PASS.**  
Face aspect = long/short = \(2\sqrt2/2=\sqrt2=1.4142\).  
Texture aspect = \(1280/2048=0.625\).  
Horizontal stretch = face aspect / texture aspect = \(1.4142/0.625=2.2627\).  
So **2.263 is correct**. Exact: \(\sqrt2 / 0.625 = 2.2627417\).

**B. Fix math — PASS (rounded).**  
Full width: \(su=1/(2\sqrt2)=0.353553\).  
Equal texel density requires \(su/sv=H/W=2048/1280=1.6\), so  
\(sv=su/1.6=0.220971\).  
v-window over short diagonal length 2: \(2sv=0.441942\).  
So **su=0.3536, sv=0.221, window=0.442** are correct to 3 dp. Exact:  
\(su=0.3535533906,\; sv=0.2209708691,\; \Delta v=0.4419417382\).

**C. Focal clamp — PASS.**  
Need \(f-v_{\text{half}}\ge0\) and \(f+v_{\text{half}}\le1\), where \(v_{\text{half}}=sv=0.220971\).  
So \(f\in[0.220971,\;0.779029]\), rounded **[0.221, 0.779]**. Correct.

**D. Band vs incircle inscription — PASS for the band, with one caveat.**  
For an undistorted, full-width overlay on a wide rhombus face, the band approach is the better call: it preserves full horizontal resolution and equal texel density while accepting a vertical crop around the focal zone. The incircle/inscribed-region approach preserves more of the full artwork in both axes but wastes the rhombus corners and, for a portrait texture on a \(\sqrt2:1\) face, gives lower effective texel use. If the requirement were “show the entire portrait on every face,” neither is ideal—you would need contain/letterbox or a deliberate crop policy. But for Iznik-cell-style face-local pattern/art overlays, the band is the right trade.

**E. Remaining risks — yes.**  
- **Seams:** per-face local axes and focal-dependent v windows mean adjacent face UVs generally will not match across shared edges; expect visible discontinuities unless the design hides them or uses edge-matched/tileable content.  
- **Corner bleed:** at the long-diagonal vertices, \(u\) reaches exactly 0 or 1, so bilinear/anisotropic filtering and mips can sample clamp-edge pixels; use clamp-to-edge plus half-texel inset/padding if visible.  
- **Band-edge mips:** the v window is not a true texture boundary, so minification can blend texels just outside the intended focal band. For strict isolation, pre-crop the band to its own texture or use padded borders / LOD control.  
- **Acute-vertex aliasing:** rhombus vertices can show pinching/blur under mip selection; expect the worst artifacts at the long-diagonal tips.

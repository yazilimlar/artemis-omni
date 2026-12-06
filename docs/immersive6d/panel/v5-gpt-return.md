**A. Is the diagnosis correct — is a determinant -1 (reflection) basis fed to setFromRotationMatrix the root cause of the slivered art, and does it explain why the error varies by side (0 to 180 deg)?**

**Verdict:** YES.  
- A basis with determinant -1 is a reflection, not a pure rotation. Feeding a reflection matrix to `Quaternion.setFromRotationMatrix()` results in orientation errors and can cause the geometry to be mirrored/wedged into degenerate projections: "slivered" or collapsed panels/artworks are a classic result.
- The side-to-side variation (0 to 180° error) comes from how the (reflected) basis interacts with different wall normals and edge directions. This would skew, flip, or collapse the mounted geometry depending on the side's alignment.

---

**B. Is axisX = axisY x normal the correct right-handed tangent for a ShapeGeometry (local XY plane, facing +Z) mounted on the wall? Any sign error?**

**Verdict:** YES, it is correct.  
- In Three.js, `ShapeGeometry` lies in the local XY plane, facing in +Z.
- axisY = (0,1,0), normal = out-of-wall (XZ in world, Z up).
- Right-handed tangent for +X to +Y to +Z: axisX = axisY × normal.
- Calculation: (0,1,0) × (nx, 0, nz) = (nz, 0, -nx). No sign error; this matches the PROPOSED fix.

---

**C. Mirroring: with the corrected axisX, will the artwork texture appear mirrored to a viewer standing outside the wall, compared with the source image? Reason it through for a face whose normal is (0,0,1).**

**Verdict:** NO mirroring; the texture will present as intended.  
- For normal = (0,0,1):
  - axisY = (0,1,0)
  - axisX = axisY × normal = (1,0,0)
- Basis: X right, Y up, Z out of wall. This **matches the geometry's local axes**; no flip.
- The artwork will appear in the same orientation as in the modeling software/image file as seen from outside the wall; no mirroring.

---

**D. Side effects to check in code after the fix: panels and glow use the same quat (they should simply become correct); the roof medallions use a different placement; the alternate Iznik-cell mode builds cells from the same sideFrame normals/quats (cells are rhombic dodecahedra, near-symmetric — any visible change?).**

**Verdict:**
- Panels and glow: Will **become correct** after the fix; expect no negative side effects.
- Roof medallions: Use a different placement; **check to be sure they do not rely on wall quats**. Shouldn't be affected if independent.
- Iznik-cell mode: Since the cells are nearly symmetric (rhombic dodecahedra), using the corrected right-handed basis will align them more correctly to the wall and **may improve subtle orientation**, but likely no visible artifact since their shapes are almost immune to mirroring. Still, **double check for unwanted flipping**.
  
---

**E. Anything else in this symptom set (slivered art, capsule panels, correct shell) that this diagnosis does NOT explain?**

**Verdict:** NO — this root cause (reflection basis) fully explains "slivered art" (degenerate texture axis due to improper orientation) and "capsule panels" (same). The **correct shell** makes sense because it's built directly from the footprint vertices, not via the (broken) orientation code. No additional unexplained issues arise for the described symptoms.

---

### **Summary**
- The existing code's determinant -1 basis is the **sole root cause** of the "slivered" appearance on panels and paintings.
- The **proposed right-handed basis** (axisX = axisY × normal) is correct and introduces no unwanted mirroring.
- Fix should be applied, with only positive or neutral impact on other placed objects.  
- No other aspects of the symptom set remain unexplained by this diagnosis.

# Sala Rotonda — orientation defect: panel check

Three.js r128 exhibit: an octagonal museum (8 wall faces). On each face sit: 8 small octagon memory panels, 1 large portrait art medallion (1.15 wide x 1.82 tall), 1 glow ring. All mounted objects get their orientation from one function:

sideFrame(side):
  footprint vertices at angle pi/8 + i*pi/4 on radius R (Vector2, y maps to world z)
  center2 = midpoint of footprint side; edge2 = (next vertex - vertex), normalized
  normal  = normalize(center2.x, 0, center2.y)          // outward
  axisX   = normalize(edge2.x, 0, edge2.y)               // edge direction
  axisY   = (0,1,0)
  basis   = Matrix4.makeBasis(axisX, axisY, normal)
  quat    = Quaternion.setFromRotationMatrix(basis)
  mesh.quaternion.copy(quat); mesh.position = center + normal*offset

Owner screenshots (phone, hosted build): paintings appear as narrow vertical slivers/slices on most faces (roughly 3-4x narrower than their designed width relative to height), some faces show almost no art; memory panels likewise appear as thin capsules on several faces. The building shell itself (built from the footprint directly, not via sideFrame) renders correctly. The defect has existed since the original exhibit; prior fixes addressed panel sizes, z-offsets, UV mapping and texture resolution without touching orientation.

Muse's numeric test (three.js, the exhibit's own frame code):
- CURRENT basis: determinant = -1.000 on all 8 sides. The quaternion derived from it maps local +Z (art facing) to these angles off the wall normal per side: 45, 0, 45, 90, 135, 180, 135, 90 degrees. Local +X dot intended axisX: -0.707, -1, -0.707, 0, +0.707, +1, +0.707, 0.
- PROPOSED fix: axisX = axisY x normal = (normal.z, 0, -normal.x). Then determinant = +1.000 on all sides; quaternion maps +Z exactly onto the normal (0.0 deg error) and +X exactly onto axisX (dot 1.000) on all 8 sides.

Questions:
A. Is the diagnosis correct — is a determinant -1 (reflection) basis fed to setFromRotationMatrix the root cause of the slivered art, and does it explain why the error varies by side (0 to 180 deg)?
B. Is axisX = axisY x normal the correct right-handed tangent for a ShapeGeometry (local XY plane, facing +Z) mounted on the wall? Any sign error?
C. Mirroring: with the corrected axisX, will the artwork texture appear mirrored to a viewer standing outside the wall, compared with the source image? Reason it through for a face whose normal is (0,0,1).
D. Side effects to check in code after the fix: panels and glow use the same quat (they should simply become correct); the roof medallions use a different placement; the alternate Iznik-cell mode builds cells from the same sideFrame normals/quats (cells are rhombic dodecahedra, near-symmetric — any visible change?).
E. Anything else in this symptom set (slivered art, capsule panels, correct shell) that this diagnosis does NOT explain?

Answer compactly, per question, with a verdict. If you disagree with the fix, give the correct one.

# V7.2 — default pivot = mass centre of the octagon prism

Owner direction (2026-12-05): default pivot point = mass centre of the octagon prism.

The prism is a uniform extrusion: footprint 7.65 tall, regular octagon centred on the
origin, so its mass centre is (0, 7.65/2, 0) = (0, 3.825, 0) — which is also the art
row's centre height. The code now computes it from the shell geometry itself
(bounding-box centre of the extruded solid) into `prismCenter`, and uses it for:
the initial OrbitControls target, the Axon and Front preset view targets, and the
no-controls fallback. (Previously all were a hand-set (0, 3.7, 0), 12.5 cm low.)
Chapter/Face focuses still pivot on their artwork — that is their framing, not the
default pivot. Verified headlessly: prismCenter reads (0, 3.825, 0) from the geometry,
and after an Axon glide the controls target converges onto it exactly.

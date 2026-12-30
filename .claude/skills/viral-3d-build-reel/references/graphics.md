# Graphics standard
Every shot must meet this. Flat single-colour materials are not acceptable on anything the camera sees up close.

## Materials
Use `pbr(kind, colour, { repeat, relief })`. Each kind bakes colour, surface relief, roughness and metalness maps.

| Kind | Use for |
|---|---|
| `enamel` | baths, sinks, appliances: glossy with chips and drip stains |
| `paint` | machines, vehicles: clear coat, dust, scratches down to metal |
| `steel` | pipes, frames, brass or copper (change the colour), with rust |
| `plastic` | drums, crates, grips: scuffed |
| `wood` | beams, planks, furniture (grain runs along V) |
| `knit`, `canvas`, `leather` | clothes, rope, tarps, boots |
| `skin` | faces and hands, light freckles |
| `siding`, `shingle`, `rock`, `bark`, `ground` | buildings and landscape |

- Set `repeat` so texture scale is believable: wood grain must not be bigger on a small part than on a large one.
- `relief` 1-2 is subtle, 3-5 normal, 6+ rough.
- Add a new kind as one more function in `RECIPES`.

## Modelling
- No raw box edges: use `box(w, h, d, radius)` from `set.js`. Curved things get smooth profiles (`LatheGeometry`, `TubeGeometry`).
- Every added part needs 6+ sub-parts that explain how it works or attaches: vents, grips, caps, straps, lashings, propeller.
- Add one small charming detail per scene (the demo has a rubber duck).

## Water and mist
- `boat` returned from `story.js` is `[x, z, rotationY, disturbance]`. It drives the ripples and cuts the water out of the hull. Set the `hull` size in `water.js` for a new object.
- `gloom` (0-1) blends golden hour into rain, and turns on rain rings.
- Mist hugs the surface. Strength is `mist` in `main.js`: .3-.5 is subtle, above 1 is real fog. Keep it subtle.
- If bright objects blow out in the reflection, lower the reflection clamp (`vec3(.95)`) in `water.js`.

## Light
Low warm key from the front side, cool sky fill, warm rim from behind. At a mood change, dim the key and let a small warm light (the lantern) take over.

## Checklist for stills
1. Can you name each material without being told?
2. Do objects touch the ground or water with a contact shadow or ripple?
3. Nothing pokes through anything else, especially roofs and hanging parts.
4. No pure white patches on water or white objects.
5. The hologram reads as green over light and dark backgrounds.
6. Background is softer than the hero, and captions stay readable.

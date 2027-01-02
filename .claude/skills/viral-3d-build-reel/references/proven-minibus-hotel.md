# Proven reel: minibus -> hotel on wheels, and our school bus -> five-star hotel
The user asked for this level of detail in every reel: zoom-ins, camera moves, bolts and other mechanisms shown working, textures, and a fact the viewer learns, while staying easy to follow.

## What the reference does
| Layer | Seen in the reference |
|---|---|
| Camera | One continuous shot that keeps swapping wide and macro. Top-down only to explain a turn; low tracking shot under the floor for axles and tanks |
| Cutaway | The near wall drops to floor height when the inside matters and comes back when the outside matters |
| Mechanisms | Bracket and bolts float in as an exploded view, a drill bit spins, sparks, flash when the bolt seats. A pin drops into a slotted plate, jaws close, a ring of light pulses. Air bags squash and fill |
| Info cards | About six. Small dark card at the top, a title and a moving diagram, one idea each, gone in 3-6 s |
| Faces | Eyes shut, then wide; hands over ears; furious diagonal brows; pointing. Crossed legs in a toilet queue, hungry bellies with a food bubble |
| Problem made visible | The long tail sweeps a red area and an oncoming truck has to stop |
| Trim | Gold pinstripes, diamonds, rivets, room numbers, patterned carpet, warm rooms against a cold night |
| Light | Day, dusk, night, dawn, day, sunset |
| End | A running joke pays off in the last line |

## How our version is built (`examples/school-bus-to-hotel/`)
- `bus.js`: all vehicle parts. Near walls are cut by a shader height (`CUT.wall`, `CUT.skirt`, `CUT.t2`), moved over time by `wallY`, `skY`, `t2Y` in `story.js`. Anyone standing inside steps back from the wall while it is up (`inn()`).
- `road.js`: three places in one world (New York, autumn hills, Miami) that slides past; the road bends with `U.bend`. A dark post sweeping past the lens (`wipes`) hides a change of place or a big camera move. Two camera keys 0.0001 s apart under a wipe make a clean cut.
- `cards.js`: the info cards, drawn in 2D over the picture. Keep words to 1-4 and let the drawing move.
- Turning in two parts: both halves are placed about the pin (`PIN`) on the curve, so the join never opens.
- Hero faces: `face(h, t, {wide, angry, sad, shut, smile, O, lx, ly})`, listed by time in `YE` and `EV`.
- `beat grid`: parts land on 90 BPM sixths, so any 90 BPM song fits.
- `mksfx.py` makes the snore, drill, phone buzz, weld crackle, jack ratchet and turbo sounds from noise.

## Lessons
- In a vertical frame a long vehicle only reads from a three-quarter view or from behind. Side-on, it fills a fifth of the picture.
- Show the joint outside the body first (wide gap), then slide it together; under the floor nobody can see it. An always-visible glowing pin helps.
- People step aside before a part lands where they stand.
- Put teaching props in the clear: the phone lies alone in the middle of the table.
- Keep flying leaves at least 4 m from the lens, and trees on the camera side farther away than the camera.
- Check the caption height against faces in the last shot.

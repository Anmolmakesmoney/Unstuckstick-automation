# Proven reel: house under water, and our camper -> sea house
Reference: a Russian Short, 2.3M views, 1:49. What we kept: the order of problems, the pace, a knock in the night that is only explained late, and a last-line joke. Everything else is ours: camper, town water tower, mayor, lever, ending.

## Beats of our version (107.6 s)
| Problem | Fix | Fact the viewer learns |
|---|---|---|
| A camper floats | 50 tons of concrete | Ballast |
| It crumples at 60 ft | A round water tower | Pressure pushes evenly on a ball |
| Something knocks | Left open (running mystery) | |
| Air runs out | Hose and floating pump | |
| Opening the hatch floods it | Steel bell with no floor | Trapped air holds water back (glass in a sink) |
| The current drags it | Legs twist into the sand | Screw anchors |
| Dark | The same current spins a turbine | |
| The knocker is the mayor | Invite them in | Payoff, then the red lever |

## How it is built (`examples/camper-to-sea-house/`)
- `story.js`: 48 short shots with hard cuts, each `shot(t0, name, keys)` with its own function in `A`. Every shot sets the whole scene from nothing, so any frame can be drawn alone.
- Poses are averaged over 5 moments within the shot; that removes snapping hands and heads.
- `sea.js`: water surface, seabed, fish, soft puffs. `things.js`: camper, tower house, bell, pump, turbine, props. `cards.js`: arrows, labels, sound words, depth and air gauges.
- `lands.cjs` lists when parts land, for the sound mix. `jumps.cjs` reports sudden moves, hands inside heads, long arms, a hero off screen and a fast camera. Run it before every final render.
- `music.py` builds a full track from a 15 s song at 90 BPM.

## Lessons
- Do not give a mystery away: show only a hand with a bath brush at the window, not the mayor's cap.
- A hose or cable tied to a moving house must be bent every frame, or it comes loose.
- Large see-through balls read as plastic; use soft puffs for foam and stirred sand.
- Indoors at night, add a soft light on faces or they turn black.
- Keep fish and arrows away from the lens and out from behind the captions.

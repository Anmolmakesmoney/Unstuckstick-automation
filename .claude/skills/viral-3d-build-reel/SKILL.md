---
name: viral-3d-build-reel
description: Make 60-140 s vertical English story reels in the viral Russian "3D build-up" animation style (small 3D hero, one everyday object upgraded step by step, parts appear as green holograms, continuous camera, 1-3 word captions), coded in three.js. Also covers two sibling styles, dark flat survival story and painted parable. Use when the user asks for a build-up reel, a "how to turn X into Y" video, a survival or history story animation, or a video like the Seryoga / Ekosmotrych / Karlsonzo reels.
---

# Viral 3D build reel

Style study of four Russian reels (5.3M, 2.9M, 2.85M and 2.85M views). Per-reel measurements are in `references/style-study.md`. Copy the **format**, never the assets: use our own hero, script, sets and jokes. Do not reuse their characters (Seryoga's yellow jacket and brown beanie, Karlsson), footage, voice, or a line-by-line translation of a script.

## First time on a new machine
Works in Claude Code, in the cloud or on a computer. A chat without code tools can only write the script.
1. Copy `template/` to a working folder and run `node setup.cjs`. It installs what is missing and lists anything the user must fix.
2. Run `node render.cjs still 0,9.9 540 540` and look at both pictures: a boy jumping into a bathtub on a lake, then the tub on blue floats.
3. Tell the user it works, show them a picture, and ask what their first video is about.

What the user provides: a topic, and a voiceover file (from ElevenLabs or their own voice). If an ElevenLabs connector is on, offer to make the voice and sounds, and say it uses their credits. Without a voice, the video can still be made silent.

Speed: without a graphics card, 1080p took about 3 s per frame, so 14 s of video took 20 minutes and 60 s would take about 80. Render in the background after you have checked stills of every beat and a low-res draft yourself. Do not stop to ask the user to approve the script, the pacing or the stills: they check the finished video.

| Story type | Style | How it is made |
|---|---|---|
| "Turn X into Y", inventions, engineering, history of a machine | **A. 3D build-up** (default) | `template/` in this skill |
| A true rescue, near-miss or family drama story (only when the user asks for it in this style) | **A2. 3D drama, shelved test**: same characters and look, story beats instead of upgrades | `template/` plus the files in `examples/ski-rescue/` copied over it |
| "What if you were stuck in...", survival, mystery, disaster history | **B. Dark flat story** | 2D canvas/SVG, see style study |
| Moral, psychology, parable | **C. Painted parable** | Generated images + animation, not three.js. Costs credits: ask first |

## The story engine (style A)
Every beat is the same loop: **new problem -> the hero adds one part -> it works -> that causes the next problem.**
1. **0-3 s hook.** Absurd action already happening on frame 0. Line shape: "If you put [object] in [place], you get [absurd benefit] for free."
2. **3-10 s first flaw.** Simple, physical, funny.
3. **8-14 upgrades, one every 6-10 s.** Start with junk, end with real engineering. Name real parts (vibration isolator, driveshaft, inverter): the specific nouns are what make it feel true.
4. **Change the world twice.** Day to night, rain, a crowd arriving. It resets attention.
5. **Reveal.** Wide shot of the finished absurd thing.
6. **Last 5 s punchline.** Reality hits back (in one reel, a giant repair bill). End on the joke, or loop to the first frame.

Script: about 2.3-2.8 words per second, short sentences, present tense, "so" and "but" as connectors. For history stories, check every fact against two sources before the voiceover.

## True drama stories (style A2)
**Shelved.** The user keeps this 3D style for the building niche (style A), at its normal pace: one continuous, calm camera as in the bathtub demo. The notes below are only for a drama reel the user asks for.

`examples/bench-to-bus/` is a full 105 s build reel (street that scrolls under a parked vehicle, 14 kids, rain, snow, interior shots). Reuse `street.js`, `kid.js`, and the patterns in `story.js`: `holo()` for parts that land, `leave()` for parts taken away, `VK` speed table with `dist(t)`. `seg.cjs` renders in resumable 2 s chunks, several workers at once; on a computer with a graphics card run it with `REEL_GPU=chrome` and `REEL_FFMPEG=<path>`.

`examples/toilet-to-jet/` is a full 93 s build reel that leaves the ground: `air.js` (sky, runway, cloud fields, storm), `jet.js` (lofted body, wings, engines, folding wheels, paint sweep), and `story.js` (speed, height, pitch, roll, camera). Its audio is not stored; `mix.py` and `music.py` show every cue. Lessons from it:
- Give each hand one fixed job with a smooth hand-over; never pick "the nearest arm" per frame. `jumps.cjs` finds hand and head jumps, hands inside heads, and camera turns over 50 degrees a second (keep it under about 58).
- `at('word')` finds the first time a word is spoken. When a word repeats, pass which one: `at('nose', 1)`.
- Folding or closing parts must fit inside the body: look at stills in the middle of the move, not only before and after.
- See-through parts (glass, a clear nose) need clouds drawn first (`renderOrder` -5).
- `bash four.sh 480 1.2,7.5,38 out.jpg` makes a contact sheet with four browsers in under a minute.

Contact rules (the first cut failed on these): every wheel sits under a foot or beam and on the ground, kerbs included; nothing hangs in the air, use a jack while parts change; a part hovers, slams home without overshoot, and its sound hits at that exact moment (`LANDS` in `story.js` -> `lands.cjs` -> `mix.py`). Landing sounds are short dry workshop thuds (mallet, tyre drop, door panel), layered and varied. No chime or ringing steel. Look at zoomed stills of each contact before rendering.

**Self-check before every final render. The user should never be the one to find these.** Think about each moment as if it were real, then look:
1. Contact: at every landing, start, stop and turn, view a zoomed still. Does each part touch what holds it up? What carries the weight while a part is swapped?
2. Clipping: wheels against kerbs and bumps, parts through walls, floors, hands or people, anything through the lens.
3. Physics: wheels turn at the speed of travel, things tilt when they climb, people and loose items react to bumps, nothing appears or vanishes without a cause.
4. Sound: every visible contact has a sound that suits its material, and every sound has a visible cause. Compare each hit with its contact time (within 20 ms), including wheel hits. No sound repeats identically many times in a row.
5. Motion: low-res draft, then look at every sudden jump in frame difference. No squeezed camera swings.
6. Leftovers: parts visible before they are added, green glow after contact, cut-off labels, captions over the action.
Fix what you find, check again, and tell the user only what matters. The user picks the music and approves the final video.

Music: send short plain audio samples and let the user pick before any music goes in. Use a steady bed (90 BPM works) with the voice clearly on top, and snap every landing to the beat in the scene's timing list (`onGrid` in `story.js`), so rigs, jacks and thuds move together. `MUSIC=track.wav python3 mix.py ...` mixes it in. A sound for a wheel hitting something must come from the wheel's position, never a typed time.

`examples/school-bus-to-hotel/` is the most detailed build reel (121 s): cutaway walls, moving info cards, bolts and a drill, air bags, a pin coupling, a turbo, three places, 15 people with their own faces. Start from it for any vehicle or building. How it works and what it copies: `references/proven-minibus-hotel.md`.

`examples/camper-to-sea-house/` is a 108 s build reel told in 48 short shots with hard cuts, above and under water. Start from it for anything with water, or a story with several places. Beats, tools and lessons: `references/proven-underwater-house.md`.

`examples/ski-rescue/` is a 30 s test reel (not approved): snowy mountain set (`set.js`), scene and captions (`story.js`), fast-cut camera (`camera.js`), its own `main.js` (no lake) and `mix.py` cues. Copy these over a copy of `template/`. What works:
- Open at the worst moment (the person is already hanging), with bystanders shouting in frame. Then explain how it happened, show the danger with one green measuring line, let the first try fail, bring the helpers, hold a silence before the turning point, then relief, one proof card (place, year) and a question.
- Check the facts in two news sources. Do not use real names of children, real likenesses or the original footage, and do not add injuries or dialogue that were not reported.
- **Pace: not settled.** Two versions were rejected: one slow drifting camera (37 s) as too slow, and 27 whip-blurred shots in 30 s (`camera.js`) as too dynamic and unwatchable. Do not reuse `camera.js` as it is.
- Orbits show every direction, so the set needs scenery behind the camera too. Check stills at the start and end of every shot for objects blocking the lens.
- Leave about 1 s of silence in the voice where the big action happens; slow motion fits in that gap.
- `reach(hero, arm, worldPoint)` makes hands really hold things. `hero({ beanie, goggles, beard })` gives winter looks. Keep every helper in frame: line them up behind and beside the action, never in front of it.
- ElevenLabs results include word times, so `align.py` is only needed for audio from elsewhere.


## Look (style A)
- **Hero:** head about 40% of height, dot eyes, thick brows, tiny mouth, thin dark ink outline on characters only.
- **World:** realistic materials and light around a toy-like hero. Warm low sun against cool shadow, haze, wet or reflective ground, mild vignette.
- **Hologram:** each new part flies in as a translucent green ghost with bright edges, lands with a small overshoot, then turns solid. About 1.1 s in total. Start it on the word that names the part.
- **Camera:** one continuous move, no hard cuts. Push in for a part, pull out for the result. Hide location changes behind an object or a whip.
- **Motion:** never a still frame. Idle sway, blinking, wobble, drifting leaves, rain.
- **Captions:** ALL CAPS condensed bold, white with dark outline, 1-3 words, about 72% down. Words fade in as spoken. Only key nouns and verbs are yellow.

## Workflow
0. **Start from a proven reel (2M+ views), never from an invented idea.** Check the views, read its full script off the burned-in captions, and time every problem and fix. Keep its beat order, timing, words per second and length. Write our own English lines, hero, object and final joke on top. A timed example is in `references/proven-bench-bus.md`.
0b. **Study the details** with `references/detail-study.md`: faces, reactions, other people, background life, props, machine motion, light. Required for every reel. The level to reach is in `references/proven-minibus-hotel.md`: macro shots, bolts and mechanisms shown working, textures, and one new fact the viewer learns per problem. If the video cannot be opened, ask the user for the file; do not guess details from the title.
1. **Script** in the chat, with a beat table: time, line, problem, part, camera. Do not ask the user to approve it.
2. **Voiceover first**, 1 take. If the user supplies the audio, fit it with a gentle `atempo` (about 0.92-1.1 keeps it natural), then `loudnorm=I=-14:TP=-1.5`. Get word times with `template/align.py`, and put captions, part landings and camera moves on those words. Hold about 1.5 s after the last word. Add sound with `template/mix.py`: list each effect's peak time in `CUES` so it hits the frame where the action lands (splash, hologram shimmer, clunk when the part turns solid), plus quiet beds (lake, motor, rain). Keep effects about 12 dB under the voice while it speaks. Effects are not stored in the skill; `references/sound.md` has working prompts and the exact commands. Mix after rendering with `ffmpeg -i out/reel.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/final.mp4`, so audio changes never need a new render.
3. **Copy `template/`** to a working folder and run `node setup.cjs`. Edit `story.js`, and `set.js` when the location changes.
4. **Stills:** `node render.cjs still 0,1.2,5.6 720 720` (the last number is the width). View them, and run the graphics checklist. Check: hero's head in frame, part visible, captions clear of the action, frame 0 already interesting.
5. **Draft:** `node render.cjs video 540`. View a contact sheet every 0.5 s and fix.
6. **Sound:** a hit on every part landing, whoosh on camera moves, ambience, light music under the voice. The references all sit at about -14 LUFS.
7. **Final:** `node render.cjs video 1080`, run in the background. The finishing passes make this slow on a cloud machine without a graphics card: time a short clip first, then tell the user how long the full one will take.
8. **Deliver** the video. Post only after the user approves it.

## Template map
- `story.js`: the per-video file (parts, captions, camera, acting). The demo is 14 s: bathtub -> motor -> floats -> roof
- `engine.js`: `hero()`, `holoPart(obj, t0)`, `camAt()`, `captions()`, `ink()`
- `materials.js`: `pbr(kind, colour, {repeat, relief})`, textured materials made in code
- `water.js`: mirror reflections, hull ripples, rain rings
- `post.js`: contact shadows, mist, background blur, glow, colour grade, grain
- `set.js`: sky, hills, trees, reeds, cabins, pier. Replace it for a new location
- `setup.cjs`: installs and checks the tools. `align.py`: word times. `mix.py`: voice + effects
- `main.js`: lights and wiring. `render.cjs`: frame-accurate render to `out/`

Read `references/graphics.md` before building any new prop or set.

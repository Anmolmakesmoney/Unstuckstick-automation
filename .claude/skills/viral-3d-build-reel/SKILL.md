---
name: viral-3d-build-reel
description: Make 60-140 s vertical English story reels in the viral Russian "3D build-up" animation style (small 3D hero, one everyday object upgraded step by step, parts appear as green holograms, continuous camera, 1-3 word captions), coded in three.js. Also covers two sibling styles, dark flat survival story and painted parable. Use when the user asks for a build-up reel, a "how to turn X into Y" video, a survival or history story animation, or a video like the Seryoga / Ekosmotrych / Karlsonzo reels.
---

# Viral 3D build reel

Style study of four Russian reels (5.3M, 2.9M, 2.85M and 2.85M views). Per-reel measurements are in `references/style-study.md`. Copy the **format**, never the assets: use our own hero, script, sets and jokes. Do not reuse their characters (Seryoga's yellow jacket and brown beanie, Karlsson), footage, voice, or a line-by-line translation of a script.

## Pick the style
| Story type | Style | How it is made |
|---|---|---|
| "Turn X into Y", inventions, engineering, history of a machine | **A. 3D build-up** (default) | `template/` in this skill |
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

## Look (style A)
- **Hero:** head about 40% of height, dot eyes, thick brows, tiny mouth, thin dark ink outline on characters only.
- **World:** realistic materials and light around a toy-like hero. Warm low sun against cool shadow, haze, wet or reflective ground, mild vignette.
- **Hologram:** each new part flies in as a translucent green ghost with bright edges, lands with a small overshoot, then turns solid. About 1.1 s in total. Start it on the word that names the part.
- **Camera:** one continuous move, no hard cuts. Push in for a part, pull out for the result. Hide location changes behind an object or a whip.
- **Motion:** never a still frame. Idle sway, blinking, wobble, drifting leaves, rain.
- **Captions:** ALL CAPS condensed bold, white with dark outline, 1-3 words, about 72% down. Words fade in as spoken. Only key nouns and verbs are yellow.

## Workflow
1. **Script** in the chat, with a beat table: time, line, problem, part, camera. Get the user's OK.
2. **Voiceover first**, 1 take. If the user supplies the audio, fit it with a gentle `atempo` (about 0.92-1.1 keeps it natural), then `loudnorm=I=-14:TP=-1.5`. Get word times with `template/align.py`, and put captions, part landings and camera moves on those words. Hold about 1.5 s after the last word. Add sound with `template/mix.py`: list each effect's peak time in `CUES` so it hits the frame where the action lands (splash, hologram shimmer, clunk when the part turns solid), plus quiet beds (lake, motor, rain). Keep effects about 12 dB under the voice while it speaks. Effects are not stored in the skill; generate them with ElevenLabs sound effects (one take each, under 50 credits) or use the user's files. Mix after rendering with `ffmpeg -i out/reel.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/final.mp4`, so audio changes never need a new render.
3. **Copy `template/`** to a working folder and run `npm install`. Edit `story.js`, and `set.js` when the location changes.
4. **Stills:** `node render.cjs still 0,1.2,5.6 720 720` (the last number is the width). View them, and run the graphics checklist. Check: hero's head in frame, part visible, captions clear of the action, frame 0 already interesting.
5. **Draft:** `node render.cjs video 540`. View a contact sheet every 0.5 s and fix.
6. **Sound:** a hit on every part landing, whoosh on camera moves, ambience, light music under the voice. The references all sit at about -14 LUFS.
7. **Final:** `node render.cjs video 1080 mix.mp3`, run in the background. The finishing passes make this slow on a cloud machine without a graphics card: time a short clip first, then tell the user how long the full one will take.
8. **Deliver** the video. Post only after the user approves it.

## Template map
- `story.js`: the per-video file (parts, captions, camera, acting). The demo is 13 s: bathtub -> motor -> floats -> roof
- `engine.js`: `hero()`, `holoPart(obj, t0)`, `camAt()`, `captions()`, `ink()`
- `materials.js`: `pbr(kind, colour, {repeat, relief})`, textured materials made in code
- `water.js`: mirror reflections, hull ripples, rain rings
- `post.js`: contact shadows, mist, background blur, glow, colour grade, grain
- `set.js`: sky, hills, trees, reeds, cabins, pier. Replace it for a new location
- `main.js`: lights and wiring. `render.cjs`: frame-accurate render to `out/`

Read `references/graphics.md` before building any new prop or set.

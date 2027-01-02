# Sound
Effects are not included. Make them with ElevenLabs sound effects (these nine cost 127 credits in total), or use sounds the user is allowed to use. Save them in one folder as `NAME.mp3` and pass it to `template/mix.py`. A sound that is missing is skipped with a note, so voice alone also works.

| Name | Seconds | Prompt that worked for the demo |
|---|---|---|
| splash | 2.2 | Person drops into a floating bathtub: dull ceramic thud, then one big water splash and slosh. Close, clean, no music |
| lake | 15 | Calm lake ambience, gentle small waves lapping against a hull, soft breeze in autumn trees, no birds, no music |
| holo | 1.2 | Soft airy whoosh with a light sci-fi hologram shimmer materializing, short, rising, no beeps |
| clunk | 0.8 | Single heavy metal machine part clamps into place, solid satisfying clunk with a latch click |
| motor | 9 | Small outboard boat motor starts immediately with one pull cord, then putters at a steady low idle on water |
| tip | 2.4 | Small boat tips and rocks side to side, water sloshing hard against the hull, wobbling |
| floats | 1.4 | Hollow plastic barrels and a heavy wooden beam land on water, one deep hollow thunk with a small splash |
| rain | 5 | Distant low thunder rumble at the start, then steady rain falling on a lake surface, natural, no wind howl |
| tarp | 1.0 | Heavy canvas tarp snaps taut over a wooden frame, one cloth whump and a wooden knock |

Prompt influence 0.5-0.6, one take each. `holo` works in every video; the rest depend on the story.

## Demo voiceover script
"Put a bathtub on a lake, and you get a free boat. But it drifts. So Max adds an outboard motor. Now it tips over. So he bolts on four floats. Then it rains. So up goes a roof."
The captions in the demo `story.js` are timed to one recording. With a new recording, run `align.py` and retime them.

## Order of work
1. `ffmpeg -i voice.mp3 -af "atempo=1.0,loudnorm=I=-14:TP=-1.5" -ar 48000 -ac 2 vo.wav` (change `atempo` only if the pace is off)
2. `python3 align.py vo.wav "exact script"` for the word times. Put them in `story.js`, then render.
3. Edit `CUES` and `BEDS` in `mix.py`, then `python3 mix.py vo.wav sfx_folder SECONDS mix.wav`
4. Join: `ffmpeg -i out/reel.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k out/final.mp4`

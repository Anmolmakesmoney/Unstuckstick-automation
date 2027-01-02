# Voice + sound effects.  python3 mix.py vo.wav sfx_dir seconds out.wav     (edit CUES per reel)
# One-shots: (file, time the PEAK should hit, loudest-100ms level in dB, seconds to skip)
# Beds: (file, start, level in dB, (loop from, loop to), fade in, fade out start)
import json, os, re, subprocess, sys
import numpy as np
SR = 48000
CUES = [('whoosh', 1.27, -25, 0), ('whoosh', 2.52, -27, 0), ('whoosh', 4.37, -25, 0), ('whoosh', 5.03, -27, 0), ('whoosh', 5.93, -25, 0), ('whoosh', 7.3, -27, 0), ('whoosh', 8.49, -25, 0), ('whoosh', 9.82, -27, 0), ('whoosh', 11.11, -25, 0), ('whoosh', 12.41, -27, 0), ('whoosh', 13.52, -25, 0), ('whoosh', 14.48, -27, 0), ('whoosh', 15.75, -25, 0), ('whoosh', 16.48, -27, 0), ('whoosh', 17.82, -25, 0), ('whoosh', 21.76, -27, 0), ('whoosh', 23.07, -25, 0), ('whoosh', 24.61, -27, 0), ('whoosh', 25.64, -25, 0), ('whoosh', 26.82, -27, 0), ('whoosh', 28.15, -25, 0), ('boom', 0.12, -19, 0), ('boom', 9.1, -20, 0), ('slip', 9.14, -20, 0), ('slip', 9.52, -19, 0), ('net', 13.93, -21, 0), ('holo', 13.4, -28, 0), ('clunk', 15.29, -24, 0), ('slip', 19.56, -19, 0), ('catch', 20.87, -14, 0), ('boom', 20.87, -17, 0), ('cheer', 22.63, -23, 0), ('clunk', 24.8, -23, 0), ('holo', 27.09, -28, 0)]
BEDS = [('wind', 0, -34, (.3, 11.6), .05, 99), ('creak', .8, -36, (.2, 4.8), .3, 9.67), ('heart', 4.34, -28, (0, 4.0), .3, 9.75), ('heart', 16.39, -25, (0, 4.0), .3, 20.35)]
SOURCE = {}
vo, folder, dur, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
n = int(dur * SR); db = lambda x: 10 ** (x / 20)
def load(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(b, '<f4').reshape(-1, 2).astype(np.float64)
src = lambda k: load(f'{folder}/{SOURCE.get(k, k)}.mp3')
def smooth(x, sec):
    w = int(sec * SR); c = np.cumsum(np.concatenate([np.zeros(w), x, np.zeros(w)])); return ((c[w:] - c[:-w]) / w)[w // 2:w // 2 + len(x)]
there = lambda c: os.path.exists(f'{folder}/{SOURCE.get(c[0], c[0])}.mp3') or print('no sound file, skipped:', c[0])
CUES, BEDS = [c for c in CUES if there(c)], [c for c in BEDS if there(c)]
fx = np.zeros((n, 2)); bed = np.zeros((n, 2))
for k, at, level, skip in CUES:
    a = src(k)[int(skip * SR):]
    if k == 'thunder': a = a[:int(1.7 * SR)]
    a[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; a[:240] *= np.linspace(0, 1, 240)[:, None]
    e = np.sqrt(smooth((a ** 2).mean(1), .1)); pk = int(np.abs(a).max(1).argmax()); a *= db(level) / e.max()
    s = int(at * SR) - pk
    if s < 0: a, s = a[-s:], 0
    a = a[:n - s]; fx[s:s + len(a)] += a
for k, at, level, (l0, l1), fin, fo in BEDS:
    a = src(k)[int(l0 * SR):int(l1 * SR)]; a = a / np.sqrt(smooth((a ** 2).mean(1), .5) + 1e-9)[:, None]  # even out the level
    x = int(.3 * SR); r = np.linspace(0, 1, x)[:, None]; need = n - int(at * SR); y = a
    while len(y) < need: y = np.concatenate([y[:-x], y[-x:] * np.sqrt(1 - r) + a[:x] * np.sqrt(r), a[x:]])
    y = y[:need] * db(level); t = np.arange(need) / SR + at; y *= (np.clip((t - at) / fin, 0, 1) * np.clip((fo - t) / .5, 0, 1))[:, None]
    bed[n - need:] += y
v = np.zeros((n, 2)); a = load(vo)[:n]; v[:len(a)] = a
talk = np.clip(smooth((np.sqrt(smooth((v ** 2).mean(1), .05)) > db(-35)).astype(float), .2) * 1.5, 0, 1)
mix = v + (fx * (1 - .2 * talk)[:, None]) + bed * (1 - .4 * talk)[:, None]   # duck beds ~4 dB, hits ~2 dB
mix[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]
wav = lambda x, f, p: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', *f, p], input=x.astype('<f4').tobytes(), check=True)
def lufs(p):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], stderr=subprocess.PIPE, text=True).stderr
    return json.loads(re.search(r'\{[^}]*\}', e[e.rindex('Parsed_loudnorm'):]).group())
wav(mix, ['-c:a', 'pcm_f32le'], out)
wav(mix * db(-14 - float(lufs(out)['input_i'])), ['-af', 'alimiter=limit=0.82:level=false', '-c:a', 'pcm_s16le', '-ar', str(SR)], out)
r = lufs(out); print('LUFS', r['input_i'], 'true peak', r['input_tp'])
act = talk > .9; rms = lambda x, m: 20 * np.log10(np.sqrt((x[m] ** 2).mean()) + 1e-9)
print('while talking: voice %.1f dB, effects %.1f dB' % (rms(v, act), rms((mix - v), act)))

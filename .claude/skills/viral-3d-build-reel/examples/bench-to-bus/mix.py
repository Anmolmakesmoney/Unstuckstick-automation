# Voice + sound effects.  python3 mix.py vo.wav sfx_dir seconds out.wav     (edit CUES per reel)
# One-shots: (file, time the PEAK should hit, loudest-100ms level in dB, seconds to skip)
# Beds: (file, start, level in dB, (loop from, loop to), fade in, fade out start)
import json, os, re, subprocess, sys
import numpy as np
SR = 48000
CUES = [('holo', 0.37, -31, 0), ('holo', 0.53, -31, 0), ('holo', 0.69, -31, 0), ('holo', 0.85, -31, 0), ('clunk', 0.97, -27, 0), ('clunk', 1.13, -27, 0), ('clunk', 1.29, -27, 0), ('clunk', 1.45, -27, 0), ('whoosh', 2.4, -30, 0), ('holo', 11.42, -29, 0), ('clunk', 12.02, -24, 0), ('whoosh', 13.35, -27, 0), ('clunk', 13.76, -23, 0), ('skid', 16.9, -26, 0), ('bump', 17.45, -22, 0), ('holo', 18.47, -29, 0), ('clunk', 19.07, -24, 0), ('holo', 20.07, -29, 0), ('clunk', 20.67, -24, 0), ('whoosh', 21.9, -31, 0), ('whoosh', 22.7, -31, 0), ('holo', 27.21, -29, 0), ('holo', 27.66, -29, 0), ('clunk', 27.81, -24, 0), ('skid', 28.2, -24, 0), ('clunk', 28.26, -24, 0), ('holo', 33.18, -29, 0), ('wood', 33.78, -24, 0), ('holo', 34.29, -29, 0), ('holo', 34.52, -29, 0), ('wood', 34.89, -24, 0), ('wood', 35.12, -24, 0), ('wood', 37.4, -20, 0), ('holo', 38.8, -29, 0), ('clunk', 39.4, -24, 0), ('holo', 40.17, -29, 0), ('clunk', 40.77, -24, 0), ('holo', 41.09, -29, 0), ('clunk', 41.69, -24, 0), ('bump', 44.2, -17, 0), ('bump', 45.15, -18, 0), ('holo', 47.31, -29, 0), ('clunk', 47.91, -24, 0), ('holo', 48.05, -29, 0), ('clunk', 48.65, -24, 0), ('holo', 51.2, -29, 0), ('tarp', 51.6, -24, 0), ('clunk', 51.8, -24, 0), ('holo', 55.43, -29, 0), ('clunk', 56.03, -24, 0), ('holo', 56.14, -29, 0), ('clunk', 56.74, -24, 0), ('holo', 56.78, -29, 0), ('clunk', 57.38, -24, 0), ('holo', 61.56, -29, 0), ('wood', 61.9, -30, 0), ('clunk', 62.16, -24, 0), ('holo', 62.72, -29, 0), ('clunk', 63.32, -24, 0), ('holo', 66.99, -29, 0), ('holo', 67.22, -29, 0), ('clunk', 67.59, -24, 0), ('clunk', 67.82, -24, 0), ('holo', 68.06, -29, 0), ('clunk', 68.66, -24, 0), ('holo', 72.39, -29, 0), ('clunk', 72.99, -24, 0), ('holo', 73.48, -29, 0), ('holo', 74.03, -29, 0), ('clunk', 74.08, -24, 0), ('clunk', 74.63, -24, 0), ('holo', 78.35, -29, 0), ('clunk', 78.95, -24, 0), ('holo', 79.39, -29, 0), ('clunk', 79.99, -24, 0), ('hiss', 80.0, -23, 0), ('skid', 80.2, -29, 0), ('holo', 81.02, -29, 0), ('clunk', 81.62, -24, 0), ('holo', 82.4, -29, 0), ('clunk', 83.0, -24, 0), ('hiss', 83.2, -22, 0), ('hiss', 84.6, -28, 0), ('whoosh', 87.8, -28, 0), ('holo', 90.19, -29, 0), ('holo', 90.7, -29, 0), ('clunk', 90.79, -24, 0), ('clunk', 91.3, -24, 0), ('holo', 92.63, -29, 0), ('clunk', 93.23, -24, 0), ('holo', 93.73, -29, 0), ('hiss', 94.1, -28, 0), ('clunk', 94.33, -24, 0), ('holo', 94.65, -29, 0), ('clunk', 95.25, -24, 0), ('whoosh', 95.9, -24, 0), ('cheer', 97.6, -25, 0), ('horn', 99.75, -23, 0)]
BEDS = [('street', 0, -38, (.3, 11.7), .1, 63.8), ('motor', 11.9, -35, (2.0, 7.5), .4, 36.8), ('motor', 42.6, -35, (2.0, 7.5), .6, 58.6), ('rain', 49.6, -33, (.5, 4.5), .7, 58.8), ('wind', 52.3, -33, (.5, 11.5), .5, 57.6),
        ('motor', 69.3, -31, (2.0, 7.5), .2, 71.4), ('street', 69.3, -39, (.3, 11.7), .4, 84.6), ('diesel', 72.9, -33, (.8, 9.2), .5, 101.2), ('wind', 84.6, -37, (.5, 11.5), 1, 99)]
SOURCE = {'thunder': 'rain'}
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

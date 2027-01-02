# Voice + sound effects.  python3 mix.py vo.wav sfx_dir seconds out.wav     (edit CUES per reel)
# One-shots: (file, time the PEAK should hit, loudest-100ms level in dB, seconds to skip)
# Beds: (file, start, level in dB, (loop from, loop to), fade in, fade out start)
import json, os, re, subprocess, sys
import numpy as np
SR = 48000
vid = lambda t: t
KV = [(float(a), float(b)) for a, b in re.findall(r'\[([\d.]+), ([\d.]+)\]', re.search(r'export const vel = lin\(\[(.*?)\]\);', open('story.js').read()).group(1) + ']')]
_t = np.arange(0, 100, .002); _d = np.cumsum(np.interp(_t, *zip(*KV))) * .002; CLICK = []
for off in (.36, -.36):   # wheels over the rail gaps, every 4 m; every third one when it is fast
    for k in range(1, int((_d[-1] + off) / 4) + 1):
        a = float(_t[np.searchsorted(_d, k * 4 - off)]); v = float(np.interp(a, *zip(*KV)))
        if v > .8 and (v < 8 or k % 3 == 0): CLICK.append((a, v))
CUES = [*[('tyre', a, -33 if 9 < a < 51 else -36 if a > 51 else -31, 0, 1.25) for a, v in CLICK if not 5.3 < a < 8.8], *[('bump', a, -18, 0, 1.0) for a in (6.5, 7.5, 8.5)], *[('tyre', a + .56, -21, 0, .8) for a in (6.5, 7.5)],
        *[('wrench', 14.45 + i * .24, -30, 0, 1.1) for i in range(2)], ('whoosh', 16.0, -30, 0), *[('tyre', 24.95 + i * .12, -28, 0, 1.0) for i in range(5)], ('whoosh', 39.1, -27, 0, .8), ('whoosh', 39.3, -28, 0, .95), *[('tyre', 39.95 + i * .1, -29, 0, .9) for i in range(4)],
        ('whoosh', 50.95, -27, 0, .8), ('tyre', 50.72, -27, 0, .9), ('tyre', 52.68, -25, 0, .9), *[('panel', 59.8 + i * .766, -22 - i, 0, .7) for i in range(4)], ('hiss', 65.75, -29, 0), ('clunk', 66.5, -24, 0, .9), ('hiss', 67.75, -25, 0, .9), ('clunk', 74.2, -25, 0, 1.2), ('hiss', 80.0, -30, 0, 1.2),
        ('whoosh', 81.95, -27, 0), ('tyre', 82.33, -24, 0, .9), ('whoosh', 83.55, -28, 0), ('tyre', 83.92, -25, 0, .9), ('whoosh', 89.5, -25, 0, .6), ('horn', 88.55, -19, 0), ('whoosh', 97.6, -29, 0, .7)]
# a part landing = workshop thud, layered from (file, level, speed); no chimes, no ringing steel. Times come from the scene itself (lands.json).
LAYERS = {'float': [('tyre', -20, 1.1), ('splash', -26, 1.15)], 'pontoon': [('panel', -19, .8), ('tyre', -20, .8), ('splash', -23, .85)], 'set': [('mallet', -21, .92), ('set', -21, 1.25)], 'wheel': [('tyre', -20, 1.3), ('mallet', -24, 1.0)], 'plank': [('set', -20, 1.6), ('panel', -25, 1.15)], 'heavy': [('tyre', -19, .85), ('panel', -20, .85)],
          'tyre': [('tyre', -19, 1.0), ('set', -22, 1.0)], 'panel': [('panel', -19, 1.0), ('set', -23, 1.2)], 'wrench': [('wrench', -25, .85), ('mallet', -23, .85)], 'kerb': [('tyre', -18, 1.1), ('panel', -22, .8)], 'bump': [('bump', -17, 1.0), ('tyre', -20, .85)], 'kerbdown': [('tyre', -22, 1.2)]}
last = {}
for q, (at_, kind) in enumerate(json.load(open('lands.json'))):
    quiet = 4 if at_ - last.get(kind, -9) < .16 else 0; last[kind] = at_   # a quick run of parts: first hit loud, the rest softer
    CUES += [(f, at_, lv - quiet, 0, sp * [1, .93, 1.07, .97, 1.04][q % 5]) for f, lv, sp in LAYERS[kind]]
SOFT = {'set', 'mallet', 'tyre', 'panel', 'wrench'}
BEDS = [('motor', 15.6, -35, (1, 8), .2, 47.4), ('motor', 47.4, -27, (1, 8), .2, 50.4), ('skid', 26.2, -30, (.3, 1.9), .25, 29.6), ('rain', 32.1, -32, (.5, 4.5), .8, 41.0), ('wind', 32.1, -38, (.5, 11.5), .8, 41.0), ('diesel', 53.3, -32, (1, 9), .4, 62.3), ('diesel', 62.3, -36, (1, 9), .3, 93.5), ('diesel', 93.5, -40, (1, 9), .4, 100.5), ('wind', 56.5, -32, (.5, 11.5), 1.0, 60.5), ('skid', 59.6, -33, (.3, 1.9), .2, 62.2), ('skid', 66.5, -29, (.3, 1.9), .12, 67.6), ('wind', 69.3, -37, (.5, 11.5), .8, 73.8), ('wind', 81.2, -34, (.5, 11.5), .4, 85.3), ('wind', 93.6, -33, (.5, 11.5), 1.0, 101)]
BEDS = [(k, vid(a), lv, lp, fi, vid(fo) if fo < 150 else 1e3) for k, a, lv, lp, fi, fo in BEDS]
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
def soften(a, cut=3200):   # roll off the bright metal edge
    F = np.fft.rfft(a, axis=0); f = np.fft.rfftfreq(len(a), 1 / SR); return np.fft.irfft(F / np.sqrt(1 + (f / cut) ** 6)[:, None], len(a), axis=0)
for k, at, level, skip, *sp in CUES:
    a = src(k)[int(skip * SR):]
    if sp: a = np.stack([np.interp(np.arange(0, len(a) - 1, sp[0]), np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
    if k in SOFT: a = soften(a)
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
mus = np.zeros((n, 2))
if os.environ.get('MUSIC'):   # full-length music bed, a clear step under the voice, a little lower while they talk
    m = load(os.environ['MUSIC'])[:n]; mus[:len(m)] = m; mus *= db(-14.5) * np.sqrt((v[talk > .9] ** 2).mean() / (m ** 2).mean()) * (1.3 - .3 * talk)[:, None]
T = np.arange(n) / SR; deep = np.zeros((n, 1))   # camera under water: music and lake sound muffled
def muffle(x, cut=420):
    return x * (1 - deep) + 1.5 * deep * np.fft.irfft(np.fft.rfft(x, axis=0) / np.sqrt(1 + (np.fft.rfftfreq(len(x), 1 / SR) / cut) ** 4)[:, None], len(x), axis=0)
mus, bed = muffle(mus), muffle(bed)
mix = v + mus + (fx * (1 - .2 * talk)[:, None]) + bed * (1 - .4 * talk)[:, None]   # duck beds ~4 dB, hits ~2 dB
mix[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]
wav = lambda x, f, p: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', *f, p], input=x.astype('<f4').tobytes(), check=True)
def lufs(p):
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', p, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], stderr=subprocess.PIPE, text=True).stderr
    return json.loads(re.search(r'\{[^}]*\}', e[e.rindex('Parsed_loudnorm'):]).group())
wav(mix, ['-c:a', 'pcm_f32le'], out)
wav(mix * db(-14 - float(lufs(out)['input_i'])), ['-af', 'alimiter=limit=0.82:level=false', '-c:a', 'pcm_s16le', '-ar', str(SR)], out)
r = lufs(out); print('LUFS', r['input_i'], 'true peak', r['input_tp'])
act = talk > .9; rms = lambda x, m: 20 * np.log10(np.sqrt((x[m] ** 2).mean()) + 1e-9)
print('while talking: voice %.1f dB, effects %.1f dB, music %.1f dB' % (rms(v, act), rms(mix - v - mus, act), rms(mus, act) if mus.any() else -99))

if os.environ.get('FXOUT'): wav(fx, ['-c:a', 'pcm_s16le'], os.environ['FXOUT'])

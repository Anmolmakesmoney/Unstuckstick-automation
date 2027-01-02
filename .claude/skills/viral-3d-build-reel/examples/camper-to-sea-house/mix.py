# Voice + sound effects.  python3 mix.py vo.wav sfx_dir seconds out.wav     (edit CUES per reel)
# One-shots: (file, time the PEAK should hit, loudest-100ms level in dB, seconds to skip)
# Beds: (file, start, level in dB, (loop from, loop to), fade in, fade out start)
import json, os, re, subprocess, sys
import numpy as np
SR = 48000
vid = lambda t: t
CUES = [*[(k, a, l, 0, sp) for a in (.39, 1.16, 1.94, 2.64) for k, l, sp in (('tyre', -23, 1.1), ('splash', -25, 1.2))], ('bubbles', 3.5, -27, 0), ('whoosh', 4.6, -23, 0, .8), ('burst', 4.78, -19, 0, 1.25), ('whoosh', 5.7, -27, 0, .9), ('splash', 7.28, -17, 0, .8),
        ('bubbles', 8.3, -30, 0, .9), ('whoosh', 12.7, -26, 0, .6), ('bubbles', 13.0, -26, 0), ('tyre', 14.05, -15, 0, .6), ('panel', 14.05, -20, 0, .55), ('whoosh', 16.6, -29, 0, .7), ('set', 17.5, -27, 0, 1.3), ('bump', 18.95, -20, 0, .9), ('tyre', 18.95, -21, 0, .9), ('whoosh', 20.2, -26, 0, .8), ('crush', 21.0, -14, 0), ('bubbles', 21.25, -25, 0), ('crush', 21.9, -23, 0, 1.9), ('bubbles', 23.1, -28, 0, .8), ('whoosh', 23.95, -28, 0, 1.2),
        ('wrench', 25.08, -27, 0, .8), ('clunk', 25.78, -18, 0, .85), ('burst', 26.8, -17, 0, .95), ('tyre', 27.22, -16, 0, .6), ('panel', 27.22, -20, 0, .6), ('whoosh', 28.0, -29, 0, .7), ('bump', 29.75, -23, 0, .8), ('bump', 30.64, -18, 0, 1.3), ('whoosh', 30.7, -22, 0, 1.0), ('tarp', 32.55, -24, 0, .9), *[('knock1', a, -15, 0) for a in (34.33, 34.58, 34.83)], ('bump', 34.75, -31, 0, 1.6), ('whoosh', 35.6, -25, 0, .6),
        *[('buzz', t, -27, 0) for t in (38.45, 38.8, 39.1)], ('tyre', 39.56, -18, 0, .8), ('whoosh', 40.95, -23, 0, 1.0), ('whoosh', 41.6, -27, 0, 1.25), ('splash', 42.4, -20, 0, .9), ('hiss', 43.85, -25, 0, .9), ('tarp', 45.95, -27, 0, 1.3), ('tarp', 46.4, -27, 0, 1.2), ('tarp', 46.85, -27, 0, 1.3), ('ratchet', 47.55, -23, 0, .9), ('ratchet', 47.8, -23, 0, 1.0), ('clunk', 48.1, -20, 0, .9), ('geyser', 48.75, -14, 0), ('tyre', 48.85, -22, 0, .9),
        ('clunk', 51.72, -19, 0, .7), ('hiss', 54.8, -29, 0, .8), ('bubbles', 56.9, -27, 0, 1.1), ('splash', 56.95, -31, 0, 1.4), ('splash', 59.75, -24, 0, 1.1), ('tarp', 60.9, -30, 0, 1.4), *[('knock1', a, -15, 0, .8) for a in (63.0, 63.2, 63.4)], ('clunk', 64.3, -28, 0, .7), ('whoosh', 66.5, -20, 0, .6), ('tyre', 66.65, -24, 0, .7), ('scrape', 68.4, -19, 0),
        *[('ratchet', 69.75 + .3 * i, -21, 0, .8 + .04 * i) for i in range(5)], ('clunk', 73.05, -19, 0, .75), ('tyre', 73.05, -21, 0, .7), ('whoosh', 74.3, -26, 0, .6), ('whoosh', 76.35, -25, 0, .7), ('set', 78.02, -20, 0, 1.4), ('clunk', 78.02, -26, 0, 1.3), ('whoosh', 80.1, -28, 0, .8), *[('knock1', a, -22, 0, .9) for a in (81.35, 81.77, 82.19)],
        ('splash', 86.9, -25, 0, 1.2), ('clunk', 87.55, -24, 0, .8), ('tarp', 88.42, -24, 0, .9), ('bubbles', 92.6, -28, 0), ('whoosh', 93.2, -30, 0, .9), ('whoosh', 99.25, -29, 0, .7), ('tarp', 100.5, -30, 0, 1.2), ('whoosh', 101.4, -24, 0, 1.1), ('ratchet', 101.74, -19, 0, .8), ('clunk', 101.82, -17, 0, .8), ('burst', 102.25, -18, 0, .7), ('bubbles', 102.5, -21, 0), ('burst', 103.2, -13, 0), ('whoosh', 103.75, -23, 0, .7),
        ('clunk', 104.69, -14, 0, .7), ('panel', 104.69, -17, 0, .6), ('tyre', 104.69, -18, 0, .7), ('cheer', 105.5, -22, 0)]
# a part landing = workshop thud, layered from (file, level, speed); no chimes, no ringing steel. Times come from the scene itself (lands.json).
LAYERS = {'float': [('tyre', -20, 1.1), ('splash', -26, 1.15)], 'pontoon': [('panel', -19, .8), ('tyre', -20, .8), ('splash', -23, .85)], 'set': [('mallet', -21, .92), ('set', -21, 1.25)], 'wheel': [('tyre', -20, 1.3), ('mallet', -24, 1.0)], 'plank': [('set', -20, 1.6), ('panel', -25, 1.15)], 'heavy': [('tyre', -19, .85), ('panel', -20, .85)],
          'tyre': [('tyre', -19, 1.0), ('set', -22, 1.0)], 'panel': [('panel', -19, 1.0), ('set', -23, 1.2)], 'wrench': [('wrench', -25, .85), ('mallet', -23, .85)], 'kerb': [('tyre', -18, 1.1), ('panel', -22, .8)], 'bump': [('bump', -17, 1.0), ('tyre', -20, .85)], 'kerbdown': [('tyre', -22, 1.2)]}
last = {}
for q, (at_, kind) in enumerate(json.load(open('lands.json'))):
    quiet = 4 if at_ - last.get(kind, -9) < .16 else 0; last[kind] = at_   # a quick run of parts: first hit loud, the rest softer
    CUES += [(f, at_, lv - quiet, 0, sp * [1, .93, 1.07, .97, 1.04][q % 5]) for f, lv, sp in LAYERS[kind]]
SOFT = {'set', 'mallet', 'tyre', 'panel', 'wrench', 'clunk', 'ratchet'}
UNDER = [(3.05, 4.35, -33), (7.7, 24.85, -35), (26.95, 31.75, -34), (31.75, 41.85, -38), (43.45, 50.1, -39), (50.1, 56.05, -35), (58.75, 65.1, -38), (65.1, 77.3, -33), (77.3, 84.0, -36), (86.45, 98.7, -39), (98.7, 102.95, -35)]
BEDS = [*[('under', a, lv, (.5, 11.5), .08, b - .1) for a, b, lv in UNDER], *[('lake', a, -32, (.5, 14), .08, b - .1) for a, b in ((0, 3.05), (4.35, 7.7), (24.85, 26.95), (41.85, 43.45), (84, 86.45), (102.95, 1000))], ('motor', 42.6, -31, (1, 8), .2, 43.4), ('motor', 43.45, -41, (1, 8), .1, 45.5), ('hiss', 43.6, -34, (0, .9), .2, 45.2), ('rain', 48.7, -27, (.5, 4.5), .1, 50.05), ('wind', 65.9, -31, (.5, 11.5), .6, 69.5), ('drill', 71.15, -27, (0, .6), .1, 72.9), ('turbo', 76.3, -32, (0, 6.1), .7, 77.9), ('rain', 104.9, -33, (.5, 4.5), .2, 1000)]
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

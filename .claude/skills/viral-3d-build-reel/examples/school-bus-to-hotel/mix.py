# Voice + sound effects.  python3 mix.py vo.wav sfx_dir seconds out.wav     (edit CUES per reel)
# One-shots: (file, time the PEAK should hit, loudest-100ms level in dB, seconds to skip)
# Beds: (file, start, level in dB, (loop from, loop to), fade in, fade out start)
import json, os, re, subprocess, sys
import numpy as np
SR = 48000
vid = lambda t: t
CUES = [('whoosh', .3, -24, 0, .8), ('tyre', .55, -25, 0, 1.2), ('diesel', .5, -30, 0), ('tarp', 1.45, -28, 0), ('whoosh', 3.28, -25, 0, 1.1), ('whoosh', 4.78, -25, 0, 1.0), ('skid', 5.5, -24, 0), *[('bump', a, -19 - i, 0, sp) for i, (a, sp) in enumerate([(5.15, 1.1), (6.65, 1.0), (6.85, .9), (7.15, 1.15)])], ('whoosh', 6.35, -29, 0),
        ('drill', 9.5, -21, 0), ('mallet', 9.76, -26, 0, 1.3), ('drill', 10.1, -21, 0, 1.04), ('mallet', 10.36, -26, 0, 1.35), ('tarp', 12.4, -28, 0), ('tip', 13.95, -32, 0), ('tip', 15.6, -30, 0),
        *[(k, 17.68 + i * .38, l, 0, sp) for i in range(3) for k, l, sp in [('ratchet', -22, 1.0 + .06 * i), ('tyre', -27, .8 + .05 * i)]], ('bump', 21.5, -24, 0, 1.3), ('whoosh', 25.2, -23, 0, .8), ('whoosh', 25.55, -26, 0, .7), ('tarp', 28.1, -22, 0, .9), ('bump', 33.5, -24, 0, .7),
        ('hiss', 44.6, -22, 0, .9), ('hiss', 45.3, -26, 0, 1.0), ('tyre', 45.95, -25, 0, .8), ('bubbles', 54.2, -25, 0), ('bubbles', 55.6, -26, 0, .85), ('hiss', 57.4, -29, 0), ('whoosh', 64.55, -29, 0, 1.1), ('tyre', 65.12, -30, 0, 1.3), *[('buzz', t, -20, 0) for t in (66.35, 66.85, 67.3, 67.75, 68.15)], ('bump', 69.0, -27, 0, 1.2),
        ('whoosh', 71.75, -25, 0), ('horn', 73.3, -19, 0), ('horn', 73.95, -21, 0, 1.02), ('whoosh', 74.62, -25, 0, 1.05), ('panel', 76.4, -20, 0, .75), ('whoosh', 76.8, -27, 0, .75), ('hiss', 79.3, -28, 0), ('clunk', 80.42, -17, 0, .85), ('panel', 80.42, -19, 0, .7), ('hiss', 81.0, -27, 0, 1.1),
        ('bump', 84.85, -20, 0, .8), ('hiss', 85.1, -25, 0, .8), ('bump', 85.6, -24, 0, .7), ('whoosh', 87.15, -24, 0, .8), ('hiss', 95.4, -27, 0), ('whoosh', 96.5, -24, 0, .75), ('jet', 94.4, -28, 0), ('cheer', 98.9, -24, 0), ('hiss', 99.6, -27, 0), ('whoosh', 102.2, -24, 0, .65), ('clunk', 102.68, -21, 0, .8), ('cheer', 105.0, -25, 0), ('whoosh', 106.0, -27, 0, .9),
        ('whoosh', 110.72, -25, 0), ('cheer', 111.9, -25, 0), ('whoosh', 115.25, -25, 0, .95), ('hiss', 118.35, -21, 0, .9), ('tyre', 118.45, -26, 0, .7)]
# a part landing = workshop thud, layered from (file, level, speed); no chimes, no ringing steel. Times come from the scene itself (lands.json).
LAYERS = {'float': [('tyre', -20, 1.1), ('splash', -26, 1.15)], 'pontoon': [('panel', -19, .8), ('tyre', -20, .8), ('splash', -23, .85)], 'set': [('mallet', -21, .92), ('set', -21, 1.25)], 'wheel': [('tyre', -20, 1.3), ('mallet', -24, 1.0)], 'plank': [('set', -20, 1.6), ('panel', -25, 1.15)], 'heavy': [('tyre', -19, .85), ('panel', -20, .85)],
          'tyre': [('tyre', -19, 1.0), ('set', -22, 1.0)], 'panel': [('panel', -19, 1.0), ('set', -23, 1.2)], 'wrench': [('wrench', -25, .85), ('mallet', -23, .85)], 'kerb': [('tyre', -18, 1.1), ('panel', -22, .8)], 'bump': [('bump', -17, 1.0), ('tyre', -20, .85)], 'kerbdown': [('tyre', -22, 1.2)]}
last = {}
for q, (at_, kind) in enumerate(json.load(open('lands.json'))):
    quiet = 4 if at_ - last.get(kind, -9) < .16 else 0; last[kind] = at_   # a quick run of parts: first hit loud, the rest softer
    CUES += [(f, at_, lv - quiet, 0, sp * [1, .93, 1.07, .97, 1.04][q % 5]) for f, lv, sp in LAYERS[kind]]
SOFT = {'set', 'mallet', 'tyre', 'panel', 'wrench', 'clunk', 'ratchet'}
BEDS = [('street', .0, -33, (.5, 11.5), .1, 3.2), ('lake', 3.3, -32, (.5, 14), .1, 4.75), ('diesel', 1.0, -38, (1, 9), .6, 16.6), ('snore', 20.65, -25, (0, 7.1), .15, 24.6), ('wind', 20.5, -42, (.5, 11.5), .8, 33), ('diesel', 32.6, -36, (1, 9), .4, 36.5), ('skid', 34.1, -29, (.3, 1.9), .25, 36.3), ('weld', 37.15, -24, (0, 4), .05, 38.65), ('diesel', 46.8, -40, (1, 9), .6, 73.4), ('rain', 52.1, -31, (.5, 4.5), .2, 53.1), ('rain', 58.9, -31, (.5, 4.5), .4, 60.2), ('rain', 63.9, -38, (.5, 4.5), .4, 66.0),
        ('skid', 72.9, -27, (.3, 1.9), .1, 73.75), ('weld', 75.2, -22, (0, 4), .05, 76.45), ('diesel', 81.3, -36, (1, 9), .4, 84.9), ('motor', 84.8, -33, (1, 8), .1, 86.7), ('turbo', 89.8, -29, (0, 6.1), .3, 95.3), ('diesel', 88.6, -35, (1, 9), .5, 94), ('diesel', 94.0, -27, (1, 9), .1, 95.3), ('diesel', 97.3, -34, (1, 9), .3, 101.5), ('lake', 110.75, -32, (.5, 14), .1, 115.2), ('diesel', 110.75, -35, (1, 9), .1, 118.3), ('street', 115.25, -33, (.5, 11.5), .1, 1000)]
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

import json
T=open('script.txt').read().split(); W=[l.split() for l in open('words.txt')]
assert len(T)==len(W),(len(T),len(W))
print(' '.join(f"{a}@{float(w[1]):.1f}" for a,w in zip(T,W)))
rows=[[a,round(float(w[1]),2),round(float(w[2]),2)] for a,w in zip(T,W)]
open('words.js','w').write("// Spoken words with times (seconds). Everything in the video hangs on these.\nexport const WORDS = "+json.dumps(rows)+""";
const plain = w => w.toLowerCase().replace(/[^a-z']/g, '');
export const at = (w, n = 0) => { const h = WORDS.filter(x => plain(x[0]) === w)[n]; if (!h) throw new Error('word not in script: ' + w); return h[1]; };
const KEY = new Set(['toilet','seat','leaf','blower','scrapes','three','wheels','fly','wings','air','nose','bobs','body','tail','two','jet','engines','four','hundred','bugs','pointed','glass','canopy','fold','speed','sound','shake','sweep','slides','tall','fins','storm','radar','fuel','tanks','afterburners','brake','button','trapped','flush','eject','plungers','missiles','number','grey','paint','congratulations','fighter','problem','grandpa']);
export const CAPTIONS = []; let g = [];
WORDS.forEach(([w, s, e], i) => { g.push([s, w.replace(/[.,]/g, '').toUpperCase(), KEY.has(plain(w)) ? 1 : 0]); const next = WORDS[i + 1]; if (!next || /[.,]/.test(w) || g.length === 3 || g.reduce((n, x) => n + x[1].length, 0) + (next ? next[0].length : 0) > 15) { CAPTIONS.push({ end: next ? Math.min(next[1], e + .45) : e + 1.2, words: g }); g = []; } });
export const DURATION = WORDS.at(-1)[2] + 2.2;
""")

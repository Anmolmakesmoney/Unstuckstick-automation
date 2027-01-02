import json
T=open('script.txt').read().split(); W=[l.split() for l in open('words.txt')]
assert len(T)==len(W),(len(T),len(W))
print(' '.join(f"{a}@{float(w[1]):.1f}" for a,w in zip(T,W)))
rows=[[a,round(float(w[1]),2),round(float(w[2]),2)] for a,w in zip(T,W)]
open('words.js','w').write("// Spoken words with times (seconds). Everything in the video hangs on these.\nexport const WORDS = "+json.dumps(rows)+""";
const plain = w => w.toLowerCase().replace(/[^a-z']/g, '');
export const at = (w, n = 0) => { const h = WORDS.filter(x => plain(x[0]) === w)[n]; if (!h) throw new Error('word not in script: ' + w); return h[1]; };
const KEY = new Set(['beds','bus','york','miami','turn','bolt','rails','sleeps','fortyeight','four','jack','roof','snoring','room','longer','walls','hallway','lamp','closet','tv','heavy','tires','truck','frame','axle','air','springs','level','bathroom','shower','clean','dirty','water','tank','heat','engine','free','hungry','kitchen','fridge','stove','tables','phone','buzzing','lane','cut','fifth','wheel','pin','hotel','turbo','diesel','exhaust','fan','power','cab','tour','group','second','trailer','double','windows','walkway','solar','panels','desk','stars','gold','congratulations','fivestar','problem','kids','school']);
export const CAPTIONS = []; let g = [];
WORDS.forEach(([w, s, e], i) => { g.push([s, w.replace(/[.,]/g, '').toUpperCase(), KEY.has(plain(w)) ? 1 : 0]); const next = WORDS[i + 1]; if (!next || /[.,]/.test(w) || g.length === 3 || g.reduce((n, x) => n + x[1].length, 0) + (next ? next[0].length : 0) > 15) { CAPTIONS.push({ end: next ? Math.min(next[1], e + .45) : e + 1.2, words: g }); g = []; } });
export const DURATION = WORDS.at(-1)[2] + 1.9;
""")

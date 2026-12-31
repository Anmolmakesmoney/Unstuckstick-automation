# video time (new voice) <-> story time (what the scene is written in). Landings stay on the beat grid.
import json,difflib,re,numpy as np
S=31/3; W=lambda f:[(l.split()[0],float(l.split()[1]),float(l.split()[2])) for l in open(f)]
old,new=W('words_old.txt'),W('words.txt'); SY={'max':'you','he':'you',"he's":"you're",'him':'you','them':'you'}; st=lambda w:w if w in('boats','floats','brakes','friends','engines','lights','walls','windows','rings','pontoons','benches','drifts','tips','seats','slides','starts','begins','wants','drops','comes','hits','blows') else re.sub('s$','',SY.get(w,w))
P=[(0,S)]
for t,i,j,n,_ in [(b.size,b.a,b.b,b.size,0) for b in difflib.SequenceMatcher(None,[st(w[0]) for w in old],[st(w[0]) for w in new],False).get_matching_blocks()]:
    P+=[(new[j+k][1],old[i+k][1]) for k in range(n)]
P=sorted(set(P)); v=np.array([p[0] for p in P]); s=np.array([p[1] for p in P]); print('matched words',len(P)-1,'of',len(new))
L=sorted({round(a+0,3) for a,_ in json.load(open('lands_story.json'))}); runs=[]
for l in L:
    if runs and l-runs[-1][-1]<.55: runs[-1].append(l)
    else: runs.append([l])
A=[(0,S)]
for r in runs:
    f=float(np.interp(r[0],s,v)); a=round(f*3)/3; a=a if abs(a-f)<.09 else round(f*6)/6; A+= [(a,r[0])]+([(a+r[-1]-r[0],r[-1])] if len(r)>1 else [])
KEYS=[('drifts',0),('tips',0),('behind',0),('dodge',0),('buoys',0),('dock',0),('one',0),('weight',0),('sink',0),('hits',0),('rain',0),('wind',0),('packed',0),('barely',0),('brakes',0),('place',0),('button',0),('drops',0),('night',0),('snow',0),('freeze',0),('coat',0),('congratulations',0),('problem',0),('grandma',0),('back',1)]
for w,n in KEYS:
    a=[x[1] for x in new if x[0]==w][n]; b=float(np.interp(a,v,s))
    if all(abs(a-q[0])>.6 for q in A): A.append((a,b))
A=sorted(A); A.append((A[-1][0]+4,A[-1][1]+4)); x=np.array([a[0] for a in A]); y=np.array([a[1] for a in A]); h=np.diff(x); d=np.diff(y)/h
print('slopes',' '.join(f'{a:.1f}:{q:.2f}' for a,q in zip(x,d)))
m=np.empty(len(x)); m[0],m[-1]=d[0],d[-1]; w1,w2=2*h[1:]+h[:-1],h[1:]+2*h[:-1]; m[1:-1]=(w1+w2)/(w1/d[:-1]+w2/d[1:])
G=np.arange(0,97.5,.02); i=np.clip(np.searchsorted(x,G,'right')-1,0,len(h)-1); u=(G-x[i])/h[i]
Y=(1+2*u)*(1-u)**2*y[i]+u*(1-u)**2*h[i]*m[i]+u*u*(3-2*u)*y[i+1]+u*u*(u-1)*h[i]*m[i+1]; assert (np.diff(Y)>0).all()
print('rate min/max',(np.diff(Y)/.02).min().round(2),(np.diff(Y)/.02).max().round(2)); json.dump([round(float(q),4) for q in Y],open('warp.json','w'))
T=re.sub(r'\s+',' ',open('script.txt').read()).split(); assert len(T)==len(new)
rows=[[a,w[1],w[2]] for a,w in zip(T,new)]; key=re.search(r'const KEY = .*?;',open('words.js').read()).group(); cap=open('words.js').read(); cap=cap[cap.index('export const CAPTIONS'):cap.index('export const DURATION')]
open('warp.js','w').write("// made by warp.py: spoken words in video time, and the video -> story time table (0.02 s steps)\nconst WORDS = "+json.dumps(rows)+";\nconst plain = w => w.toLowerCase().replace(/[^a-z']/g, '');\n"+key+"\n"+cap+"export const DURATION = WORDS.at(-1)[2] + 2.2;\nconst Y = "+json.dumps([round(float(q),4) for q in Y])+""";
export const toStory = s => { const q = Math.max(0, Math.min(s * 50, Y.length - 1.001)), i = Math.floor(q); return Y[i] + (Y[i + 1] - Y[i]) * (q - i); };
export const toVideo = t => { let a = 0, b = Y.length - 1; while (b - a > 1) { const m = (a + b) >> 1; Y[m] <= t ? a = m : b = m; } return (a + (t - Y[a]) / (Y[b] - Y[a])) / 50; };
""")

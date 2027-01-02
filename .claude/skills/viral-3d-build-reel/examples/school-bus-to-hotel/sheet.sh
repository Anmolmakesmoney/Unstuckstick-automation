# sheet.sh : one frame per second of the whole video in 4 parallel browsers -> s1.jpg s2.jpg
rm -f out/still_*; for k in 0 1 2 3; do timeout 110 node render.cjs still $(seq -s, $((k)).5 4 121.3) 240 & done; wait
python3 - <<'P'
from PIL import Image,ImageDraw
import glob
F=sorted(glob.glob('out/still_*.jpg'),key=lambda f:float(f[10:-4])); print(len(F))
for q in range(-(-len(F)//42)):
    G=F[q*42:q*42+42]; w,h=212,377; S=Image.new('RGB',(7*w,6*h))
    for i,f in enumerate(G):
        m=Image.open(f).resize((w-3,h-3)); ImageDraw.Draw(m).text((4,3),f[10:-4],fill='yellow'); S.paste(m,(i%7*w,i//7*h))
    S.save(f's{q+1}.jpg',quality=86)
P

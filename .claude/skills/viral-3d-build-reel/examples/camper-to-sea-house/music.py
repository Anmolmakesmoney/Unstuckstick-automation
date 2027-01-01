# python3 music.py SECONDS A|B|C  -> music_full_X.wav : one 20 s song laid out on the 90 BPM grid for the whole video
import subprocess,sys,numpy as np
SR=48000; P=2/3; BAR=4*P; DUR=float(sys.argv[1]); S=sys.argv[2]
m=np.frombuffer(subprocess.run(f'ffmpeg -v error -i snd/{S}.mp3 -ac 2 -ar 48000 -f f32le -'.split(),stdout=subprocess.PIPE).stdout,'<f4').reshape(-1,2).astype(float)
off={'A':-.007,'B':-.012,'C':-.089}.get(S,-.011); NEW=False; F0=0
def seg(b0,n,pad=.03):
    a=int((off+b0*BAR)*SR)-int(pad*SR); L=int(n*BAR*SR)+2*int(pad*SR); x=np.zeros((L,2)); s=max(0,-a); y=m[a+s:a+L]; x[s:s+len(y)]=y
    k=2*int(pad*SR); r=np.sin(np.linspace(0,np.pi/2,k))[:,None]; x[:k]*=r; x[-k:]*=r[::-1]; return x
out=np.zeros((int(DUR*SR)+SR*6,2)); bar=0
if NEW:
    for o,n in [(F0,8)]*5+[(6,4)]:
        x=seg(o,n); a=int(bar*BAR*SR)-int(.03*SR); k=max(0,-a); out[a+k:a+len(x)]+=x[k:]; bar+=n
    x=seg(10 if S!='H' else 2,1.4)[int(.03*SR):]; x*=np.clip((3.6-np.arange(len(x))/SR)/1.5,0,1)[:,None]; a=int(bar*BAR*SR); out[a:a+len(x)]+=x
else:
    for o,n in [(0,4),(0,2),(2,2),(0,4),(1,4),(0,2),(2,2)]*2:
        if bar>=40: break
        n=min(n,40-bar); x=seg(o,n); a=int(bar*BAR*SR)-int(.03*SR); s=max(0,-a); e=min(len(out),a+len(x)); out[a+s:e]+=x[s:e-a]; bar+=n
    x=seg(0,1)[int(.03*SR):]; x*=np.clip((1.4-np.arange(len(x))/SR)/1.2,0,1)[:,None]; a=int(bar*BAR*SR); out[a:a+len(x)]+=x; print('ending at',bar*BAR)
out=out[:int(DUR*SR)]; t=np.arange(len(out))/SR; ramp=lambda a,b:np.clip((t-a)/(b-a),0,1)
dull=np.fft.irfft(np.fft.rfft(out,axis=0)/np.sqrt(1+(np.fft.rfftfreq(len(out),1/SR)/600)**4)[:,None],len(out),axis=0)
g=1-.7*ramp(101.9,102.0)*(1-ramp(103.05,103.1)); out*=g[:,None]   # a breath before the joke
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-',f'music_full_{S}.wav'],input=out.astype('<f4').tobytes())
print(S,'dB per 8s',[round(float(20*np.log10(np.sqrt((out[i:i+8*SR]**2).mean())+1e-9)),1) for i in range(0,len(out),8*SR)])

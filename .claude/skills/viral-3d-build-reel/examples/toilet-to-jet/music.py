import subprocess,json,numpy as np
vid=lambda t:t   # story time -> video time
SR=48000; P=2/3; BAR=4*P; DUR=float(__import__('sys').argv[1])
m=np.frombuffer(subprocess.run('ffmpeg -v error -i ../bussfx/musicC.mp3 -ac 2 -ar 48000 -f f32le -'.split(),stdout=subprocess.PIPE).stdout,'<f4').reshape(-1,2).astype(float)
off=-.089
def seg(b0,n,pad=.03):
    a=int((off+b0*BAR)*SR)-int(pad*SR); L=int(n*BAR*SR)+2*int(pad*SR); x=np.zeros((L,2)); s=max(0,-a); y=m[a+s:a+L]; x[s:s+len(y)]=y
    k=2*int(pad*SR); r=np.sin(np.linspace(0,np.pi/2,k))[:,None]; x[:k]*=r; x[-k:]*=r[::-1]; return x
out=np.zeros((int(DUR*SR)+SR*4,2)); bar=0
for o,n in [(o,2) for o in [0,2,4,0,4,2,0,2,4,2,0,4,2,0,4,2,0]]+[(5,.5)]:
    x=seg(o,n); a=int(bar*BAR*SR)-int(.03*SR); s=max(0,-a); out[a+s:a+len(x)]+=x[s:]; bar+=n
x=m[int((off+7*BAR)*SR)-240:].copy(); bar=34.5; a=int(bar*BAR*SR)-240; x[:240]*=np.linspace(0,1,240)[:,None]; out[a:a+len(x)]+=x; print('ending at',bar*BAR)
out=out[:int(DUR*SR)]; t=np.arange(len(out))/SR; ramp=lambda a,b:np.clip((t-a)/(b-a),0,1)
dull=np.fft.irfft(np.fft.rfft(out,axis=0)/np.sqrt(1+(np.fft.rfftfreq(len(out),1/SR)/700)**4)[:,None],len(out),axis=0)
rain=(ramp(50.3,51.2)*(1-ramp(55.0,55.9)))[:,None]; out=out*(1-.75*rain)+dull*.75*rain   # muffled in the rain, opens when they are dry
g=(1-.88*ramp(80.6,80.66)*(1-ramp(81.32,81.33)))*(1-.7*ramp(84.6,84.7)*(1-ramp(85.98,86.0)))   # breaths before the finished boat and before Grandma
out*=g[:,None]; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','music_full.wav'],input=out.astype('<f4').tobytes())
print('dB per 8s',[round(float(20*np.log10(np.sqrt((out[i:i+8*SR]**2).mean()))),1) for i in range(0,len(out),8*SR)])

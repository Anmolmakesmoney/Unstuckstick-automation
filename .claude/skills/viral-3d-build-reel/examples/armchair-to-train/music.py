import subprocess,json,numpy as np
vid=lambda t:t   # story time -> video time
SR=48000; P=2/3; BAR=4*P; DUR=float(__import__('sys').argv[1])
m=np.frombuffer(subprocess.run('ffmpeg -v error -i snd/musicA.mp3 -ac 2 -ar 48000 -f f32le -'.split(),stdout=subprocess.PIPE).stdout,'<f4').reshape(-1,2).astype(float)
off=.3264-1/3
def seg(b0,n,pad=.03):
    a=int((off+b0*BAR)*SR)-int(pad*SR); L=int(n*BAR*SR)+2*int(pad*SR); x=np.zeros((L,2)); s=max(0,-a); y=m[a+s:a+L]; x[s:s+len(y)]=y
    k=2*int(pad*SR); r=np.sin(np.linspace(0,np.pi/2,k))[:,None]; x[:k]*=r; x[-k:]*=r[::-1]; return x
out=np.zeros((int(DUR*SR)+SR*4,2)); bar=0
for o,n in [(o,2) for o in [0,2,4,0,4,2,0,2,4,2,0,4,2,0,4,2,0,4]]:
    x=seg(o,n); a=int(bar*BAR*SR)-int(.03*SR); s=max(0,-a); out[a+s:a+len(x)]+=x[s:]; bar+=n
x=m[int((off+6*BAR)*SR):].copy(); bar=36; a=int(bar*BAR*SR); x[:480]*=np.linspace(0,1,480)[:,None]; out[a:a+len(x)]+=x; print('ending at',bar*BAR)
out=out[:int(DUR*SR)]; t=np.arange(len(out))/SR; ramp=lambda a,b:np.clip((t-a)/(b-a),0,1)
dull=np.fft.irfft(np.fft.rfft(out,axis=0)/np.sqrt(1+(np.fft.rfftfreq(len(out),1/SR)/700)**4)[:,None],len(out),axis=0)
rain=np.maximum(ramp(32.3,33.2)*(1-ramp(35.6,36.3)),.8*ramp(69,69.8)*(1-ramp(74.1,74.5)))[:,None]; out=out*(1-.75*rain)+dull*.75*rain   # muffled in the rain and at night
g=1-.65*ramp(93.9,94.1)*(1-ramp(95.98,96.0))   # a breath before the joke
out*=g[:,None]; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','music_full.wav'],input=out.astype('<f4').tobytes())
print('dB per 8s',[round(float(20*np.log10(np.sqrt((out[i:i+8*SR]**2).mean()))),1) for i in range(0,len(out),8*SR)])

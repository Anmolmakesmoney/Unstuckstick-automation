# small sounds this reel needs, made from noise and simple tones (no downloads)
import numpy as np, subprocess
SR=48000; R=np.random.default_rng(4)
def band(x,a,b):
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(F/np.sqrt(1+(a/np.maximum(f,1))**6)/np.sqrt(1+(f/b)**6),len(x))
def save(n,x): 
    x=x/np.abs(x).max()*.8; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','160k',f'snd/{n}.mp3'],input=x.astype('<f4').tobytes(),check=True)
T=lambda d:np.arange(int(d*SR))/SR
# snore: one breath in (rasp) and out (soft whistle), 1.428 s like the picture
t=T(1.428); p=t/1.428; rate=34+10*np.sin(np.pi*p*2); ph=np.cumsum(rate)/SR; fl=np.maximum(0,np.sin(2*np.pi*ph))**3
i=np.clip(p/.1,0,1)*np.clip((.52-p)/.1,0,1); o=np.clip((p-.58)/.12,0,1)*np.clip((1-p)/.18,0,1)
n=R.standard_normal(len(t)); x=band(n,110,520)*fl*i*3+band(n,500,1100)*fl*i*.8+band(n,350,900)*o*.45; save('snore',np.tile(x,5))
# drill: motor whirr that loads up, with gear rattle
t=T(.62); e=np.clip(t/.05,0,1)*np.clip((.62-t)/.12,0,1); f=150+70*np.clip(t/.12,0,1)-35*np.clip((t-.3)/.2,0,1); ph=2*np.pi*np.cumsum(f)/SR
x=sum(np.sin(k*ph+k)/k for k in range(1,9))*.5+band(R.standard_normal(len(t)),900,3200)*(.5+.5*np.sin(ph*2))*.9; save('drill',band(x,120,3400)*e)
# phone on a wooden table: two short buzzes
t=T(.42); g=((t<.16)|((t>.22)&(t<.4)))*1.; g=band(g,0.01,60) if False else np.convolve(g,np.ones(480)/480,'same'); ph=2*np.pi*172*t; x=(np.sign(np.sin(ph))*.4+np.sin(ph)+.5*np.sin(3*ph))*g+band(R.standard_normal(len(t)),300,1500)*g*(np.sin(ph)>.6)*.8; save('buzz',band(x,90,1800))
# welding: crackle over a hum
t=T(4); c=np.zeros(len(t)); idx=R.integers(0,len(t),1500); c[idx]=R.standard_normal(1500)*R.random(1500)**3*6; x=band(c,700,5000)*3+band(R.standard_normal(len(t)),1500,4500)*.12+.1*np.sin(2*np.pi*100*t); save('weld',x)
# ratchet click of a floor jack + groan
t=T(.34); x=np.zeros(len(t)); 
for k in range(5): 
    a=int((.02+k*.05)*SR); L=int(.02*SR); x[a:a+L]+=R.standard_normal(L)*np.exp(-np.arange(L)/(.003*SR))
x=band(x,500,2600)+.25*band(R.standard_normal(len(t)),120,420)*np.sin(np.pi*t/.34); save('ratchet',x)
# turbo whistle + rush of air
t=T(6.2); f=500+900*np.clip(t/2.4,0,1)**.7; ph=2*np.pi*np.cumsum(f)/SR; x=.18*np.sin(ph)+.06*np.sin(2.01*ph)+band(R.standard_normal(len(t)),400,2200)*(.25+.5*np.clip(t/3,0,1)); save('turbo',x*np.clip(t/.5,0,1))

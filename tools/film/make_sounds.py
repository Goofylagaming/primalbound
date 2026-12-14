import numpy as np, wave, sys, os
SR=44100
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
rng=np.random.default_rng(7)
def save(name,x):
    x=np.clip(x,-1,1); d=(x*32000).astype(np.int16)
    with wave.open(os.path.join(out,name),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes())
def env(n,a,r):
    e=np.ones(n); A=int(a*SR); R=int(r*SR)
    e[:A]=np.linspace(0,1,A); e[-R:]=np.linspace(1,0,R); return e
# herd call: low hollow two-note honk with breathy formant, like a horn through a big nasal crest
def call(f0,f1,dur,seed):
    n=int(dur*SR); t=np.arange(n)/SR
    f=np.interp(t,[0,dur*0.35,dur],[f0,f1,f1*0.92])
    ph=2*np.pi*np.cumsum(f)/SR
    vib=1+0.02*np.sin(2*np.pi*5.5*t)
    s=np.sin(ph*vib)+0.5*np.sin(2*ph*vib)+0.25*np.sin(3*ph)+0.12*np.sin(5*ph)
    noise=np.random.default_rng(seed).normal(0,1,n)
    # crude resonance by smoothing noise
    k=np.ones(40)/40; breath=np.convolve(noise,k,'same')*0.6
    return (s*0.32+breath*0.12)*env(n,0.08,dur*0.45)
save('herd_call_a.wav',call(118,96,1.6,1))
save('herd_call_b.wav',call(132,104,1.3,2))
save('herd_call_far.wav',np.convolve(call(110,90,1.8,3),np.ones(60)/60,'same')*0.6)
# wind: long low noise bed with slow swells, loopable 8s
n=8*SR; t=np.arange(n)/SR
w=rng.normal(0,1,n)
for _ in range(3): w=np.convolve(w,np.ones(25)/25,'same')
sw=0.6+0.4*np.sin(2*np.pi*t/8)**2
w=w/np.abs(w).max()*0.45*sw
fade=int(0.5*SR); w[:fade]*=np.linspace(0,1,fade); w[-fade:]*=np.linspace(1,0,fade)
save('wind_loop.wav',w)
# pencil scratch: short bursts of filtered noise
def scratch(dur,seed):
    n=int(dur*SR); x=np.random.default_rng(seed).normal(0,1,n)
    x=x-np.convolve(x,np.ones(6)/6,'same')
    am=(np.abs(np.sin(2*np.pi*9*np.arange(n)/SR))**0.5)
    return x*0.18*am*env(n,0.02,0.05)
save('pencil_scratch.wav',scratch(1.2,5))
save('pencil_circle.wav',scratch(2.2,6))
# sting: soft low drone with dissonant upper partial for the moss reveal
n=int(5*SR); t=np.arange(n)/SR
s=0.35*np.sin(2*np.pi*55*t)+0.2*np.sin(2*np.pi*82.4*t)+0.08*np.sin(2*np.pi*233*t+0.3*np.sin(2*np.pi*0.7*t))
save('reveal_sting.wav',s*env(n,1.2,2.5))
# paper slide
n=int(0.7*SR); x=rng.normal(0,1,n); x=np.convolve(x,np.ones(12)/12,'same')
save('paper_slide.wav',x*0.5*env(n,0.05,0.4))
print("ok")

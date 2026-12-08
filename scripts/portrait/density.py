import numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); S=sys.argv[1]
from common import *
a=np.fromfile(f'{S}/img.rgb',dtype=np.uint8).reshape(H,W,3).astype(np.float32)
fg=np.load(f'{S}/fg.npy'); L=np.load(f'{S}/L.npy')
r,g,b=a[...,0],a[...,1],a[...,2]
mx=a.max(2); mn=a.min(2); sat=(mx-mn)/np.maximum(mx,1)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)

warm=(sat>0.25)&(r>g*1.1)
# neck and the V of the chest, between the collar flaps
vneck=(yy>=690)&(np.abs(xx-462)< np.interp(yy,[690,760,880,1000,1100,1200],[150,150,95,70,40,10]))
head=fg&((yy<720)|(vneck&warm))
# smooth the head region a little so it has no speckle at the collar
hb=box(head.astype(np.float32),2)>0.5
head=fg&(((yy<720))|hb&vneck)
shirt=fg&~head
teal=(g>r*1.05)&(L>55)
pink=(r>70)&(L>110)&(sat<0.45)
lines=shirt&(teal|pink)
# the gold chain: a thin line brighter than the skin around it
tophat=L-blur(L,4,2)
chain=head&vneck&(yy>930)&(yy<1010)&(tophat>14)&(r>100)

dbg=dist_to(~fg,30)
rim=np.exp(-((dbg-2)/3.5)**2)*fg

Lb=blur(L,1,2)
gy=np.zeros_like(Lb); gx=np.zeros_like(Lb)
gy[1:-1]=Lb[2:]-Lb[:-2]; gx[:,1:-1]=Lb[:,2:]-Lb[:,:-2]
edge=np.clip(np.sqrt(gx*gx+gy*gy)/30,0,1)
m1=box(L,2); m2=box(L*L,2); tex=np.clip(np.sqrt(np.maximum(m2-m1*m1,0))/14,0,1)

# tone: lift the shadow side a little (partial lighting equalisation), then sharpen local
# contrast so the features (eyes, nose, lips, brows) stand out at particle resolution
skinm=(head&(sat>0.25)&(r>g*1.1)&(L>30)).astype(np.float32)
base=blur(L*skinm,24,3)/np.maximum(blur(skinm,24,3),1e-3)
eqL=np.where(blur(skinm,24,3)>0.05,L/np.maximum(base,20)*95,L)
Lt=0.6*L+0.4*eqL
Lt=Lt+1.3*(Lt-blur(Lt,5,3))
t=np.clip((Lt-12)/(200-12),0,1)
dark=np.clip((40-L)/30,0,1)  # hair and deep shadow
D=np.zeros((H,W),np.float32); B=np.zeros((H,W),np.float32)
# the neck: below the jawline, and the band just inside it. It sits in the jaw's shadow, so
# give it a floor of particles, or it reads as a hole once the head turns
neck=head&(yy>=640)&((np.abs(xx-462)>jaw_halfwidth(yy)-25)|(yy>=795))
necksoft=blur(neck.astype(np.float32),6,2)*head
dh=0.003+0.85*t**1.5+0.08*edge*(1-dark)+0.02*tex*dark+0.06*necksoft
D=np.where(head,dh,D); B=np.where(head,0.15+0.85*t**0.8,B)
D=np.where(shirt,0.005,D); B=np.where(shirt,0.1,B)
lt=np.clip((L-50)/150,0,1)
D=np.where(lines,0.32+0.3*lt,D); B=np.where(lines,0.5+0.45*lt,B)
D=np.where(chain,0.75,D); B=np.where(chain,1.0,B)
D=np.maximum(D,0.5*rim*np.where(yy<1000,1,0.6)); B=np.where(rim>0.5,np.maximum(B,0.75),B)
sp=(xx-776)**2+(yy-1079)**2<34**2
D=np.where(sp&fg,0.005,D); B=np.where(sp,0.1,B)
rr=np.sqrt(((xx-460)/500)**2+(np.maximum(yy-700,0)/390)**2)
vig=np.clip((1-rr)/0.35,0,1)**1.5
D*=vig*fg
np.save(f'{S}/D.npy',D); np.save(f'{S}/B.npy',B)
np.save(f'{S}/head.npy',head); np.save(f'{S}/neck.npy',necksoft); np.save(f'{S}/dbg.npy',dbg)
pv=np.stack([D*255*1.5]*3,-1).clip(0,255)
pv[chain]=[255,180,0]
save_png(pv,f'{S}/density.png',448)
print('sum D',D.sum(), 'chain px',chain.sum())

import numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); S=sys.argv[1]
from common import *
a=np.fromfile(f'{S}/img.rgb',dtype=np.uint8).reshape(H,W,3).astype(np.float32)
fg=np.load(f'{S}/fg.npy'); L=np.load(f'{S}/L.npy'); head=np.load(f'{S}/head.npy')
r,g=a[...,0],a[...,1]; mx=a.max(2); mn=a.min(2); sat=(mx-mn)/np.maximum(mx,1)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
warm=(head&(sat>0.25)&(r>g*1.1)&(L>25)).astype(np.float32)

# the hairline, column by column: where the skin starts below the afro
wb=box(warm,6)
hl=np.full(W,9999.0)
for x in range(255,670):
    col=wb[250:640,x]
    k=np.argmax(col>0.5)
    if col[k]>0.5: hl[x]=250+k
# smooth it, and hold the sides down at the sideburns
xs=np.arange(W)
ok=hl<9999
hl=np.interp(xs,xs[ok],hl[ok])
hl=np.convolve(np.pad(hl,15,mode='edge'),np.ones(31)/31,mode='same')[15:-15]
print('hairline at x=300,460,620:',hl[300].round(),hl[460].round(),hl[620].round())

def gauss(cx,cy,sx,sy): return np.exp(-(((xx-cx)/sx)**2+((yy-cy)/sy)**2)/2)

# face: rounded across, fairly upright top to bottom. Its outline keeps much the same depth
# from the cheek down to the jaw angle; a face that thins out toward the jaw would dent
# inward there as the head turns
FX,FY,RX,RY,ZF=460,520,212,265,190
q=np.abs((xx-FX)/RX)**2.2+np.abs((yy-FY)/RY)**4
zface=ZF*np.clip(1-q,0,1)**(1/2.5)
# features
t=np.clip((yy-470)/120,0,1)                       # bridge to tip
nose=(15+45*t**1.5)*np.exp(-((xx-462)/(16+14*t))**2/2)*((yy>440)&(yy<615))*np.clip((615-yy)/20,0,1)
nose+=24*gauss(418,592,22,18)+24*gauss(506,592,22,18)
zface+=nose
zface-=20*gauss(375,494,40,22)+20*gauss(553,494,40,22)   # eye sockets
zface+=8*gauss(372,455,50,14)+8*gauss(556,455,50,14)     # brows
zface+=18*gauss(460,668,58,24)                            # lips
zface+=12*gauss(460,752,48,26)                            # chin
zface+=8*gauss(335,575,45,45)+8*gauss(590,575,45,45)      # cheekbones

# afro: a big rounded mass, flattened at the front
AX,AY,AZ0,RAX,RAY,RAZ=458,385,-40,290,272,232
qa=((xx-AX)/RAX)**2+((yy-AY)/RAY)**2
zhair=AZ0+RAZ*np.sqrt(np.clip(1-qa,0,1))
# neck, then the torso with the shoulders falling back
zneck=10+60*np.sqrt(np.clip(1-((xx-462)/155)**2,0,1))
ztorso=-70+150*np.sqrt(np.clip(1-((xx-462)/540)**2,0,1))
ztorso+=np.clip((yy-760)/200,0,1)*10   # chest comes forward a little lower down

# who is where
inface=(((xx-460)/215)**2+((yy-540)/262)**2<1)&(yy>=hl[None,:].repeat(H,0)-4)
wf=blur(inface.astype(np.float32),5,3)
hairish=head&(yy<720)
neckish=head&(yy>=640)
z=np.where(hairish,wf*zface+(1-wf)*zhair,0)
# below the cheeks the face gives way to the neck, and lower down the chest skin sits on the torso
zskin_low=np.where(yy<860,zneck,np.maximum(zneck,ztorso-15))
low=head&(yy>=600)
z=np.where(low,np.maximum(wf*zface,blur(zskin_low,6,2)),z)
# below the jawline, from the jaw angle round to the chin, is neck: it sits back at the
# neck's depth, under the jaw, instead of carrying the face's depth down to the collar
outside=np.abs(xx-462)-jaw_halfwidth(yy)
under=np.clip(outside/25,0,1)*np.clip((yy-690)/20,0,1)
under=np.where(yy>=795,np.clip((yy-795)/20+np.clip(outside/25,0,1),0,1),under)
z=np.where(head&(yy>=690),z*(1-under)+blur(zskin_low,6,2)*under,z)
# soften where the jaw meets the neck, so turning stretches nothing into a gap
jawband=blur((head&(yy>=680)&(yy<=830)).astype(np.float32),10,2)
z=np.where(head,z*(1-jawband)+blur(np.where(head,z,0),8,2)/np.maximum(blur(head.astype(np.float32),8,2),1e-3)*jawband,z)
shirt=fg&~head
collar=gauss(462,800,120,60)*14
z=np.where(shirt,ztorso+collar,z)
z=blur(np.where(fg,z,0),3,2)/np.maximum(blur(fg.astype(np.float32),3,2),1e-3)
z=np.where(fg,z,0)
np.save(f'{S}/Z.npy',z.astype(np.float32))
print('z range',z[fg].min().round(),z[fg].max().round())
v=np.clip((z+80)/360*255,0,255)
save_png(np.stack([v]*3,-1),f'{S}/depth.png',448)

# The photo sees the sides of the neck edge on, so they get few particles per unit of real
# surface, and look empty once the head turns. Scale the density there by the surface's
# true area per pixel, sqrt(1 + slope^2): on the neck only (on the cheeks it reads as
# swelling), and not on the silhouette's rim.
D=np.load(f'{S}/D.npy'); skin=np.load(f'{S}/neck.npy'); dbg=np.load(f'{S}/dbg.npy')
zs=blur(z,4,2)
gy=np.zeros_like(zs); gx=np.zeros_like(zs)
gy[1:-1]=(zs[2:]-zs[:-2])/2; gx[:,1:-1]=(zs[:,2:]-zs[:,:-2])/2
area=np.clip(np.sqrt(1+gx*gx+gy*gy),1,2.2)
f=1+(area-1)*np.clip(skin,0,1)*np.clip((dbg-5)/6,0,1)
D=np.minimum(D*f,0.95)
np.save(f'{S}/D.npy',D)
pv=np.stack([D*255*1.5]*3,-1).clip(0,255)
save_png(pv,f'{S}/density_area.png',448)
print('area boost: mean on neck %.2f, max %.2f'%(f[skin>0.5].mean(),f.max()))

import numpy as np, sys, os, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); S=sys.argv[1]
from common import *
N=int(sys.argv[2]); ITERS=int(sys.argv[3]); tag=sys.argv[4]
rng=np.random.default_rng(7)
D=down(np.load(f'{S}/D.npy'),2)   # 600 x 448
h,w=D.shape
yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
# initial points: drawn in proportion to density
cdf=np.cumsum(D.ravel()); idx=np.searchsorted(cdf,rng.random(N)*cdf[-1])
py=(idx//w)+rng.random(N); px=(idx%w)+rng.random(N)

def voronoi(px,py):
    # jump flooding: nearest seed index for every pixel
    lab=-np.ones((h,w),np.int32)
    iy=np.clip(py.astype(int),0,h-1); ix=np.clip(px.astype(int),0,w-1)
    lab[iy,ix]=np.arange(len(px))
    k=(1<<int(np.ceil(np.log2(max(h,w)))))//2
    steps=[]
    while k>=1: steps.append(k); k//=2
    steps+= [2,1]
    for k in steps:
        best=lab.copy()
        bd=np.where(best>=0,(px[best]-xx-0.5)**2+(py[best]-yy-0.5)**2,np.inf)
        for dy in (-k,0,k):
            for dx in (-k,0,k):
                if dx==0 and dy==0: continue
                if abs(dx)>=w or abs(dy)>=h: continue
                sh=np.full((h,w),-1,np.int32)
                ys=slice(max(dy,0),h+min(dy,0)); yd=slice(max(-dy,0),h+min(-dy,0))
                xs=slice(max(dx,0),w+min(dx,0)); xd=slice(max(-dx,0),w+min(-dx,0))
                sh[yd,xd]=lab[ys,xs]
                d=np.where(sh>=0,(px[sh]-xx-0.5)**2+(py[sh]-yy-0.5)**2,np.inf)
                better=d<bd
                best=np.where(better,sh,best); bd=np.where(better,d,bd)
        lab=best
    return lab
t0=time.time()
Dw=D**2  # a centroidal Voronoi tessellation spaces points by sqrt(weight), so square it
for it in range(ITERS):
    lab=voronoi(px,py).ravel()
    wsum=np.bincount(lab,weights=Dw.ravel(),minlength=N)
    cx=np.bincount(lab,weights=(Dw*(xx+0.5)).ravel(),minlength=N)
    cy=np.bincount(lab,weights=(Dw*(yy+0.5)).ravel(),minlength=N)
    ok=wsum>1e-6
    px=np.where(ok,cx/np.maximum(wsum,1e-9),px); py=np.where(ok,cy/np.maximum(wsum,1e-9),py)
print('lloyd',ITERS,'iters',round(time.time()-t0,1),'s')
np.save(f'{S}/pts_{tag}.npy',np.stack([px,py],1))
# preview at 448x600, 1.6px squares
Bm=down(np.load(f'{S}/B.npy'),2)
bb=Bm[np.clip(py.astype(int),0,h-1),np.clip(px.astype(int),0,w-1)]
img=np.zeros((h*2,w*2,3),np.float32); img[:]=[11,13,15]
cols=np.array([[75,122,147],[111,211,255],[159,220,255],[234,247,255]],np.float32)
ci=np.clip((bb*4).astype(int),0,3)
for i in range(N):
    X=int(px[i]*2); Y=int(py[i]*2)
    img[Y:Y+3,X:X+3]=cols[ci[i]]
save_png(img,f'{S}/stipple_{tag}.png',448)
save_png(img[280:840,240:690],f'{S}/face_{tag}.png',500)

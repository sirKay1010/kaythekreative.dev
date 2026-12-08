import numpy as np, sys, os
S=sys.argv[1]
a=np.fromfile(f'{S}/img.rgb',dtype=np.uint8).reshape(1200,896,3).astype(np.float32)
H,W=a.shape[:2]
L=a@np.array([0.299,0.587,0.114],dtype=np.float32)
mx=a.max(2); mn=a.min(2)
sat=(mx-mn)/np.maximum(mx,1)

def box(img,r):
    # mean over (2r+1)^2 window via cumulative sums, edge padded
    p=np.pad(img,r+1,mode='edge').astype(np.float64)
    c=p.cumsum(0).cumsum(1)
    k=2*r+1
    s=c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k]
    return (s/(k*k))[:H,:W].astype(np.float32)

m1=box(L,2); m2=box(L*L,2)
std=np.sqrt(np.maximum(m2-m1*m1,0))
cand=(std<2.2)&(sat<0.12)&(L>21)
# grow from the top and the side borders (the bottom is shirt)
m=np.zeros_like(cand)
m[0,:]=cand[0,:]; m[:,0]=cand[:,0]; m[:,-1]=cand[:,-1]
for it in range(3000):
    g=m.copy()
    g[1:]|=m[:-1]; g[:-1]|=m[1:]; g[:,1:]|=m[:,:-1]; g[:,:-1]|=m[:,1:]
    g&=cand
    if (g==m).all(): break
    m=g
print('iters',it,'bg frac',m.mean())
bg=m
# close small gaps in the background (fuzzy hair edge pixels with a bit of texture):
# a pixel is bg if most of its 7x7 neighbourhood is bg and it is not dark hair
frac=box(bg.astype(np.float32),3)
bg2=bg|((frac>0.55)&(L>20)&(sat<0.15))
fg=~bg2
# keep fg connected to the bottom centre (the subject), fill holes
seed=np.zeros_like(fg); seed[-1,300:600]=True; seed&=fg
s=seed
for it in range(4000):
    g=s.copy()
    g[1:]|=s[:-1]; g[:-1]|=s[1:]; g[:,1:]|=s[:,:-1]; g[:,:-1]|=s[:,1:]
    g&=fg
    if (g==s).all(): break
    s=g
fg=s
# holes: anything not reachable from the border through non-fg is fg
out=np.zeros_like(fg); out[0,:]=~fg[0,:]; out[:,0]=~fg[:,0]; out[:,-1]=~fg[:,-1]
for it in range(4000):
    g=out.copy()
    g[1:]|=out[:-1]; g[:-1]|=out[1:]; g[:,1:]|=out[:,:-1]; g[:,:-1]|=out[:,1:]
    g&=~fg
    if (g==out).all(): break
    out=g
fg=~out
print('fg frac',fg.mean())
np.save(f'{S}/fg.npy',fg)
np.save(f'{S}/L.npy',L)
# preview: subject over magenta
pv=a.copy(); pv[~fg]=[255,0,255]
pv[::1].astype(np.uint8).tofile(f'{S}/mask_preview.rgb')

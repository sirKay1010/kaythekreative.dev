import numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); S=sys.argv[1]
from common import *
# The portrait for paper (light mode). The usual set is stippled by light (dense where the light
# catches), which reads as a photo in light on a dark ground but as a negative in ink on paper.
# This puts the ink where the photo is dark instead: the afro, the shadow side, the eyes, the
# features, with a pen line round the silhouette, as a stipple drawing would.
#
# It needs no photo: it reads the light set (public/kay/kay-10000.bin), rebuilds from it the
# light (how dense the points are), the outline and the depth, and leaves D.npy (ink), B.npy
# and Z.npy in the work folder for stipple.py and pack.py, as density.py and depth.py would.
#   python3 ink.py <work> <kay-10000.bin>
src=sys.argv[2]
raw=open(src,'rb').read()
head=np.frombuffer(raw[:32],'<f4'); n=int(head[0]); x0,x1,y0,y1,z0,z1=head[1:7]
w=np.frombuffer(raw[32:32+4*n],'<u4')
dq=lambda v,bits,lo,hi: lo+(v&((1<<bits)-1))/((1<<bits)-1)*(hi-lo)
x=dq(w,11,x0,x1); y=dq(w>>11,11,y0,y1); z=dq(w>>22,7,z0,z1); b=(w>>29)/7
CX,CY,CZ,U=460,600,40,520  # as in pack.py
px=x*U+CX; py=y*U+CY; pz=z*U+CZ
h,w_=H//2,W//2  # work at half size, 600 x 448
ix=np.clip((px/2).astype(int),0,w_-1); iy=np.clip((py/2).astype(int),0,h-1)
def splat(v):
    g=np.zeros((h,w_),np.float32); np.add.at(g,(iy,ix),v); return g
cnt=splat(np.ones(n,np.float32))
# light: how close together the points sit (the light set's density is the photo's light)
L=blur(cnt,3)
# the outline: where points are, closed and with the holes filled (a flood from the edges)
near=blur(cnt,5)>0.02
solid=blur(near.astype(np.float32),4)>0.5
out=np.zeros_like(solid); out[0,:]=~solid[0,:]; out[-1,:]=~solid[-1,:]; out[:,0]=~solid[:,0]; out[:,-1]=~solid[:,-1]
for _ in range(400):
    grown=out.copy()
    grown[1:,:]|=out[:-1,:]; grown[:-1,:]|=out[1:,:]; grown[:,1:]|=out[:,:-1]; grown[:,:-1]|=out[:,1:]
    grown&=~solid
    if (grown==out).all(): break
    out=grown
mask=~out
# the light, 0 to 1 inside the figure; its top few percent count as full light
inside=L[mask]; Ln=np.clip(L/np.percentile(inside,96),0,1)
Ln=blur(Ln,2,2)
# ink where it's dark, with the features' local contrast lifted so the eyes, nose and mouth read
ink=np.clip((1-Ln)+0.7*(blur(Ln,12,2)-Ln),0,1)**0.95
# a pen line round the silhouette, thin and firm
edge=blur(mask.astype(np.float32),2,2); line=np.clip(1-np.abs(edge-0.5)*3.2,0,1)
# a bust: below the neck the figure fades out, as a stipple drawing would, rather than carry the
# light set's shirt lines (rows in half-size pixels: full to 400, gone by 485)
fade=np.clip((485-np.arange(h,dtype=np.float32))/85,0,1)[:,None]
D=(np.where(mask,0.06+0.94*ink,0)+line*0.85)*fade
D=np.clip(D,0,1)*blur(mask.astype(np.float32),1,2)  # soften the edge by a pixel
# depth: the light set's depth, spread to fill the figure (wider where points are sparse)
zs=splat(pz.astype(np.float32)); Z=np.zeros_like(L)
for r in (2,5,10,20):
    c=blur(cnt,r,2); zz=blur(zs,r,2)
    fill=(Z==0)&(c>1e-3); Z[fill]=zz[fill]/c[fill]
Z[Z==0]=CZ
up=lambda a: np.repeat(np.repeat(a,2,0),2,1)[:H,:W]
np.save(f'{S}/D.npy',up(D).astype(np.float32))
np.save(f'{S}/Z.npy',up(Z).astype(np.float32))
# "brightness" in the ink set is how dark the ink is: the client draws the darkest ink for 1
np.save(f'{S}/B.npy',up(np.clip(ink*0.9+line*0.6,0,1)*np.where(mask,1,0)).astype(np.float32))
img=np.full((h,w_,3),[237,240,242],np.float32); img[...]-=(D[...,None]*np.array([237,207,179]))
save_png(np.clip(img,0,255),f'{S}/ink.png',448)
print('ink: points read',n,'figure px',int(mask.sum()))

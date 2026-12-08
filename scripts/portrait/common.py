import os
import numpy as np
H,W=1200,896
def box(img,r):
    h,w=img.shape
    p=np.pad(img,r+1,mode='edge').astype(np.float64)
    c=p.cumsum(0).cumsum(1)
    k=2*r+1
    s=c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k]
    return (s/(k*k))[:h,:w].astype(np.float32)
def blur(img,r,n=3):
    for _ in range(n): img=box(img,r)
    return img
def down(img,f):
    h,w=img.shape; h2,w2=h//f,w//f
    return img[:h2*f,:w2*f].reshape(h2,f,w2,f).mean((1,3))
def dist_to(mask,maxd=40):
    # chamfer distance (in px) from every pixel to the nearest True pixel
    INF=1e6
    d=np.where(mask,0.0,INF).astype(np.float32)
    h,w=d.shape
    for _ in range(2):
        for y in range(1,h): d[y]=np.minimum(d[y],d[y-1]+1)
        for y in range(h-2,-1,-1): d[y]=np.minimum(d[y],d[y+1]+1)
        for x in range(1,w): d[:,x]=np.minimum(d[:,x],d[:,x-1]+1)
        for x in range(w-2,-1,-1): d[:,x]=np.minimum(d[:,x],d[:,x+1]+1)
    return np.minimum(d,maxd)
def save_png(rgb,path,width=None):
    import subprocess
    h,w,_=rgb.shape
    raw=path+'.rgb'; rgb.astype(np.uint8).tofile(raw)
    rs=f".resize({width})" if width else ""
    subprocess.run(['node','-e',f"require('sharp')(require('fs').readFileSync('{raw}'),{{raw:{{width:{w},height:{h},channels:3}}}}){rs}.png().toFile('{path}').then(()=>0)"],cwd=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'),check=True)
    os.remove(raw)

# The jawline on Kay's photo: the face's half width about x=462, row by row. Above y=700
# the jaw is the silhouette; below it the jaw sits inside the neck and narrows to the chin.
# depth.py uses it from the jaw angle (y=690) down; density.py for the neck's fill.
JAW_Y=[520,600,660,700,740,770,795]
JAW_HW=[212,182,170,150,115,70,0]
def jaw_halfwidth(y): return np.interp(y,JAW_Y,JAW_HW)

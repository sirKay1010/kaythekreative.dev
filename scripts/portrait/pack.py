import numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); S=sys.argv[1]
from common import *
out=sys.argv[2]
Z=np.load(f'{S}/Z.npy'); Bm=np.load(f'{S}/B.npy')
CX,CY,CZ,U=460,600,40,520  # pivot and unit, in source pixels
for tag in ['d9k','d4k']:
    P=np.load(f'{S}/pts_{tag}.npy')*2
    rng=np.random.default_rng(3); P=P[rng.permutation(len(P))]
    ix=np.clip(P[:,0].astype(int),0,W-1); iy=np.clip(P[:,1].astype(int),0,H-1)
    x=(P[:,0]-CX)/U; y=(P[:,1]-CY)/U; z=(Z[iy,ix]-CZ)/U; b=Bm[iy,ix]
    r=[x.min(),x.max(),y.min(),y.max(),z.min(),z.max()]
    q=lambda v,lo,hi,bits: np.round((v-lo)/(hi-lo)*((1<<bits)-1)).astype(np.uint32)
    word=q(x,r[0],r[1],11)|(q(y,r[2],r[3],11)<<11)|(q(z,r[4],r[5],7)<<22)|(np.round(np.clip(b,0,1)*7).astype(np.uint32)<<29)
    head=np.array([len(P)]+r+[0],dtype=np.float32)
    name=f'{out}/kay-{len(P)}.bin'
    with open(name,'wb') as f: f.write(head.tobytes()); f.write(word.astype('<u4').tobytes())
    print(name,len(P),'bytes',32+4*len(P),'ranges',np.round(r,3))

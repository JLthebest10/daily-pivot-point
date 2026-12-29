# Costura a bermuda em volta do corpo: tecido folgado que cai reto a partir do quadril (não acompanha os glúteos).
import numpy as np,homem as h,scipy.ndimage as nd,scipy.sparse as sp
from scipy.spatial import cKDTree,ConvexHull
from skimage.measure import marching_cubes
from skimage.draw import polygon2mask
P=h.P0.astype(float);V=.004;CINT,BAINHA,CAV=1.048,.622,.838
d=np.array([str(h.nomes[i]) for i in h.W0.argmax(1)]);ok=~np.array([any(q in x for q in('arm','hand','index','middle','ring','pinky','thumb','clav')) for x in d])
o=np.array([-.32,-.26,BAINHA-.04]);n=(np.array([.32,.26,CINT+.03])-o)/V;n=n.astype(int)+1
def casco(q):
    p=q[ConvexHull(q).vertices];return p
def fatia(z,lado=0):
    s=ok&(np.abs(P[:,2]-z)<.007)
    if lado: s&=P[:,0]*lado>0
    return P[s][:,:2]
yy,xx=np.meshgrid(np.arange(n[1])*V+o[1],np.arange(n[0])*V+o[0])
def cheio(p,f):  # casco convexo folgado em f metros
    p=(casco(p)-o[:2])/V;m=polygon2mask((n[0],n[1]),p);return nd.distance_transform_edt(~m)*V<=f
G=np.zeros(n,bool);ant={}
for k in range(n[2]-1,-1,-1):
    z=o[2]+k*V
    folga=np.interp(z,[BAINHA,.75,.92,1.0,CINT],[.012,.012,.010,.008,.005])
    if z>CAV:
        m=cheio(fatia(z),folga)
        if 0 in ant: m|=nd.distance_transform_edt(ant[0])*V>(.0009 if z<.93 else .003)   # o tecido cai do ponto mais largo
        ant[0]=m;G[:,:,k]=m
    else:
        for s in(1,-1):
            m=cheio(fatia(z,s),folga);a=ant.get(s,ant[0]&(xx*s>0));dentro=np.clip((CAV-z)/.05,0,1)*.012
            cx=fatia(z,s)[:,0].mean()*s;e_=nd.distance_transform_edt(a)*V;m|=(e_>.0017)&(xx*s>cx)|(e_>.0075)&(xx*s<=cx);q=np.argwhere(m);p=q[ConvexHull(q).vertices] if z<CAV-.03 else None;m=polygon2mask((n[0],n[1]),p)|m if p is not None else m;m&=xx*s>dentro+.001;ant[s]=m;G[:,:,k]|=m
F=nd.gaussian_filter(G.astype(np.float32),(1.6,1.6,2.6));v_,f_,_,_=marching_cubes(F,.5);v_=v_*V+o
# corta cintura e bainhas retas
import bpy,bmesh
bm=bmesh.new();vs=[bm.verts.new(x) for x in v_]
for f in f_: bm.faces.new([vs[i] for i in f])
for z,no in((CINT,(0,0,1)),(BAINHA,(0,0,-1))): bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,z),plane_no=no,clear_outer=True)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0009)
me=bpy.data.meshes.new('b');bm.to_mesh(me);bm.verts.ensure_lookup_table()
B=np.array([x.co for x in me.vertices]);T=[list(p.vertices) for p in me.polygons];E=np.array([list(e.vertices) for e in me.edges]);ori=np.array([p.normal for p in me.polygons]);
c=np.array([B[t].mean(0) for t in T]);fora=np.sign(((c-np.array([0,-.02,.9]))*ori)[:,1].sum())
if fora<0: T=[t[::-1] for t in T]
A=sp.csr_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(B),)*2);A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
borda=np.bincount(np.concatenate([[t[i] for i in range(len(t))] for t in T]),minlength=len(B))<5
livre=(B[:,2]<CINT-.003)&(B[:,2]>BAINHA+.003)
for _ in range(12): B[livre]+=.5*((A@B)-B)[livre]
# pesos: média do corpo por perto, espalhada pelo tecido (o quadril mexe como uma peça só)
ix=np.where(ok&(P[:,2]>.5)&(P[:,2]<1.2))[0];D,j=cKDTree(P[ix]).query(B,24);w=1/(D+.01)**2
lado=np.sign(B[:,0])[:,None]*np.sign(P[ix][j][:,:,0]);w*=np.where((B[:,2]<CAV)[:,None]&(lado<0),0,1);w/=w.sum(1,keepdims=True)
W=np.einsum('ij,ijk->ik',w,h.WB[ix][j])
for a in('_l','_r'):
    for c_ in('calf','foot','ball'): i_=h.IB[(c_+a,0)];W[:,h.IB[('thigh'+a,h.K-1)]]+=W[:,i_];W[:,i_]=0
for _ in range(45): W=W+.5*(A@W-W)
W/=W.sum(1,keepdims=True)
np.savez_compressed('bermuda.npz',P=B.astype(np.float32),T=np.array([list(t)+[t[-1]]*(4-len(t)) for t in T if len(t)<=4]),E=E,W=W.astype(np.float32),cint=CINT,bainha=BAINHA)
print('bermuda',B.shape,len(T),max(len(t) for t in T),B.min(0),B.max(0))

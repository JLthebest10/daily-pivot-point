# Mede, em mm, quanto os aparelhos entram no corpo (fora as mãos) e o corpo nele mesmo; mostra cotovelos.
import sys,numpy as np,cena,ex,homem as h,apar,bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
KS=sys.argv[3:] or list(ex.EX);P,N=int(sys.argv[1]),int(sys.argv[2]);n=6
F=[list(q) if q[2]!=q[3] else list(q[:3]) for q in np.r_[h.QV,h.BM['T']+len(h.P0)].tolist()];dono=np.array([str(h.nomes[i]) for i in h.W0.argmax(1)]+['bermuda']*len(h.BM['P']));mao=np.array([any(q in d for q in('hand','index','middle','ring','pinky','thumb')) for d in dono])
AN=np.array(['lowerarm' in d for d in dono]);MA=mao;BR=AN|MA;UA=np.array(['upperarm' in d or 'clav' in d for d in dono]);_x=BR|UA;_y=np.array(['upperarm' in d for d in dono]);CO=[f for f in F if not _x[f].any()];BRf=[f for f in F if _y[f].all()]
def parte(i): return str(dono[i])
def amostra(o,dg):
    e=o.evaluated_get(dg);me=e.to_mesh();V=np.array([o.matrix_world@v.co for v in me.vertices]);A=[V]
    if len(V):
        ed=np.array([e_.vertices[:] for e_ in me.edges]);a,b=V[ed[:,0]],V[ed[:,1]];l=np.linalg.norm(b-a,axis=1)
        for i in np.where(l>.015)[0][:400]: k=int(l[i]/.012)+1;A.append(a[i]+(b[i]-a[i])*np.linspace(0,1,k)[:,None])
    F_=[p.vertices[:] for p in me.polygons];e.to_mesh_clear();
    if o.matrix_world.determinant()<0: F_=[f[::-1] for f in F_]
    return np.concatenate(A),V,F_
for k in KS[P::N]:
    cena.nova((64,44),1);apar.MT.clear();q=ex.EX[k]['monta']();pior={};cot=[]
    for i in range(n+1):
        t=i/n;p=q(t);Pv,f=h.posa(p);p.get('depois') and p['depois'](f);Pv=np.r_[Pv,f['roupa']];usa=np.zeros(len(Pv),bool);usa[np.concatenate(F)]=1;bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();cot.append(f['cot_l'])
        T=BVHTree.FromPolygons(Pv.tolist(),F);
        def anota(m,x,j):
            if mao[j] or not usa[j]: return
            c=(m,parte(j))
            if x>pior.get(c,(0,))[0]: pior[c]=(x,t,o.name)
        from scipy.spatial import cKDTree
        kd=cKDTree(Pv[usa])
        # braço e mão dentro do próprio corpo
        for br,al in((BR,CO),(MA|AN,BRf)):
            Tc=BVHTree.FromPolygons(Pv.tolist(),al)
            for j in np.where(br)[0][::4]:
                c,no,ix,d=Tc.find_nearest(Vector(Pv[j]),.12)
                if d and .004<d<.1 and (c-Vector(Pv[j])).dot(no)>.8*d:
                    k_=('CORPO:'+parte(j),parte(al[ix][0]))
                    if d*1000>pior.get(k_,(0,))[0]: pior[k_]=(d*1000,t,'')
        for o in bpy.context.scene.objects:
            if o.type!='MESH': continue
            A,V,Fo=amostra(o,dg);m=o.data.materials[0].name
            if not len(A): continue
            A=A[kd.query(A,distance_upper_bound=.16)[0]<.16]
            for x in A:
                c,no,ix,d=T.find_nearest(Vector(x))
                if d and (c-Vector(x)).dot(no)>0 and d<.15: anota(m,d*1000,F[ix][0])
            To=BVHTree.FromPolygons(V.tolist(),Fo);lo,hi=V.min(0),V.max(0)
            for j in np.where(((Pv>lo)&(Pv<hi)).all(1))[0]:
                c,no,ix,d=To.find_nearest(Vector(Pv[j]))
                if d and (c-Vector(Pv[j])).dot(no)>0: anota(m,d*1000,j)
    av={(a,b) for a,b,_ in h.avisos};mx={str(a)+b:max(float(z) for x,y,z in h.avisos if (x,y)==(a,b)) for a,b in av};h.avisos.clear()
    r=sorted(((round(x),m,b,round(t,2)) for (m,b),(x,t,_) in pior.items() if x>(28 if m.startswith('estofo') else 6)),reverse=True)[:7]
    print(f'{k:20} cot {cot[0]}→{cot[-1]} {mx or ""}',*r,sep='\n   ' if r else ' ',flush=True)

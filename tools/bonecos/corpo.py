# Monta o corpo do manequim: malha, ossos, pesos e máscaras de músculo -> corpo.npz
import json,gzip,numpy as np,bpy,bmesh,sys
from mathutils import kdtree
D='anny/anny/data/mpfb2/'
V=[];F=[];g=''
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f' and g=='body': F.append([int(x.split('/')[0])-1 for x in p[1:]])
V=np.array(V)
def alvo(n,w):
    for l in gzip.open(D+'targets/'+n+'.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0][0]!='#': V[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
M='macrodetails/'
alvo(M+'caucasian-male-young',.5);alvo(M+'african-male-young',.5)
alvo(M+'universal-male-young-maxmuscle-averageweight',.62);alvo(M+'universal-male-young-averagemuscle-averageweight',.26);alvo(M+'universal-male-young-averagemuscle-minweight',.12)
alvo(M+'proportions/male-young-maxmuscle-averageweight-idealproportions',.7)
alvo('torso/torso-vshape-incr',.35);alvo('torso/torso-muscle-pectoral-incr',.35);alvo('torso/torso-muscle-dorsi-incr',.4);alvo('stomach/stomach-tone-incr',.7)
for s in 'lr':
    alvo(f'arms/{s}-upperarm-shoulder-muscle-incr',.35);alvo(f'arms/{s}-upperarm-muscle-incr',.3);alvo(f'legs/{s}-lowerleg-muscle-incr',.3)
V=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1
V[:,2]-=V[:13380,2].min()
esc=1.80/V[:13380,2].max();V*=esc
vg=json.load(open(D+'mesh_metadata/basemesh_vertex_groups.json'))
J={k:V[v[0][0]:v[0][1]+1].mean(0) for k,v in vg.items() if k.startswith('joint-')}
rig=json.load(open(D+'rigs/standard/rig.game_engine.json'));nomes=list(rig)
def ponta(o): return J[o['cube_name']] if o['strategy']=='CUBE' else (V[o['vertex_index']] if 'vertex_index' in o else V[o.get('vertex_indices')].mean(0))
cab=np.array([ponta(rig[n]['head']) for n in nomes]);fim=np.array([ponta(rig[n]['tail']) for n in nomes])
W=np.zeros((len(V),len(nomes)))
for k,l in json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights'].items():
    for i,w in l: W[i,nomes.index(k)]=w
W=W[:13380];Vb=V[:13380]
hd=nomes.index('head');cabZ=cab[hd][2]
# rosto liso: o que sobra da face entra na cabeça oval
c0=np.array([0,-.058,1.70]);k=np.clip((W[:,hd]-.35)/.4,0,1)*np.clip((-.03-Vb[:,1])/.05,0,1)
q=Vb-c0;e=np.array([.066,.080,.112]);r_=np.linalg.norm(q/e,axis=1);Vb=Vb.copy();Vb[:]=np.where((r_>1)[:,None],c0+q/np.maximum(r_,1e-6)[:,None],Vb)*k[:,None]+Vb*(1-k[:,None])
# malha original, sem a cabeça detalhada
hd=nomes.index('head');cabZ=cab[hd][2]
corta=(W[:,hd]>.5)&(Vb[:,2]>cabZ+.035)
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new('b');me.from_pydata(Vb.tolist(),[],[f for f in F if not all(corta[i] for i in f)]);ob=bpy.data.objects.new('b',me);bpy.context.collection.objects.link(ob)
bm=bmesh.new();bm.from_mesh(me)
# só a parte ligada ao corpo (tira olhos, boca, língua soltos)
bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.verts.ensure_lookup_table();vis=set();comp=[]
for v in bm.verts:
    if v in vis: continue
    p=[v];c=[];vis.add(v)
    while p:
        a=p.pop();c.append(a)
        for e in a.link_edges:
            b=e.other_vert(a)
            if b not in vis: vis.add(b);p.append(b)
    comp.append(c)
comp.sort(key=len);print('partes',[len(c) for c in comp])
bmesh.ops.delete(bm,geom=[v for c in comp[:-1] for v in c],context='VERTS')
b=[e for e in bm.edges if len(e.link_faces)==1];bmesh.ops.holes_fill(bm,edges=b,sides=0)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
# cabeça oval de manequim
topo=Vb[:,2].max();frente=Vb[corta][:,1].min();tras=Vb[corta][:,1].max();print('cabeça',cabZ,topo,frente,tras,cab[hd])
ov=bmesh.new();bmesh.ops.create_uvsphere(ov,u_segments=48,v_segments=32,radius=1)
cz=topo-.118;cy=(frente+tras)/2+.004
for v in ov.verts:
    x,y,z=v.co;t=max(0,-z)
    lx=.077*(1-.30*t**1.6);ly=.097*(1-.20*t**1.5)
    v.co=(x*lx,cy+y*ly-.014*t**1.5,cz+z*(.118 if z>0 else .122))
mo=bpy.data.meshes.new('o');ov.to_mesh(mo);oo=bpy.data.objects.new('o',mo);bpy.context.collection.objects.link(oo)
for o in (ob,oo): o.select_set(True)
bpy.context.view_layer.objects.active=ob;bpy.ops.object.join()
r=ob.modifiers.new('s','SUBSURF');r.levels=1
r=ob.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=.0052;r.use_smooth_shade=True
r=ob.modifiers.new('l','SMOOTH');r.factor=.5;r.iterations=3
dg=bpy.context.evaluated_depsgraph_get();m2=bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
P=np.zeros(len(m2.vertices)*3);m2.vertices.foreach_get('co',P);P=P.reshape(-1,3)
Q=np.array([list(p.vertices)+[p.vertices[-1]]*(4-len(p.vertices)) for p in m2.polygons]);print('verts',len(P))
N=np.zeros(len(P)*3);m2.vertices.foreach_get('normal',N);N=N.reshape(-1,3)
kd=kdtree.KDTree(len(Vb))
for i,v in enumerate(Vb): 
    if not corta[i]: kd.insert(v,i)
kd.balance();W2=np.zeros((len(P),len(nomes)))
for i,p in enumerate(P):
    n=kd.find_n(p,6);w=np.array([1/(d+1e-4)**2 for _,_,d in n]);w/=w.sum();W2[i]=sum(a*W[j] for a,(_,j,_) in zip(w,n))
oval=(P[:,2]>cz-.075);t=np.clip((P[:,2]-(cz-.12))/.05,0,1);alto=P[:,2]>cz-.125
nk=nomes.index('neck_01')
W2[alto]*=(1-t[alto])[:,None];W2[alto,hd]+=t[alto]
W2/=W2.sum(1,keepdims=True)
# alisa pesos na malha
E=np.unique(np.sort(np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]),1),axis=0);E=E[E[:,0]!=E[:,1]]
gr=np.bincount(E.ravel(),minlength=len(P))[:,None]
def lisa(X,n,f=.5):
    for _ in range(n):
        S=np.zeros_like(X);np.add.at(S,E[:,0],X[E[:,1]]);np.add.at(S,E[:,1],X[E[:,0]]);X=X*(1-f)+f*S/gr
    return X
mao=W2[:,[i for i,n in enumerate(nomes) if any(k in n for k in('thumb','index','middle','ring','pinky','hand','ball'))]].sum(1)[:,None]
W3=lisa(W2,14);W2=W2*np.clip(mao*2,0,1)+W3*(1-np.clip(mao*2,0,1));W2/=W2.sum(1,keepdims=True)
np.savez('corpo.npz',P=P,Q=Q,N=N,E=E,W=W2,cab=cab,fim=fim,nomes=np.array(nomes),pais=np.array([rig[n]['parent'] or '' for n in nomes]))
print({n:cab[i].round(3).tolist() for i,n in enumerate(nomes) if n.endswith('_l') or '_' not in n or 'spine' in n or 'neck' in n})

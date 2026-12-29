# Aparelhos e pesos. Tudo em metros, com as mesmas medidas da academia.
import bpy,numpy as np,cena,bmesh
from mathutils import Vector,Matrix
MT={}
def m(n):
    if n not in MT or MT[n].name not in bpy.data.materials:
        MT[n]={'aco':lambda:cena.mat('aco',.62,.22,1),'preto':lambda:cena.mat('preto',.035,.38,.2,**{'Coat Weight':.3}),'cinza':lambda:cena.mat('cinza',.16,.36,.5),'borracha':lambda:cena.mat('borracha',.028,.55),'estofo':lambda:cena.mat('estofo',.045,.45,0,**{'Coat Weight':.15,'Coat Roughness':.4}),'claro':lambda:cena.mat('claro',.5,.4,.2),'cabo':lambda:cena.mat('cabo',.12,.4,.6)}[n]()
    return MT[n]
def _ob(me,mt,suave=True):
    o=bpy.data.objects.new('a',me);bpy.context.collection.objects.link(o);me.materials.append(m(mt));me.polygons.foreach_set('use_smooth',[suave]*len(me.polygons));return o
def cil(r,mt='aco',seg=40,bis=None):  # comprimento 1 em Z, de 0 a 1
    b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r,depth=1);bmesh.ops.translate(b,verts=b.verts,vec=(0,0,.5));me=bpy.data.meshes.new('c');b.to_mesh(me);b.free();o=_ob(me,mt)
    e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=.6;return o
def liga(o,a,b):
    a,b=Vector(a),Vector(b);k=b-a;o.matrix_world=Matrix.Translation(a)@k.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((1,1,k.length,1));return o
def tubo(a,b,r=.02,mt='aco'): return liga(cil(r,mt),a,b)
def caixa(tam,pos=(0,0,0),rot=None,mt='preto',ch=.008):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=tam,verts=b.verts);me=bpy.data.meshes.new('q');b.to_mesh(me);b.free();o=_ob(me,mt,True)
    v=o.modifiers.new('b','BEVEL');v.width=min(ch,min(tam)*.49);v.segments=4;v.limit_method='NONE';w=o.modifiers.new('n','WEIGHTED_NORMAL')
    o.matrix_world=Matrix.Translation(pos)@(Matrix(rot.tolist()).to_4x4() if rot is not None else Matrix());return o
def perfil(pts,mt='borracha',seg=72):  # sólido de revolução em Z: (raio,altura)
    n=len(pts);V=[];F=[]
    for i in range(seg):
        a=2*np.pi*i/seg
        for r,z in pts: V.append((r*np.cos(a),r*np.sin(a),z))
    for i in range(seg):
        for j in range(n-1): p=i*n+j;q=((i+1)%seg)*n+j;F.append((p,q,q+1,p+1))
    me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free();o=_ob(me,mt);e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=.55;return o
def grupo(obs):
    p=bpy.data.objects.new('g',None);bpy.context.collection.objects.link(p)
    for o in obs: o.parent=p
    return p
def anilha(R=.225,e=.045):
    h=e/2;return perfil([(.026,-h*.75),(.055,-h*.95),(.07,-h*.95),(.075,-h*.6),(R*.74,-h*.6),(R*.80,-h),(R-.012,-h),(R,-h+.012),(R,h-.012),(R-.012,h),(R*.80,h),(R*.74,h*.6),(.075,h*.6),(.07,h*.95),(.055,h*.95),(.026,h*.75)])
def barra(comp=2.0,R=.225,discos=1,meio=1.31,e=.045):  # eixo X, centro na origem
    g=[tubo((-meio/2,0,0),(meio/2,0,0),.0145)]
    for s in(-1,1):
        g+=[tubo((s*meio/2,0,0),(s*comp/2,0,0),.025),tubo((s*(meio/2-.01),0,0),(s*(meio/2+.018),0,0),.036)]
        for i in range(discos):
            a=anilha(R if i==0 else R*.75,e);a.matrix_world=Matrix.Translation((s*(meio/2+.045+i*(e+.004)),0,0))@Matrix.Rotation(np.pi/2,4,'Y');g.append(a)
        x=meio/2+.045+discos*(e+.004)-.01;g.append(tubo((s*x,0,0),(s*(x+.03),0,0),.034,'cinza'))
    return grupo(g)
def barra_curta(comp=1.15,R=.13): return barra(comp,R,1,comp-.34,.04)
def halter(R=.062,cb=.075):  # eixo X
    g=[tubo((-.07,0,0),(.07,0,0),.0155)]
    for s in(-1,1):
        o=perfil([(0,0),(R*.62,0),(R-.006,.006),(R,.016),(R,cb-.012),(R-.008,cb),(R*.55,cb),(R*.5,cb-.004),(0,cb-.004)]);o.matrix_world=Matrix.Translation((s*.066,0,0))@Matrix.Rotation(s*np.pi/2,4,'Y');g.append(o)
        a=perfil([(.02,0),(.03,0),(.03,.008),(.02,.008)],'aco');a.matrix_world=Matrix.Translation((s*.0605,0,0))@Matrix.Rotation(s*np.pi/2,4,'Y');g.append(a)
    return grupo(g)
def poe(o,pos,eixo=(1,0,0),cima=(0,0,1)):  # eixo X local -> eixo
    x=Vector(eixo).normalized();z=Vector(cima);z=(z-x*z.dot(x)).normalized();y=z.cross(x);o.matrix_world=Matrix.Translation(pos)@Matrix((x,y,z)).transposed().to_4x4()
def estofo(tam,pos,rot=None): return caixa(tam,pos,rot,'estofo',.022)
def banco_reto(y0=-.55,y1=.62,z=.43,larg=.30):
    estofo((larg,y1-y0,.075),(0,(y0+y1)/2,z-.0375));caixa((.06,y1-y0-.16,.05),(0,(y0+y1)/2,z-.10),mt='cinza')
    for y in(y0+.14,y1-.14): caixa((.06,.06,z-.13),(0,y,(z-.12)/2),mt='cinza');caixa((.46,.06,.04),(0,y,.02),mt='cinza')
def polia(pos,eixo=(1,0,0),R=.055):
    a=perfil([(.01,-.012),(R,-.014),(R,-.009),(R-.012,-.003),(R-.012,.003),(R,.009),(R,.014),(.01,.012)],'cinza');x=Vector(eixo).normalized();a.matrix_world=Matrix.Translation(pos)@x.to_track_quat('Z','Y').to_matrix().to_4x4();return a
def pilha(x,y,z0=.12,n=12,larg=.22,prof=.10):  # torre de pesos
    for i in range(n): caixa((larg,prof,.034),(x,y,z0+i*.038),mt='preto',ch=.005)
    for s in(-1,1): tubo((x+s*larg*.32,y,.05),(x+s*larg*.32,y,2.12),.010)
def torre(y,alt=2.16,larg=.42):  # moldura com pilha, encostada em y
    for s in(-1,1): caixa((.06,.08,alt),(s*larg/2,y,alt/2),mt='cinza')
    caixa((larg+.06,.08,.07),(0,y,alt),mt='cinza');caixa((larg+.16,.42,.05),(0,y,.025),mt='cinza');pilha(0,y)
def estudio(foco=(0,0,.9),cam=(1.9,-3.2,1.35),lente=50,vira=0):
    w=Vector((cam[0]-foco[0],cam[1]-foco[1],0)).normalized();r=Vector((-w.y,w.x,0));f=Vector(foco)
    # piso que vira parede, sem linha
    n=24;V=[];F=[]
    perf=[(-6,0)]+[(2.6,0)]+[(2.6+1.2*np.sin(a),1.2-1.2*np.cos(a)) for a in np.linspace(.1,np.pi/2,n)]+[(3.8,7)]
    for d,z in perf:
        for s in(-9,9): p=Vector((f.x,f.y,0))-w*d+r*s;V.append((p.x,p.y,z))
    for i in range(len(perf)-1): F.append((2*i,2*i+1,2*i+3,2*i+2))
    me=bpy.data.meshes.new('fundo');me.from_pydata(V,[],F);o=_ob(me,'preto');me.materials.clear();me.materials.append(cena.mat('fundo',(.024,.024,.027),.78))
    P=lambda a,b,c:tuple(Vector((f.x,f.y,0))+w*a+r*b+Vector((0,0,c)))
    cena.luz(P(2.6,-1.9,3.4),f,1.4,190)          # principal
    cena.luz(P(2.4,2.6,1.6),f,2.0,34)            # preenche
    cena.luz(P(-1.6,2.2,2.6),f,.7,190)           # contorno direito
    cena.luz(P(-1.6,-2.3,2.3),f,.7,150)          # contorno esquerdo
    cena.camera(cam,foco,lente)

def puxador(tam=1.05):  # barra da puxada, pontas inclinadas; centro na origem, eixo X
    a=tam/2-.16;g=[tubo((-a,0,0),(a,0,0),.0145),tubo((0,0,0),(0,0,.09),.009)]
    for s in(-1,1): g.append(tubo((s*a,0,0),(s*(a+.17),0,-.05),.0145));g.append(tubo((s*(a-.0),0,0),(s*(a+.17),0,-.05),.018,'borracha'))
    return grupo(g)
def encosto(L,inc,comp=.78,larg=.30,z0=-.02,fundo=.155):  # almofada atrás das costas: L=local->mundo
    from homem import R;return estofo((larg,.075,comp),L(0,fundo,z0+comp/2),R((1,0,0),inc))
def pe_banco(p0,p1,z=.38):
    for y in(p0,p1): caixa((.06,.06,z),(0,y,z/2),mt='cinza');caixa((.46,.06,.04),(0,y,.02),mt='cinza')
    caixa((.06,abs(p1-p0),.05),(0,(p0+p1)/2,.10),mt='cinza')
def rolo(a,b,r=.055): return tubo(a,b,r,'estofo')

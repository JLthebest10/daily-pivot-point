# Segunda leva de exercícios: máquinas, Smith, hack e variações pedidas.
import numpy as np,homem as h,apar as A
from ex import ex,EX,em,LS,mix,pes,orto,loc,dois,hal,encosta,corpo_todo,curva,TRONCO,APY,APZ,barra_w,suave
from homem import R,v,u as un
from mathutils import Matrix
Rx=lambda g:R((1,0,0),g)
perna=lambda:h.rep['_l']['lt']+h.rep['_l']['ls']
def bola(r,mt='aco'): a=np.linspace(-np.pi/2,np.pi/2,9);return A.perfil([(r*np.cos(x),r*np.sin(x)) for x in a],mt,24)
def barra_ez():
    """a barra W de verdade: a pega inclinada fica em x=±.195, com o lado de dentro mais alto (eixo Z local)"""
    P=[(-.40,0),(-.315,0),(-.26,-.012),(-.13,.035),(-.05,0),(.05,0),(.13,.035),(.26,-.012),(.315,0),(.40,0)];g=[]
    for a,b in zip(P,P[1:]): g.append(A.tubo((a[0],0,a[1]),(b[0],0,b[1]),.0135))
    for p in P[1:-1]: o=bola(.0135);o.matrix_world=Matrix.Translation((p[0],0,p[1]));g.append(o)
    for s in(-1,1):
        g+=[A.tubo((s*.39,0,0),(s*.57,0,0),.024),A.tubo((s*.385,0,0),(s*.41,0,0),.034)];a=A.anilha(.125,.04);a.matrix_world=Matrix.Translation((s*.435,0,0))@Matrix.Rotation(np.pi/2,4,'Y');g+=[a,A.tubo((s*.455,0,0),(s*.485,0,0),.032,'cinza')]
    return A.grupo(g)
def anilha_em(o,c,eixo): 
    from mathutils import Vector
    o.matrix_world=Matrix.Translation(c)@Vector(eixo).normalized().to_track_quat('Z','Y').to_matrix().to_4x4()

@ex('supino_vertical','Supino vertical na máquina',['peito'],(2.6,-2.4,1.5),(0,.0,.97),36,mais=('triceps','ombro_f'))
def _():
    pel=(0,.10,.60);T=loc(pel,-6);A.encosto(T,-6,.80);A.estofo((.36,.42,.08),(0,-.03,.465));A.caixa((.10,.10,.42),(0,.02,.21),mt='cinza');A.caixa((.7,1.0,.05),(0,.15,.025),mt='cinza');A.caixa((.10,.09,1.95),(0,.42,.975),mt='cinza');A.caixa((1.24,.10,.08),(0,.42,1.92),mt='cinza')
    X=.56;py,pz=-.30,1.88;zi=.965;rr=np.hypot(-.13-py,zi-pz);br={}
    for s in(-1,1): A.caixa((.07,.80,.07),(s*X,.06,1.92),mt='cinza');A.tubo((s*(X-.05),py,pz),(s*(X+.05),py,pz),.04,'aco')
    for L,s in LS: br[L]=(A.cil(.024,'cinza'),A.cil(.017,'aco'),A.cil(.021,'borracha'),bola(.026,'cinza'))
    def q(t):
        y=-.13-.375*t;z=pz-np.sqrt(rr*rr-(y-py)**2);x=.40-.05*t
        def dep(i):
            for L,s in LS: e=v(s*X,y,z);A.liga(br[L][0],(s*X,py,pz),e);A.liga(br[L][1],e,v(s*.27,y,z));A.liga(br[L][2],v(s*.48,y,z),v(s*.27,y,z));br[L][3].matrix_world=Matrix.Translation(e)
        return dict(pelve=pel,incl=-6,pesc=4,pes={L:em(torn=(s*.21,-.42,.075),ponta=(s*.25,-1,0),polo=(s*.3,-1,.6)) for L,s in LS},maos={L:em(alvo=(s*x,y,z),eixo=(-s,0,0),polo=(s*1,.6,-.75),dir=(0,-1,0),prot=-8+12*t,ergue=-2) for L,s in LS},depois=dep)
    return q
@ex('triceps_testa_polia','Tríceps testa na polia',['triceps'],(3.0,-1.5,1.5),(0,.12,1.08),32.5)
def _():
    # em pé, de costas para a polia alta: o braço fica parado e o antebraço leva a barra da testa para a frente
    A.torre(1.30,2.3);A.caixa((.08,.42,.07),(0,1.10,2.30),mt='cinza');A.polia((0,.90,2.22));k=v(0,.90,2.16);cb=A.cil(.0045,'cabo')
    b=A.grupo([A.tubo((-.25,0,0),(.25,0,0),.0145),A.tubo((-.25,0,0),(-.09,0,0),.018,'borracha'),A.tubo((.09,0,0),(.25,0,0),.018,'borracha'),A.tubo((0,0,0),(0,0,.08),.009)])
    def q(t):
        g=np.radians(-52+124*t);d=un(v(0,-1,.42))
        def dep(i): c=(i['M_l']+i['M_r'])/2;e=un(k-c);A.poe(b,c,(1,0,0),e);A.liga(cb,c+e*.075,k)
        return dict(pelve=(0,.0,.925),incl=27,col=(4,0,0),pesc=-12,pes={'_l':em(torn=(.12,-.28,.075),ponta=(.1,-1,0),polo=(.1,-1,0)),'_r':em(torn=(-.13,.34,.105),ponta=(-.12,-1,0),polo=(-.1,-1,0),bico=16,dedao=16)},maos={L:em(fk=(d+v(-s*.05,0,0),v(-s*.05,-np.sin(g),np.cos(g))),eixo=(-s,0,0),polo=(s*.3,-.5,-1)) for L,s in LS},depois=dep)
    return q
@ex('triceps_frances_corda','Tríceps francês na polia com corda',['triceps'],(3.1,.55,1.4),(0,.38,1.13),30)
def _():
    A.torre(1.32,2.1);k=v(0,1.02,.22);A.polia(k+v(0,.0,-.04));A.caixa((.07,.24,.07),(0,1.17,.16),mt='cinza');cb=A.cil(.0045,'cabo');cd=[A.cil(.013,'claro') for _ in LS];no=[A.perfil([(0,-.03),(.02,-.03),(.027,-.018),(.027,.018),(.02,.03),(0,.03)],'borracha') for _ in LS]
    def q(t):
        g=np.radians(118-112*t);m={}
        for L,s in LS: f=un(v(-s*(.14-.22*t),np.sin(g),np.cos(g)));m[L]=em(fk=(v(-s*.05,-.10+.06*t,1),f),eixo=orto(v(0,np.cos(g),-np.sin(g)),f),torc=-60,ergue=3)
        def dep(i):
            M=(i['M_l']+i['M_r'])/2;o=M+un(k-M)*.27;A.liga(cb,o,k)
            for j,(L,s) in enumerate(LS): P=i['M'+L]-i['E'+L]*.075;A.liga(cd[j],P,o);A.poe(no[j],P,(1,0,0),i['E'+L])
        return dict(pelve=(0,-.03,.93),incl=4,col=(-3,0,0),pesc=6,pes={'_l':em(torn=(.12,-.30,.075),ponta=(.1,-1,0),polo=(.1,-1,0)),'_r':em(torn=(-.13,.26,.105),ponta=(-.12,-1,0),polo=(-.1,-1,0),bico=16,dedao=16)},maos=m,depois=dep)
    return q
@ex('rosca_martelo_alternada','Rosca martelo alternada',['biceps','antebraco'],(1.9,-3.1,1.4),(0,-.05,.925),43,seg=1.25)
def _():
    H=hal()
    def q(t):
        m={}
        for L,s in LS: k=t if s>0 else 1-t;g=np.radians(8+106*k);f=un(v(s*.03,-np.sin(g),-np.cos(g)));m[L]=em(fk=(v(s*.23,-.08*k,-1),f),eixo=orto(v(0,-np.cos(g),np.sin(g)),f),torc=-60)
        return dict(pelve=(0,0,.975),incl=2,pes=pes(.12),maos=m,depois=dois(H))
    return q
@ex('rosca_inclinada','Rosca no banco inclinado',['biceps'],(2.4,-2.6,1.4),(0,-.02,.72),43)
def _():
    I=-40;pel=(0,-.13,.555);T=loc(pel,I);A.encosto(T,I,.84);A.estofo((.32,.36,.075),(0,-.21,.435),Rx(-6));A.pe_banco(-.26,.46);A.tubo((0,.46,.10),T(0,.2,.55),.03,'cinza');H=hal()
    def q(t):
        g=np.radians(4+118*t);m={};w=np.clip(t*2.4,0,1);w=w*w*(3-2*w)
        for L,s in LS:
            f=un(v(s*(.12+.05*t),-np.sin(g),-np.cos(g)));e=un(v(s*w,0,0)+(1-w)*v(0,-np.cos(g),np.sin(g)));m[L]=em(fk=(v(s*.30,.02,-1),f),eixo=orto(e,f),torc=-90,prot=-6)
        return dict(pelve=pel,incl=I,col=(-4,0,0),pesc=12,pes={L:em(torn=(s*.20,-.62,.075),ponta=(s*.25,-1,0),polo=(s*.3,-.7,1)) for L,s in LS},maos=m,depois=dois(H))
    return q
@ex('scott_maquina','Rosca Scott na máquina',['biceps'],(2.7,-2.2,1.55),(0,-.15,.80),42)
def _():
    pel=(0,.24,.60);T=loc(pel,14);A.estofo((.34,.36,.08),(0,.26,.47));A.caixa((.09,.09,.44),(0,.26,.22),mt='cinza');A.caixa((.09,1.25,.05),(0,-.13,.025),mt='cinza');A.caixa((.09,.09,.62),(0,-.24,.31),mt='cinza');A.caixa((.52,.07,.05),(0,.46,.025),mt='cinza');A.torre(-.98,2.1)
    dd=un(v(0,-.66,-.75));nn=v(0,-.75,.66);BB=np.stack([v(1,0,0),nn,-dd],1)
    corpo=lambda f0:dict(pelve=pel,incl=14,col=(10,0,0),pesc=6,pes={L:em(torn=(s*.26,.02,.075),ponta=(s*.3,-1,0),polo=(s*.5,-1,.4)) for L,s in LS},maos={L:em(fk=(dd+v(-s*.02,0,0),f0),eixo=(s,0,0),polo=(0,.6,-1),prot=8) for L,s in LS})
    P,i=h.posa(corpo(v(0,-.8,-.5)));braco=np.array([str(h.nomes[j]).startswith('upperarm') for j in h.W0.argmax(1)]);S=i['S_l']*v(0,1,1);qd=(P-S)@dd;qn=(P-S)@nn
    alt=np.percentile(qn[braco&(qd>.14)&(qd<.24)],3)+.012;pt=TRONCO&(np.abs(P[:,0])<.27)&(qn<alt)&(qn>alt-.075)&(P[:,2]>.85);ini=qd[pt].max()+.004 if pt.any() else .12
    fim_=.36;A.estofo((.54,.075,fim_-ini),S+dd*(ini+fim_)/2+nn*(alt-.0375),BB);C=(i['C_l']+i['C_r'])/2;X=.40
    # o braço da máquina gira no eixo do cotovelo
    for s in(-1,1): A.tubo((s*(X-.03),C[1],C[2]),(s*(X+.05),C[1],C[2]),.045,'aco');A.caixa((.06,.07,C[2]-.02),(s*(X+.035),C[1],(C[2]-.02)/2),mt='cinza')
    A.caixa((2*X+.13,.07,.05),(0,-.62,.025),mt='cinza')
    for s in(-1,1): A.caixa((.06,C[1]+.68,.05),(s*(X+.035),(C[1]-.60)/2,.025),mt='cinza')
    br=[A.cil(.022,'cinza') for _ in LS];ba=A.cil(.016,'aco');pg=[A.cil(.020,'borracha') for _ in LS]
    def q(t):
        g=np.radians(-34+95*t)
        def dep(i):
            M=(i['M_l']+i['M_r'])/2;x=i['M_l'][0];A.liga(ba,M-v(X,0,0),M+v(X,0,0))
            for j,(L,s) in enumerate(LS): A.liga(br[j],(s*X,C[1],C[2]),M+v(s*X,0,0));A.liga(pg[j],M+v(s*(x-.065),0,0),M+v(s*(x+.065),0,0))
        return dict(corpo(v(0,-np.cos(g),np.sin(g))),depois=dep)
    return q
@ex('rosca_inversa','Rosca inversa com barra W',['antebraco','biceps'],(2.0,-3.0,1.35),(0,-.05,.93),43)
def _():
    b=barra_ez()
    def q(t):
        g=np.radians(20+94*t);k=np.radians(10-1*t);m={}
        for L,s in LS: f=un(v(-s*.0,-np.sin(g),-np.cos(g)));m[L]=em(fk=(v(s*.05,-np.sin(k),-np.cos(k)),f),eixo=orto(v(-s,0,0)-.36*f,v(0,-np.cos(g),np.sin(g))),polo=(0,1,0));F=f
        def dep(i): M=(i['M_l']+i['M_r'])/2;A.poe(b,M+F*.0115,(1,0,0),-F)
        return dict(pelve=(0,0,.975),incl=2,col=(-2,0,0),pes=pes(.13),maos=m,depois=dep)
    return q
@ex('remada_t','Remada T-bar',['dorsal','romboide'],(3.0,-1.15,1.6),(0,.18,.68),38,mais=('biceps','ombro_t'))
def _():
    Pv=v(0,1.42,.07);A.caixa((.44,.34,.03),(0,1.42,.015),mt='cinza');A.tubo((-.09,1.42,.07),(.09,1.42,.07),.035,'cinza');bb=A.cil(.0215,'aco');lu=A.cil(.028,'aco');an=[A.anilha(.19,.045) for _ in range(2)];pr=A.cil(.036,'cinza');pg=[A.cil(.018,'borracha') for _ in LS];tr=[A.cil(.010,'aco') for _ in range(4)]
    pel=(0,.19,.905);T=loc(pel,52);c0=v(0,-.23,.565);c1=T(0,-.215,.085);r=np.linalg.norm(c0-Pv);a0=np.arcsin((c0[2]-Pv[2])/r);a1=np.arcsin((c1[2]-Pv[2])/r)
    def q(t):
        a=a0+(a1-a0)*t;d=v(0,-np.cos(a),np.sin(a));n=v(0,np.sin(a),np.cos(a));c=Pv+d*r
        def dep(i):
            o=c+n*.0;A.liga(bb,Pv,o+d*.20);A.liga(lu,o+d*.19,o+d*.46);A.liga(pr,o+d*.375,o+d*.405)
            for j,x in enumerate(an): anilha_em(x,o+d*(.265+j*.05),d)
            for j,(L,s) in enumerate(LS):
                M=i['M'+L];A.liga(pg[j],M-d*.07,M+d*.07);A.liga(tr[2*j],M+d*.068,v(0,*(o+d*.095)[1:]));A.liga(tr[2*j+1],M-d*.068,v(0,*(o-d*.095)[1:]))
        return dict(pelve=pel,incl=52,col=(-8,0,0),pesc=-22,pes=pes(.21,.02,ab=.28,polo=(.35,-1,.1)),maos={L:em(alvo=c+v(s*.075,0,0),eixo=d,polo=(s*.40,1,.7),prot=12-24*t) for L,s in LS},depois=dep)
    return q
def pe_na_ponta(g,bl,ab=.12):
    """pé apoiado só na ponta: devolve o tornozelo quando o calcanhar está g graus acima da ponta"""
    m={}
    for L,s in LS:
        ponta=un(v(s*ab,-1,0));cima=v(0,0,1);r=h.rep[L];d0=r['B']-r['T'];l=np.hypot(d0[0],d0[1]);d=R(np.cross(cima,ponta),g)@(ponta*l+v(0,0,d0[2]));m[L]=dict(torn=v(s*bl[0],bl[1],bl[2])-d,ponta=ponta,bico=g,dedao=g)
    return m
@ex('panturrilha_sentado','Panturrilha no banco sóleo',['panturrilha'],(3.0,-1.05,1.15),(0,-.10,.62),43)
def _():
    pel=(0,.24,.625);A.estofo((.38,.36,.08),(0,.27,.495));A.caixa((.10,.10,.45),(0,.27,.225),mt='cinza');A.caixa((.09,1.35,.05),(0,-.12,.025),mt='cinza');A.caixa((.52,.07,.05),(0,.50,.025),mt='cinza');A.caixa((.52,.07,.05),(0,-.76,.025),mt='cinza')
    A.caixa((.56,.13,.09),(0,-.345,.075),mt='preto',ch=.012);A.caixa((.54,.11,.006),(0,-.345,.123),mt='borracha',ch=.002);al=A.caixa((.50,.15,.09),(0,0,0),None,'estofo',.022);X=.30;pv=v(0,.36,.40)
    for s in(-1,1): A.tubo((s*(X-.03),pv[1],pv[2]),(s*(X+.04),pv[1],pv[2]),.035,'aco')
    A.tubo((-X,pv[1],pv[2]),(X,pv[1],pv[2]),.024,'cinza');br=[A.cil(.022,'cinza') for _ in LS];fr=[A.cil(.022,'cinza') for _ in LS];tv=A.cil(.022,'cinza');ch=A.cil(.024,'aco');an=[A.anilha(.13,.045) for _ in range(2)];hp=[A.cil(.017,'borracha') for _ in LS];hb=[A.cil(.011,'aco') for _ in LS]
    f_=lambda t:-15+45*t
    def corpo(t,mz):
        m=pe_na_ponta(f_(t),(.115,-.335,.138));
        for L,s in LS: m[L]['polo']=(s*.12,-.5,1)
        return dict(pelve=pel,incl=4,pesc=0,pes=m,maos={L:em(alvo=v(s*.12,0,0)+mz,eixo=(0,-.15,1),polo=(s*1,.7,-.4)) for L,s in LS})
    def almofada(t):
        # encosta por cima das coxas, perto do joelho
        P,i=h.posa(corpo(t,v(0,-.12,.90)));G=(i['G_l']+i['G_r'])/2;C=corpo_todo(P,i);y=G[1]+.075;k=(np.abs(C[:,1]-y)<.075)&(np.abs(C[:,0])<.25)&(C[:,2]<G[2]+.16);return v(0,y,C[k][:,2].max()+.045+.002)
    T=np.linspace(0,1,13);AL=curva(T,[almofada(t) for t in T]);h.avisos.clear()
    def q(t):
        c=AL(t);al.matrix_world=Matrix.Translation(c)
        for j,(L,s) in enumerate(LS):
            e=c+v(s*X,0,0);A.liga(br[j],(s*X,pv[1],pv[2]),e);A.liga(fr[j],e,c+v(s*X,-.24,-.02));A.liga(hb[j],c+v(s*.12,0,.04),c+v(s*.12,-.0,.10));A.liga(hp[j],c+v(s*.12,0,.09),c+v(s*.12,-.02,.225))
        w=c+v(0,-.24,-.02);A.liga(tv,w-v(X,0,0),w+v(X,0,0));A.liga(ch,w,w+v(0,-.20,0))
        for j,x in enumerate(an): anilha_em(x,w+v(0,-.055-.05*j,0),(0,1,0))
        return corpo(t,c+v(0,-.01,.155))
    return q
def smith(y=0):
    for s in(-1,1):
        A.tubo((s*.60,y,.05),(s*.60,y,2.16),.017,'aco');A.caixa((.07,.07,2.2),(s*.60,y+.28,1.10),mt='cinza');A.caixa((.09,1.15,.05),(s*.60,y+.05,.025),mt='cinza');A.caixa((.07,.36,.06),(s*.60,y+.13,2.17),mt='cinza')
        for z in np.arange(.55,1.95,.14): A.tubo((s*.60,y+.245,z),(s*.60,y+.205,z),.009,'aco')
    A.caixa((1.27,.07,.07),(0,y+.28,2.17),mt='cinza')
    b=A.barra(1.86,.20,1,1.31)
    g=[b]
    for s in(-1,1): o=A.tubo((s*.60,0,-.05),(s*.60,0,.05),.033,'preto');o.parent=b
    return b
def nas_costas(c,inc,**k):
    """corpo debaixo da barra c, apoiada no trapézio"""
    M=Rx(inc)@Rx(-5);pel=c-M@v(0,APY,APZ)
    return dict(pelve=pel,incl=inc,col=(-5,0,0),pesc=-inc*.45,maos={L:em(alvo=c+v(s*.45,0,0),eixo=(-s,0,0),polo=M@v(s*.45,.50,-1),dir=M@v(-s*.05,.10,1),pega=.03,ergue=3,prot=-8) for L,s in LS},**k)
@ex('panturrilha_smith','Panturrilha no Smith com step',['panturrilha'],(2.7,-2.5,1.2),(0,.05,1.06),34)
def _():
    b=smith();yb=-.09;A.caixa((.72,.36,.10),(0,yb-.10,.05),mt='preto',ch=.014);A.caixa((.70,.33,.006),(0,yb-.10,.103),mt='borracha',ch=.002)
    zq=h.rep['_l']['Q0'][2]-h.J('pelvis')[2]
    def q(t):
        g=-16+56*t;m=pe_na_ponta(g,(.115,yb,.118));inc=3;M=Rx(inc)@Rx(-5)
        for L,s in LS: m[L]['polo']=(s*.1,-1,0)
        tz=m['_l']['torn'];py=-(M@v(0,APY,APZ))[1];dy=py-tz[1];z=tz[2]+np.sqrt((.993*perna())**2-dy*dy-.0002)-zq;c=v(0,0,z+(M@v(0,APY,APZ))[2]);A.poe(b,c);return nas_costas(c,inc,pes=m)
    return q
@ex('agachamento_smith','Agachamento no Smith',['quadriceps','gluteo'],(2.4,-2.9,1.3),(0,.02,1.04),34.5)
def _():
    b=smith()
    def q(t):
        inc=3+20*t;c=v(0,0,.965+.565-.505*t);A.poe(b,c);return nas_costas(c,inc,pes={L:em(torn=(s*.18,-.15,.075),ponta=(s*.36,-1,0),polo=(s*.45,-1,.05)) for L,s in LS})
    return q
@ex('hack','Hack',['quadriceps','gluteo'],(3.0,-1.7,1.35),(0,.12,.92),36)
def _():
    I=-36;M=Rx(I);dd=M@v(0,0,1);fr=M@v(0,-1,0);tz=v(0,-.40,.335);pl=Rx(-24);nn=pl@v(0,0,1);tp=pl@v(0,-1,0);topo=tz+dd*.845-fr*.10
    # plataforma dos pés, trilhos e pés da máquina
    A.caixa((.72,.62,.04),tz-nn*(.075+.02)+tp*.02,pl,'preto');b0=topo-dd*.95-fr*.27;b1=topo+dd*.80-fr*.27
    for s in(-1,1): A.tubo(b0*v(0,1,1)+v(s*.34,0,0),b1*v(0,1,1)+v(s*.34,0,0),.026,'aco');A.caixa((.07,.07,b1[2]-.04),(s*.34,b1[1]-.0,(b1[2]-.04)/2),mt='cinza');A.caixa((.08,1.75,.05),(s*.34,b1[1]-.80,.025),mt='cinza');A.caixa((.06,.06,.16),(s*.30,-.42,.12),mt='cinza')
    A.caixa((.76,.07,.06),(0,b1[1],b1[2]-.05),mt='cinza');A.caixa((.76,.07,.05),(0,b1[1],.06),mt='cinza')
    B=M
    def peca(tam,mt,ch=.022): return A.caixa(tam,(0,0,0),None,mt,ch)
    enc=peca((.36,.075,.98),'estofo');omb=[peca((.13,.20,.085),'estofo') for _ in LS];cha=peca((.60,.04,.50),'cinza',.01);car=[A.cil(.034,'cinza') for _ in LS];hp=[A.cil(.017,'borracha') for _ in LS];hb=[A.cil(.012,'aco') for _ in LS];sb=[A.cil(.020,'cinza') for _ in LS];lu=[A.cil(.024,'aco') for _ in LS];an=[A.anilha(.17,.045) for _ in range(4)]
    def q(t):
        pel=topo-dd*.40*t;T=loc(pel,I);po=lambda o,x,y,z:setattr(o,'matrix_world',Matrix.Translation(T(x,y,z))@Matrix(B.tolist()).to_4x4())
        po(enc,0,.158,.27);po(cha,0,.215,.25)
        for j,(L,s) in enumerate(LS):
            po(omb[j],s*.150,.03,.605);A.liga(sb[j],T(s*.15,.20,.62),T(s*.15,.06,.62));A.liga(car[j],T(s*.34,.27,.10),T(s*.34,.27,.42));A.liga(hp[j],T(s*.30,-.13,.50),T(s*.30,-.13,.64));A.liga(hb[j],T(s*.30,-.13,.63),T(s*.17,.20,.63));A.liga(lu[j],T(s*.30,.215,.10),T(s*.58,.215,.10))
        for j,x in enumerate(an): anilha_em(x,T((.42+.05*(j//2))*(1 if j%2 else -1),.215,.10),(1,0,0))
        return dict(pelve=pel,incl=I,pesc=12,pes={L:em(torn=tz+v(s*.17,0,0),ponta=tp+v(s*.28,0,0),cima=nn,polo=(s*.42,-1,.35)) for L,s in LS},maos={L:em(alvo=T(s*.30,-.13,.57),eixo=dd,polo=M@v(s*.8,-.1,-1),ergue=-4) for L,s in LS})
    return q
@ex('desenvolvimento_maquina','Desenvolvimento na máquina',['ombro_f','ombro_l'],(2.4,-2.7,1.6),(0,.10,1.02),38,mais=('triceps',))
def _():
    pel=(0,.06,.565);T=loc(pel,-7);A.encosto(T,-7,.80);A.estofo((.36,.40,.08),(0,-.06,.422));A.caixa((.10,.10,.39),(0,-.02,.195),mt='cinza');A.caixa((.09,1.05,.05),(0,.26,.025),mt='cinza');A.torre(.74,2.1);A.tubo((0,.70,.62),T(0,.19,.45),.03,'cinza')
    X=.54;py,pz=.60,1.32;zi,zf=1.095,1.605;r=.67;br={}
    A.tubo((-X-.04,py,pz),(X+.04,py,pz),.028,'aco');A.caixa((.44,.10,.09),(0,.66,pz),mt='cinza')
    for L,s in LS: br[L]=(A.cil(.024,'cinza'),A.cil(.016,'aco'),A.cil(.020,'borracha'),bola(.026,'cinza'));A.tubo((s*(X-.035),py,pz),(s*(X+.035),py,pz),.045,'preto')
    def q(t):
        z=zi+(zf-zi)*t;y=py-np.sqrt(r*r-(z-pz)**2);x=.36-.07*t
        def dep(i):
            for L,s in LS: e=v(s*X,y,z);A.liga(br[L][0],(s*X,py,pz),e);A.liga(br[L][1],e,v(s*.20,y,z));A.liga(br[L][2],v(s*.45,y,z),v(s*.20,y,z));br[L][3].matrix_world=Matrix.Translation(e)
        return dict(pelve=pel,incl=-7,col=(-3,0,0),pesc=5,pes={L:em(torn=(s*.24,-.46,.075),ponta=(s*.3,-1,0),polo=(s*.4,-1,.6)) for L,s in LS},maos={L:em(alvo=(s*x,y,z),eixo=(-s,0,0),polo=(s*1,-.25,-.8),dir=(0,0,1),ergue=4*t) for L,s in LS},depois=dep)
    return q
@ex('bulgaro','Agachamento búlgaro',['quadriceps','gluteo'],(2.9,-1.7,1.3),(0,.12,.84),38)
def _():
    H=hal();A.estofo((1.0,.32,.075),(0,.70,.4025));A.caixa((.84,.06,.05),(0,.70,.34),mt='cinza')
    for s in(-1,1): A.caixa((.06,.06,.34),(s*.36,.70,.17),mt='cinza');A.caixa((.06,.44,.04),(s*.36,.70,.02),mt='cinza')
    def q(t):
        pel=mix((0,.02,.885),(0,.09,.555),t)
        return dict(pelve=pel,incl=10+8*t,col=(-3,0,0),pesc=-5-4*t,pes={'_l':em(torn=(.11,-.31,.075),ponta=(.08,-1,0),polo=(.05,-1,.1)),'_r':em(torn=(-.11,.60,.502),ponta=(0,1,-.14),cima=(0,-.14,-1),polo=(-.03,-.7,-1),bico=0)},maos={L:em(fk=(v(s*.20,.02,-1),v(s*.05,-.08,-1)),eixo=(0,-1,0)) for L,s in LS},depois=dois(H))
    return q
NOVOS=[k for k in EX if EX[k]['monta'].__module__=='novos']
for _k in('supino_vertical','desenvolvimento_maquina','remada_t'): EX[_k]['monta']=suave(EX[_k]['monta'])

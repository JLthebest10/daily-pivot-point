# Cada exercício: monta(a) cria os aparelhos e devolve quadro(u) -> pose; u=0 início, u=1 fim do esforço.
import numpy as np,homem as h,apar as A
from homem import R,v,u as un
em=lambda **k:k
LS=(('_l',1),('_r',-1))
mix=lambda a,b,t:v(*a)*(1-t)+v(*b)*t
def pes(x=.12,y=0.,z=.075,ab=.2,polo=(.18,-1,0),**k): return {L:em(torn=(s*x,y,z),ponta=(s*ab,-1,0),polo=(s*polo[0],polo[1],polo[2]),**k) for L,s in LS}
orto=h.orto
def joelho(pel,inc,L,d):
    r=h.rep[L];return v(*pel)+R((1,0,0),inc)@(r['Q0']-h.J('pelvis'))+un(d)*r['lt']
def loc(pel,inc):
    M=R((1,0,0),inc);p=v(*pel);return lambda x,y,z:p+M@v(x,y,z)
def dois(H,eixo=None): return lambda i:[A.poe(H[L],i['M'+L],i['E'+L]) for L in H]
def hal(): return {L:A.halter() for L,_ in LS}
TRONCO=np.array([not any(q in h.nomes[i] for q in('arm','hand','clav','index','middle','ring','pinky','thumb')) for i in h.W0.argmax(1)])
def corpo_todo(P,i): return np.r_[P[TRONCO],i['roupa']]
def encosta(P,o,d,raio,larg):
    """distância a partir de o=(y,z), na direção d, em que um cilindro deitado (eixo X) deixa de tocar o corpo"""
    q=P[np.abs(P[:,0])<larg][:,1:]-np.array(o);d=np.array(d)/np.linalg.norm(d);a=q@d;b=np.abs(q@np.array([-d[1],d[0]]));k=b<raio
    return (a[k]+np.sqrt(raio**2-b[k]**2)).max() if k.any() else 0
def curva(T,Y):
    from scipy.interpolate import CubicSpline
    from scipy.ndimage import gaussian_filter1d as g
    f=CubicSpline(T,np.stack([g(np.array(Y)[:,i],1.8,mode='nearest') for i in range(3)],1));return lambda t:f(t)
def pendura(pose,x,raio=.026,larg=.24,n=20):
    """caminho da barra pendurada nos braços esticados, rente às pernas mas sempre na frente delas"""
    T=np.linspace(0,1,n+1);Y=[];L=(h.rep['_l']['lu']+h.rep['_l']['lf'])*.996+.088;c=v(0,-.15,.5);SS=[]
    for t in T:
        for _ in range(5):
            P,i=h.posa(pose(t,c));S=i['S_l'];y=-encosta(corpo_todo(P,i),(0,c[2]),(-1,0),raio,larg);c=v(0,y,S[2]-np.sqrt(max(.01,L*L-(S[0]-x)**2-(S[1]-y)**2)))
        Y.append(c);SS.append(S)
    # alisa só o vai e vem; a altura sai do braço esticado
    fy=curva(T,Y);SS=np.array(SS);Z=[]
    for t,S in zip(T,SS): y=fy(t)[1];Z.append(v(0,y,S[2]-np.sqrt(max(.01,L*L-(S[0]-x)**2-(S[1]-y)**2))))
    h.avisos.clear()
    from scipy.interpolate import CubicSpline
    f=CubicSpline(T,np.array(Z));return lambda t:f(t)
APY,APZ,PZ=.038,.567,.045
EX={}
def ex(k,nome,musc,cam,foco,lente=50,seg=1.35,mais=()):
    def d(f): EX[k]=dict(nome=nome,musc=musc,cam=cam,foco=foco,lente=lente,seg=seg,monta=f,mais=mais);return f
    return d
@ex('agachamento','Agachamento livre',['quadriceps','gluteo'],(2.2,-3.1,1.25),(0,.05,.93),44)
def _():
    b=A.barra();apoio=v(0,APY,APZ)
    def q(t):
        inc=4+34*t;pel=mix((0,.02,.965),(0,.30,.50),t)
        p=dict(pelve=pel,incl=inc,col=(-5,0,0),pesc=-inc*.45,pes={L:em(torn=(s*.19,.03,.075),ponta=(s*.42,-1,0),polo=(s*.50,-1,.05)) for L,s in LS})
        M=R((1,0,0),inc)@R((1,0,0),-5);c=pel+M@apoio;p['maos']={L:em(alvo=c+v(s*.47,0,0),eixo=(-s,0,0),polo=M@v(s*.45,.50,-1),dir=M@v(-s*.05,.10,1),pega=.03,ergue=3,prot=-8) for L,s in LS}
        A.poe(b,c);return p
    return q
@ex('supino_reto','Supino reto com barra',['peito'],(2.5,-2.0,1.45),(0,.02,.70),46,mais=('triceps','ombro_f'))
def _():
    A.banco_reto(-.45,.72,.44);b=A.barra()
    for s in(-1,1): A.caixa((.07,.07,1.02),(s*.52,.80,.51),mt='cinza');A.caixa((.07,.5,.05),(s*.52,.74,.025),mt='cinza');A.caixa((.05,.10,.03),(s*.52,.745,1.0),mt='aco')
    A.caixa((1.1,.06,.06),(0,.82,.25),mt='cinza')
    def corpo(c): return dict(pelve=(0,-.27,.535),incl=-84,col=(-12,0,0),pesc=10,pes={L:em(torn=(s*.30,-.62,.075),ponta=(s*.25,-1,0),polo=(s*.55,-.6,1)) for L,s in LS},maos={L:em(alvo=c+v(s*.415,0,0),eixo=(-s,0,0),polo=(s*1,-.75,-.75),dir=(0,.0,1),prot=-6,ergue=-3) for L,s in LS})
    # a barra desce até um dedo de encostar no peito
    P,i=h.posa(corpo(v(0,.055,.76)));z0=.5+encosta(P[TRONCO],(.055,.5),(0,1),.016,.17)+.008;h.avisos.clear()
    def q(t): c=mix((0,.055,z0),(0,.29,1.112),t);A.poe(b,c);return corpo(c)
    return q
@ex('rosca_direta','Rosca direta com barra',['biceps'],(2.2,-3.0,1.35),(0,-.05,.93),44)
def _():
    b=A.barra_curta()
    def q(t):
        g=np.radians(24+94*t);k=np.radians(6+2*t)
        return dict(pelve=(0,0,.975),incl=2,col=(-2,0,0),pes=pes(.13),maos={L:em(fk=(v(s*.06,-np.sin(k),-np.cos(k)),v(s*.05,-np.sin(g),-np.cos(g))),eixo=(s,0,0),polo=(0,1,0)) for L,s in LS},depois=lambda i:A.poe(b,(i['M_l']+i['M_r'])/2))
    return q
@ex('elevacao_lateral','Elevação lateral',['ombro_l'],(1.5,-3.6,1.35),(0,0,.925),43,mais=('trap_sup',))
def _():
    H={L:A.halter() for L,_ in LS}
    def q(t):
        g=np.radians(9+79*t);m={}
        for L,s in LS:
            d=v(s*np.sin(g),-.14*np.sin(g)-.02,-np.cos(g));f=un(d+v(0,-.24,0));m[L]=em(fk=(d,f),eixo=un(v(-s*.12,-1,-.12*t)),torc=-40)
        return dict(pelve=(0,0,.975),incl=3,pes=pes(.12),maos=m,depois=lambda i:[A.poe(H[L],i['M'+L],i['E'+L]) for L in H])
    return q

@ex('supino_inclinado','Supino inclinado com halteres',['peito_sup','peito'],(2.5,-2.3,1.5),(0,-.02,.80),46,mais=('ombro_f','triceps'))
def _():
    pel=(0,-.16,.545);T=loc(pel,-58);A.encosto(T,-58,.86);A.estofo((.32,.36,.075),(0,-.26,.43),R((1,0,0),-8));A.pe_banco(-.26,.42);A.tubo((0,.40,.10),T(0,.2,.55),.03,'cinza');H=hal();_,YI,ZI=T(.21,-.03,.465)
    def q(t): return dict(pelve=pel,incl=-58,col=(-10,0,0),pesc=8,pes={L:em(torn=(s*.25,-.66,.075),ponta=(s*.25,-1,0),polo=(s*.4,-.6,1)) for L,s in LS},maos={L:em(alvo=mix(v(s*.45,YI-.07,ZI+.125),v(s*.17,YI-.02,ZI+.615),t)+v(s*.05*np.sin(np.pi*t),0,0),eixo=(-s,0,0),polo=(s*1,-.55,-.75),dir=(0,0,1),prot=-6+8*t) for L,s in LS},depois=dois(H))
    return q
@ex('crucifixo','Crucifixo com halteres',['peito'],(2.3,-2.4,1.75),(0,.0,.72),46,mais=('ombro_f',))
def _():
    A.banco_reto(-.45,.72,.44);H=hal()
    def q(t):
        g=np.radians(-6+88*t);m={}
        for L,s in LS:
            d=v(s*np.cos(g),-.10,np.sin(g));f=un(d+(.42-.12*t)*v(-s*np.sin(g),0,np.cos(g)));m[L]=em(fk=(d,f),eixo=orto(v(0,1,0),f),prot=-8+12*t,polo_=1,polo=(s*.0,-.0,0)+un(d-f))
        return dict(pelve=(0,-.27,.535),incl=-84,col=(-12,0,0),pesc=10,pes={L:em(torn=(s*.30,-.62,.075),ponta=(s*.25,-1,0),polo=(s*.55,-.6,1)) for L,s in LS},maos=m,depois=dois(H))
    return q
@ex('voador','Voador (peck deck)',['peito'],(1.7,-3.1,1.55),(0,.0,.93),42,mais=('ombro_f',))
def _():
    pel=(0,.10,.60);T=loc(pel,-6);A.encosto(T,-6,.80);A.estofo((.36,.42,.08),(0,-.03,.465));A.caixa((.10,.10,.42),(0,.02,.21),mt='cinza');A.caixa((.6,.9,.05),(0,.15,.025),mt='cinza');A.caixa((.10,.09,1.95),(0,.42,.975),mt='cinza');A.caixa((.62,.10,.08),(0,.30,1.92),mt='cinza');A.caixa((.08,.3,.08),(0,.36,1.92),mt='cinza')
    piv={L:v(s*.24,.12,1.88) for L,s in LS};br={L:(A.cil(.024,'cinza'),A.cil(.024,'cinza'),A.cil(.019,'borracha')) for L in piv}
    def dep(i):
        for L in piv:
            M=i['M'+L];c=v(M[0],M[1],1.88);k=un(v(*(c-piv[L])[:2],0));o=c+k*.05;A.liga(br[L][0],piv[L],o);A.liga(br[L][1],o,v(o[0],o[1],M[2]+.11));A.liga(br[L][2],M+v(0,0,.13),M-v(0,0,.09))
    def q(t):
        a=np.radians(-8+92*t);m={}
        for L,s in LS:
            d=v(s*np.cos(a),-np.sin(a),-.12);f=un(d+.30*v(-s*np.sin(a),-np.cos(a),0)+v(0,0,.10));m[L]=em(fk=(d,f),eixo=orto(v(0,0,1),f),prot=-8+14*t)
        return dict(pelve=pel,incl=-6,pesc=4,pes={L:em(torn=(s*.20,-.42,.075),ponta=(s*.25,-1,0),polo=(s*.3,-1,.6)) for L,s in LS},maos=m,depois=dep)
    return q
@ex('crossover','Crossover na polia alta',['peito'],(1.2,-3.7,1.45),(0,0,.98),42,mais=('ombro_f',))
def _():
    cb={L:A.cil(.0045,'cabo') for L,_ in LS};pg={L:A.cil(.016,'borracha') for L,_ in LS};tr={L:(A.cil(.005,'aco'),A.cil(.005,'aco')) for L,_ in LS}
    for _,s in LS: A.caixa((.09,.12,2.25),(s*1.28,.25,1.12),mt='cinza');A.caixa((.4,.5,.05),(s*1.35,.25,.025),mt='cinza');A.polia((s*1.20,.18,2.02),(0,1,0))
    A.caixa((2.65,.09,.08),(0,.25,2.24),mt='cinza')
    def dep(i):
        for L,s in LS:
            M,E=i['M'+L],i['E'+L];k=v(s*1.20,.18,1.99);o=M+un(k-M)*.13;H,D=i['H'+L],un(i['H'+L]-i['C'+L]);w=(o-H)-D*((o-H)@D);o=o-w+un(w)*max(np.linalg.norm(w),.06);A.liga(pg[L],M-E*.06,M+E*.06);A.liga(tr[L][0],M-E*.06,o);A.liga(tr[L][1],M+E*.06,o);A.liga(cb[L],o,k)
    # as mãos correm num arco de raio constante em volta do ombro: o cotovelo fica levemente dobrado do começo ao fim
    d0,d1=un(v(.97,.10,.05)),un(v(-.262,-.59,-.70));w=np.arccos(d0@d1);meio=un(v(.55,-.75,-.20))
    def q(t):
        m={}
        for L,s in LS:
            # curva pela frente do corpo
            d=un((1-t)**2*d0+2*t*(1-t)*meio*1.0+t*t*d1);d=v(s*d[0],d[1],d[2]);m[L]=em(rel=d*.612,eixo=un(v(s*.10*(1-t),-.5-.1*t,.85)),polo=(s*1,.55-.2*t,.30-.1*t),prot=-6+18*t)
        return dict(pelve=(0,.04,.93),incl=11,col=(4,0,0),pesc=-6,pes={'_l':em(torn=(.12,-.24,.075),ponta=(.1,-1,0),polo=(.1,-1,0)),'_r':em(torn=(-.13,.34,.105),ponta=(-.12,-1,0),polo=(-.1,-1,0),bico=16,dedao=16)},maos=m,depois=dep)
    return q
@ex('flexao','Flexão de braço',['peito'],(1.75,-2.75,.50),(0,.10,.36),45,mais=('triceps','ombro_f'))
def _():
    A.cena.luz((.9,-2.3,.12),(0,-.25,.35),.7,22)
    def q(t):
        Hs=.245+.316*t;an=v(0,.98,.172);th=np.degrees(np.arcsin((Hs-.172)/1.37));k=R((1,0,0),90-th)@v(0,0,1);pel=an+k*.90;y=-.31
        return dict(pelve=pel,incl=90-th,col=(0,0,0),pesc=-14,pes={L:em(torn=(s*.10,.98,.172),ponta=(0,-.12,-1),cima=(0,-1,.12),polo=(0,-.1,-1),bico=0,dedao=72) for L,s in LS},maos={L:em(alvo=(s*.36,y,.0),eixo=(-s,0,0),polo=(s*.8,1,.35),dir=(s*.1,-1,0),pega=.024,fecha=.08,dedos=(-130,40,30),polegar=-15) for L,s in LS})
    return q
@ex('puxada_frente','Puxada alta',['dorsal'],(2.0,3.1,1.65),(0,-.10,1.12),42,mais=('biceps','romboide'))
def _():
    A.torre(-.78,2.3);A.caixa((.08,.80,.07),(0,-.42,2.30),mt='cinza');A.polia((0,-.13,2.22));A.estofo((.34,.36,.08),(0,.03,.46));A.caixa((.09,.09,.42),(0,.0,.21),mt='cinza');A.caixa((.09,.95,.05),(0,-.35,.03),mt='cinza');A.rolo((-.26,-.27,.70),(.26,-.27,.70),.06);A.tubo((0,-.27,.70),(0,-.74,.78),.022,'cinza')
    b=A.puxador(1.12);cb=A.cil(.0045,'cabo')
    def q(t):
        c=mix((0,-.10,1.765),(0,-.075,1.085),t)+v(0,-.075*np.sin(np.pi*t),0);inc=-1-12*t
        def dep(i): A.poe(b,c);A.liga(cb,c+v(0,0,.08),(0,-.13,2.17))
        return dict(pelve=(0,.04,.60),incl=inc,col=(-6*t,0,0),pesc=4-6*t,pes={L:em(torn=(s*.17,-.30,.075),ponta=(s*.2,-1,0),polo=(s*.15,-1,.8)) for L,s in LS},maos={L:em(alvo=c+v(s*.44,0,-.022),eixo=un(v(-s,0,.29)),polo=(s*(1-.45*t),.3-.1*t,-1),dir=(0,-.1,1),ergue=9-14*t,prot=2-10*t) for L,s in LS},depois=dep)
    return q
@ex('pulldown','Pulldown',['dorsal'],(2.9,-1.75,1.45),(0,-.42,.96),35.5,mais=('triceps','ombro_t'))
def _():
    A.torre(-1.66,2.3);A.caixa((.08,.50,.07),(0,-1.43,2.30),mt='cinza');A.polia((0,-1.20,2.22))
    b=A.grupo([A.tubo((-.30,0,0),(.30,0,0),.0145),A.tubo((-.30,0,0),(-.15,0,0),.018,'borracha'),A.tubo((.15,0,0),(.30,0,0),.018,'borracha'),A.tubo((0,0,0),(0,0,.09),.009)]);cb=A.cil(.0045,'cabo');X=.225
    pelv=lambda t:(0,.21-.02*t,.925);inc=lambda t:55-15*t
    def corpo(t,c): return dict(pelve=pelv(t),incl=inc(t),col=(-9,0,0),pesc=-32+8*t,pes=pes(.13,.02,ab=.2),maos={L:em(alvo=c+v(s*X,0,0),eixo=(-s,0,0),polo=(s*1,.12*t,.10+.25*t),ergue=5-9*t,prot=8-10*t) for L,s in LS})
    # a barra desce num arco em volta do ombro, braço quase esticado, e só no fim os cotovelos abrem para ela chegar ao quadril
    L=(h.rep['_l']['lu']+h.rep['_l']['lf'])*.985+.088
    def ombro(t,c): P,i=h.posa(corpo(t,c));return P,i,i['S_l']
    fim=v(0,-.12,.95)
    for _ in range(6):
        P,i,S=ombro(1,fim);T_=loc(pelv(1),inc(1));o=T_(0,0,-.012);d=v(0,-1,0);fim=o+d*(encosta(corpo_todo(P,i),(o[1],o[2]),(d[1],d[2]),.0145,.31)+.004)
    r0=np.sqrt(L*L-(S[0]-X)**2);dv=fim-S;r1=np.hypot(dv[1],dv[2]);g1=np.arctan2(dv[2],-dv[1]);g0=np.radians(36);T=np.linspace(0,1,21);Y=[]
    for t in T:
        c=v(0,-.6,1.2);w=max(0,(t-.35)/.65)**2*(3-2*max(0,(t-.35)/.65))
        for _ in range(6): S=ombro(t,c)[2];r=np.sqrt(L*L-(S[0]-X)**2)*(1-w)+r1*w;g=g0+(g1-g0)*t;c=v(0,S[1]-r*np.cos(g),S[2]+r*np.sin(g))
        Y.append(c)
    h.avisos.clear();cam=curva(T,Y);print('fim',fim,np.degrees(g1),r0,r1)
    def q(t):
        c=cam(t);k=v(0,-1.20,2.17)
        def dep(i): d=un(k-c);A.poe(b,c,(1,0,0),d);A.liga(cb,c+d*.085,k)
        return {**corpo(t,c),'depois':dep}
    return q
@ex('remada_baixa','Remada baixa',['dorsal','romboide'],(2.6,1.9,1.45),(0,-.22,.62),44,mais=('biceps','ombro_t'))
def _():
    A.estofo((.34,.70,.08),(0,.04,.34));A.caixa((.09,1.5,.07),(0,-.42,.24),mt='cinza')
    for y in(.25,-1.05): A.caixa((.5,.07,.05),(0,y,.025),mt='cinza');A.caixa((.08,.08,.24),(0,y,.12),mt='cinza')
    A.torre(-1.25,1.75);A.polia((0,-1.12,.62))
    for s in(-1,1): A.caixa((.13,.03,.30),(s*.15,-.926,.40),R((1,0,0),-14),mt='preto')
    A.tubo((-.2,-.93,.33),(.2,-.93,.33),.02,'cinza');cb=A.cil(.0045,'cabo');pg=[A.cil(.015,'borracha') for _ in LS];tr=[A.cil(.007,'aco') for _ in range(4)]
    def q(t):
        c=mix((0,-.835,.775),(0,-.185,.715),t)
        def dep(i):
            o=c+v(0,-.15,-.0);A.liga(cb,o,(0,-1.12,.675))
            for j,(L,s) in enumerate(LS): M=i['M'+L];A.liga(pg[j],M-v(0,0,.07),M+v(0,0,.07));A.liga(tr[2*j],M-v(0,0,.07),o);A.liga(tr[2*j+1],M+v(0,0,.07),o)
        return dict(pelve=(0,.06,.485),incl=18-22*t,col=(10-18*t,0,0),pesc=-12+12*t,pes={L:em(torn=(s*.15,-.775,.40),ponta=(s*.06,-.24,1),cima=(0,1,.24),polo=(s*.15,-.2,1)) for L,s in LS},maos={L:em(alvo=c+v(s*(.055+.01*t),0,0),eixo=(0,0,1),polo=(s*(.32+.30*t),1,-.35),prot=14-26*t,ergue=2-4*t) for L,s in LS},depois=dep)
    return q
@ex('remada_curvada','Remada curvada com barra',['dorsal','romboide'],(2.9,.75,1.85),(0,-.06,.70),46,mais=('biceps','ombro_t'))
def _():
    b=A.barra(1.95)
    pel=(0,.20,.875);T=loc(pel,56)
    def q(t):
        c=mix((0,-.20,.502),T(0,-.165,.17),t)
        return dict(pelve=pel,incl=56,col=(-8,0,0),pesc=-22,pes=pes(.14,.0,ab=.2,polo=(.2,-1,.1)),maos={L:em(alvo=c+v(s*.30,0,0),eixo=(-s,0,0),polo=(s*.35,1,.7),prot=12-24*t) for L,s in LS},depois=lambda i:A.poe(b,c))
    return q
@ex('remada_unilateral','Remada unilateral com halter',['dorsal'],(2.75,.35,1.95),(-.02,.03,.62),46,mais=('romboide','biceps'))
def _():
    A.banco_reto(-.68,.80,.44);H=A.halter(.075,.095);pel=(.05,.16,.895)
    def q(t):
        c=mix((.29,-.33,.306),(.358,-.07,.79),t)
        return dict(pelve=pel,incl=80,lado=0,col=(-8,0,-5*t),pesc=-14,pes={'_l':em(torn=(.30,.30,.075),ponta=(.2,-1,0),polo=(.15,-1,.1)),'_r':em(torn=(-.07,.62,.50),ponta=(0,1,-.12),cima=(0,-.1,-1),polo=(0,-1,-.6),bico=0)},maos={'_l':em(alvo=c,eixo=(0,-1,0),polo=(.2,1,.6),prot=14-24*t),'_r':em(alvo=(-.10,-.40,.442),eixo=(1,0,0),polo=(-.3,1,0),dir=(0,-1,0),pega=.024,fecha=.08,dedos=(-130,40,30),polegar=-15)},depois=lambda i:A.poe(H,i['M_l'],(0,-1,0)))
    return q
@ex('barra_fixa','Barra fixa',['dorsal'],(1.7,3.5,1.75),(0,0,1.40),40,mais=('biceps','romboide'))
def _():
    A.tubo((-.85,0,2.22),(.85,0,2.22),.017)
    for s in(-1,1): A.caixa((.08,.08,2.32),(s*.86,0,1.16),mt='cinza');A.caixa((.08,.9,.05),(s*.86,0,.025),mt='cinza')
    def q(t):
        S=mix((0,.02,1.550),(0,.10,1.965),t);inc=-4-12*t;pel=S-R((1,0,0),inc)@v(0,0,.465);kn=pel+v(0,-.04-.05*t,-.01)
        return dict(pelve=pel,incl=inc,pesc=-4-6*t,pes={L:em(torn=pel+v(s*.07,.34,-.60),ponta=(0,.55,-1),cima=(0,-1,-.55),polo=(s*.1,-1,-.2),bico=0) for L,s in LS},maos={L:em(alvo=(s*.46,0,2.22),eixo=(-s,0,0),polo=(s*1,.3,-.9),dir=(0,0,1),ergue=11-17*t,prot=2-8*t) for L,s in LS})
    return q
@ex('levantamento_terra','Levantamento terra',['gluteo','posterior','lombar'],(3.0,1.35,1.4),(0,-.10,.80),36,mais=('quadriceps','dorsal'))
def _():
    b=A.barra(2.0)
    def pose(t,c):
        inc=58*(1-t)**1.0;pel=v(0,.35*(1-t)**1.1+.01,.605+.37*t**.92)
        return dict(pelve=pel,incl=inc,col=(-4,0,0),pesc=-.48*inc,pes=pes(.12,ab=.14,polo=(.12,-1,.05)),maos={L:em(alvo=c+v(s*.32,0,0),eixo=(-s,0,0),polo=(s*.3,1,0)) for L,s in LS})
    f=pendura(pose,.32)
    def q(t): c=f(t);return dict(pose(t,c),depois=lambda i:A.poe(b,c))
    return q
@ex('desenvolvimento','Desenvolvimento com halteres',['ombro_f','ombro_l'],(1.9,-3.1,1.55),(0,.0,.93),41,mais=('triceps',))
def _():
    pel=(0,.06,.565);T=loc(pel,-7);A.encosto(T,-7,.80);A.estofo((.34,.40,.075),(0,-.06,.435));A.pe_banco(-.15,.38);A.tubo((0,.36,.1),T(0,.2,.5),.03,'cinza');H=hal()
    def q(t):
        g=np.radians(-20+99*t);m={}
        for L,s in LS: d=v(s*np.cos(g),-.34*np.cos(g),np.sin(g));m[L]=em(fk=(d,un(v(s*.10*(1-t)-s*.10*t,-.05*(1-t),1))),eixo=(-s,0,0),polo_=1,polo=(s*.6,-.3,-1),ergue=4*t)
        return dict(pelve=pel,incl=-7,col=(-3,0,0),pesc=5,pes={L:em(torn=(s*.24,-.46,.075),ponta=(s*.3,-1,0),polo=(s*.4,-1,.6)) for L,s in LS},maos=m,depois=dois(H))
    return q
@ex('elevacao_frontal','Elevação frontal',['ombro_f'],(2.7,-2.6,1.4),(0,-.12,.925),43,mais=('trap_sup',))
def _():
    H=hal()
    def q(t):
        g=np.radians(17+71*t);m={}
        for L,s in LS: d=v(s*.10,-np.sin(g),-np.cos(g));f=un(d+.14*v(-s*.4,-np.cos(g),np.sin(g)));m[L]=em(fk=(d,f),eixo=orto(v(-s,-.25*(1-t),0),f))
        return dict(pelve=(0,.01,.975),incl=1-3*t,pes=pes(.12),maos=m,depois=dois(H))
    return q
@ex('crucifixo_inverso','Crucifixo inverso',['ombro_t','romboide'],(1.55,-2.4,2.55),(0,-.05,.70),46,mais=('trapezio',))
def _():
    H=hal();pel=(0,.22,.88)
    def q(t):
        g=np.radians(8+80*t);m={}
        for L,s in LS: d=v(s*np.sin(g),-.10,-np.cos(g));f=un(d+.32*v(-s*np.cos(g),0,-np.sin(g)));m[L]=em(fk=(d,f),eixo=orto(v(0,-1,0),f),prot=12-26*t)
        return dict(pelve=pel,incl=66,col=(-6,0,0),pesc=-18,pes=pes(.14,polo=(.2,-1,.1)),maos=m,depois=dois(H))
    return q
@ex('encolhimento','Encolhimento com halteres',['trap_sup'],(1.7,3.2,1.6),(0,0,.93),43)
def _():
    H={L:A.halter(.075,.095) for L,_ in LS}
    def q(t): return dict(pelve=(0,0,.975),incl=3,pesc=2-5*t,pes=pes(.12),maos={L:em(fk=(v(s*.20,0,-1),v(s*.05,-.06,-1)),eixo=(0,-1,0),ergue=-7+28*t) for L,s in LS},depois=dois(H))
    return q

def barra_w(): return A.barra(1.15,.125,1,.80,.04)
def perto_cabeca(t,ab=.13): return {L:em(rel=(-s*.045-s*0,-.085,.235),eixo=(-s*.3,.2,1),eixo_rel=1,polo=(s*1,-.25,.1),) for L,s in LS}
@ex('rosca_alternada','Rosca alternada com halteres',['biceps'],(1.9,-3.1,1.4),(0,-.05,.925),43,seg=1.25)
def _():
    H=hal()
    def q(t):
        m={}
        for L,s in LS:
            k=t if s>0 else 1-t;g=np.radians(8+108*k);f=un(v(s*.05,-np.sin(g),-np.cos(g)));w=np.clip(k*2.2,0,1);w=w*w*(3-2*w)
            e=un(v(s*w,0,0)+(1-w)*v(0,-np.cos(g),np.sin(g))+v(0,-.02,0));m[L]=em(fk=(v(s*.28,-.10*k,-1),f),eixo=orto(e,f),torc=-90)
        return dict(pelve=(0,0,.975),incl=2,pes=pes(.12),maos=m,depois=dois(H))
    return q
@ex('rosca_martelo','Rosca martelo',['biceps','antebraco'],(2.3,-2.9,1.4),(0,-.05,.925),43)
def _():
    H=hal()
    def q(t):
        g=np.radians(8+106*t);m={}
        for L,s in LS: f=un(v(s*.03,-np.sin(g),-np.cos(g)));m[L]=em(fk=(v(s*.23,-.08*t,-1),f),eixo=orto(v(0,-np.cos(g),np.sin(g)),f),torc=-60)
        return dict(pelve=(0,0,.975),incl=2,pes=pes(.12),maos=m,depois=dois(H))
    return q
@ex('rosca_scott','Rosca Scott',['biceps'],(2.6,-2.3,1.5),(0,-.05,.80),46)
def _():
    b=barra_w();pel=(0,.24,.60);T=loc(pel,14);A.estofo((.32,.36,.08),(0,.26,.47));A.caixa((.08,.08,.44),(0,.26,.22),mt='cinza');A.caixa((.08,.95,.05),(0,.0,.025),mt='cinza');A.caixa((.08,.08,.62),(0,-.24,.31),mt='cinza');A.caixa((.48,.06,.05),(0,.44,.025),mt='cinza');A.caixa((.48,.06,.05),(0,-.45,.025),mt='cinza')
    # apoio inclinado sob os braços
    dd=un(v(0,-.66,-.75));nn=v(0,-.75,.66);o=v(0,.05,1.02);BB=np.stack([v(1,0,0),nn,-dd],1)
    pose=lambda f0:dict(pelve=pel,incl=14,col=(10,0,0),pesc=6,pes={L:em(torn=(s*.26,.02,.075),ponta=(s*.3,-1,0),polo=(s*.5,-1,.4)) for L,s in LS},maos={L:em(fk=(dd+v(-s*.02,0,0),f0),eixo=(s,0,0),polo=(0,.6,-1),prot=8) for L,s in LS})
    P,i=h.posa(pose(v(0,-.8,-.5)));braco=np.array([str(h.nomes[j]).startswith('upperarm') for j in h.W0.argmax(1)]);S=i['S_l']*v(0,1,1);qd=(P-S)@dd;qn=(P-S)@nn
    # a almofada encosta por baixo dos braços e começa logo à frente do peito
    alt=np.percentile(qn[braco&(qd>.14)&(qd<.24)],3)+.012;pt=TRONCO&(np.abs(P[:,0])<.27)&(qn<alt)&(qn>alt-.075);ini=qd[pt&(P[:,2]>.85)].max()+.004 if (pt&(P[:,2]>.85)).any() else .12
    fim_=.36;A.estofo((.56,.075,fim_-ini),S+dd*(ini+fim_)/2+nn*(alt-.0375),BB)
    def q(t):
        g=np.radians(-34+97*t);
        f0=v(0,-np.cos(g),np.sin(g))
        return dict(pelve=pel,incl=14,col=(10,0,0),pesc=6,pes={L:em(torn=(s*.26,.02,.075),ponta=(s*.3,-1,0),polo=(s*.5,-1,.4)) for L,s in LS},maos={L:em(fk=(dd+v(-s*.02,0,0),f0+v(0,0,0)),eixo=(s,0,0),polo=(0,.6,-1),prot=8) for L,s in LS},depois=lambda i:A.poe(b,(i['M_l']+i['M_r'])/2))
    return q
@ex('triceps_corda','Tríceps na corda',['triceps'],(2.9,1.35,1.4),(0,-.20,.955),39)
def _():
    A.torre(-1.0,2.2);A.caixa((.08,.42,.07),(0,-.80,2.17),mt='cinza');A.polia((0,-.56,2.08));cb=A.cil(.0045,'cabo');cd=[A.cil(.013,'claro') for _ in LS];no=[perna for perna in [A.perfil([(0,-.03),(.02,-.03),(.027,-.018),(.027,.018),(.02,.03),(0,.03)],'borracha') for _ in LS]]
    def q(t):
        g=np.radians(112-104*t);m={}
        for L,s in LS: f=un(v(s*(-.16+.36*t),-np.sin(g),-np.cos(g)));m[L]=em(fk=(v(s*.09,-.10,-1),f),eixo=orto(v(0,-np.cos(g),np.sin(g)),f),torc=-60)
        def dep(i):
            M=(i['M_l']+i['M_r'])/2;k=v(0,-.56,2.03);o=M+un(k-M)*.27;A.liga(cb,o,k)
            for j,(L,s) in enumerate(LS): P=i['M'+L]-i['E'+L]*.075;A.liga(cd[j],P,o);A.poe(no[j],P,(1,0,0),i['E'+L])
        return dict(pelve=(0,.06,.965),incl=12,pesc=-4,pes=pes(.12,.05),maos=m,depois=dep)
    return q
@ex('triceps_testa','Tríceps testa',['triceps'],(2.5,-1.7,1.5),(0,.10,.70),44)
def _():
    A.banco_reto(-.45,.72,.44);b=barra_w()
    def q(t):
        k=np.radians(118-114*t)
        return dict(pelve=(0,-.27,.535),incl=-84,col=(-12,0,0),pesc=10,pes={L:em(torn=(s*.30,-.62,.075),ponta=(s*.25,-1,0),polo=(s*.55,-.6,1)) for L,s in LS},maos={L:em(fk=(v(-s*.06,.10,1),v(-s*.02,np.sin(k),np.cos(k))),eixo=(-s,0,0),polo=(0,-1,.2)) for L,s in LS},depois=lambda i:A.poe(b,(i['M_l']+i['M_r'])/2))
    return q
@ex('triceps_banco','Tríceps no banco',['triceps'],(2.95,.75,1.35),(0,-.20,.50),46,mais=('ombro_f','peito'))
def _():
    A.estofo((1.15,.32,.075),(0,.30,.4025));A.caixa((.95,.06,.05),(0,.30,.34),mt='cinza')
    for s in(-1,1): A.caixa((.06,.06,.34),(s*.40,.30,.17),mt='cinza');A.caixa((.06,.44,.04),(s*.40,.30,.02),mt='cinza')
    def q(t):
        pel=mix((0,-.075,.235),(0,-.02,.445),t)
        return dict(pelve=pel,incl=-2+4*t,pesc=2,pes={L:em(torn=(s*.10,-.80,.075),ponta=(s*.15,-.55,1),cima=(0,.9,.5),polo=(0,-.3,1),bico=0) for L,s in LS},maos={L:em(alvo=(s*.25,.20,.44),eixo=(-s,0,0),polo=(s*.12,1,.1),dir=(0,-1,0),pega=.024,palma=.07,fecha=.35,dedos=(40,60,30),polegar=0,ergue=8-10*t) for L,s in LS})
    return q
@ex('leg_press','Leg press 45°',['quadriceps','gluteo'],(3.0,-.75,1.25),(0,-.02,.70),41)
def _():
    pel=v(0,.42,.40);T=loc(pel,-48);A.encosto(T,-48,.82,.40,-.04,.15);A.estofo((.40,.30,.08),(0,.22,.30),R((1,0,0),-22));dd=v(0,-np.sqrt(.5),np.sqrt(.5));nn=v(0,np.sqrt(.5),np.sqrt(.5))
    for s in(-1,1):
        A.tubo((s*.36,.36,.05),v(s*.36,.36,.05)+dd*1.75,.028,'aco');A.tubo((s*.36,.62,.03),(s*.36,-.90,.03),.032,'cinza');A.tubo((s*.36,-.86,.03),(s*.36,-.86,1.27),.032,'cinza');A.tubo((s*.30,.40,.03),(s*.30,.40,.40),.018,'cinza');A.tubo((s*.30,.50,.40),(s*.30,.30,.40),.017,'borracha')
    for y in(.60,-.86): A.tubo((-.36,y,.03),(.36,y,.03),.032,'cinza')
    A.tubo((-.36,-.86,1.27),(.36,-.86,1.27),.032,'cinza');A.tubo((0,.60,.03),T(0,.19,.42),.035,'cinza')
    B=np.stack([v(1,0,0),dd,nn],1);pl=A.caixa((.66,.03,.60),(0,0,0),B,'preto');dc=[]
    for s in(-1,1):
        dc.append((A.cil(.026,'aco'),s,0))
        for j in range(2): dc.append((A.anilha(.17),s,j))
    from mathutils import Matrix
    def q(t):
        L_=.50+.365*t;c=pel+v(0,-.0,.02)+dd*L_
        def dep(i):
            o=c+dd*(.075+.016)-nn*.03;pl.matrix_world=Matrix.Translation(o)@Matrix(B.tolist()).to_4x4()
            for ob,s,j in dc:
                if ob.name.startswith('a') and len(ob.data.vertices)<200: A.liga(ob,o+v(s*.30,0,0)+dd*.13-nn*.10,o+v(s*.56,0,0)+dd*.13-nn*.10)
                else: ob.matrix_world=Matrix.Translation(o+v(s*(.42+j*.05),0,0)+dd*.13-nn*.10)@Matrix.Rotation(np.pi/2,4,'Y')
        return dict(pelve=pel,incl=-48,col=(6,0,0),pesc=10,pes={L:em(torn=c+v(s*.17,0,0)-nn*.0,ponta=nn+v(s*.22,0,0),cima=-dd,polo=(s*.42,.25,1)) for L,s in LS},maos={L:em(alvo=(s*.30,.40,.40),eixo=(0,-1,0),polo=(s*1,.6,.2),dir=(0,-.2,-1)) for L,s in LS},depois=dep)
    return q
def cadeira(T,inc,y=0,z=.46):
    A.encosto(T,inc,.72,.36);A.estofo((.40,.40,.085),(0,y-.135,z));A.caixa((.10,.10,z-.05),(0,y+.02,(z-.05)/2),mt='cinza');A.caixa((.50,1.0,.05),(0,y-.05,.025),mt='cinza');A.tubo((0,y+.10,.05),T(0,.21,.45),.032,'cinza')
@ex('cadeira_extensora','Cadeira extensora',['quadriceps'],(2.6,-2.1,1.3),(0,-.18,.72),46)
def _():
    pel=v(0,.10,.595);T=loc(pel,-12);A.encosto(T,-12,.72,.36);A.estofo((.40,.40,.085),(0,-.035,.455));A.caixa((.10,.10,.40),(0,.12,.20),mt='cinza');A.caixa((.50,.62,.05),(0,.16,.025),mt='cinza');A.tubo((0,.20,.05),T(0,.21,.45),.032,'cinza')
    for s in(-1,1): A.tubo((s*.235,.14,.47),(s*.235,-.08,.47),.017,'borracha')
    # o braço da máquina gira por fora do joelho; nada passa por baixo ou por dentro das pernas
    kn=v(0,-.335,.555);X=.285;A.tubo((X,.08,.40),(X,kn[1],kn[2]),.026,'cinza');A.tubo((0,.08,.40),(X,.08,.40),.026,'cinza');A.tubo((X-.03,kn[1],kn[2]),(X+.05,kn[1],kn[2]),.042,'aco')
    ba=A.cil(.022,'cinza');ro=A.rolo((0,0,0),(0,0,1),.042);rol=.1;b2=A.cil(.016,'aco')
    def q(t):
        g=np.radians(-6+84*t);k=v(0,-np.sin(g),-np.cos(g));fr=v(0,-np.cos(g),np.sin(g))
        def dep(i):
            G=(i['G_l']+i['G_r'])/2;kk=un((i['T_l']+i['T_r'])/2-G);n=v(0,kk[2],-kk[1]);P=(i['T_l']+i['T_r'])/2-kk*.085;P=P+n*rol
            A.liga(ro,P-v(.20,0,0),P+v(.20,0,0));A.liga(b2,P+v(.19,0,0),P+v(X+.03,0,0));A.liga(ba,(X+.03,kn[1],kn[2]),P+v(X+.03,0,0))
        return dict(pelve=pel,incl=-12,pesc=6,pes={L:em(torn=joelho(pel,-12,L,v(s*.02,-1,.0))+k*h.rep[L]['ls'],ponta=fr+v(s*.12,0,0),cima=-k,polo=(0,-.2,1),bico=8) for L,s in LS},maos={L:em(alvo=(s*.235,.02,.47),eixo=(0,-1,0),polo=(s*.5,1,0),dir=(0,-.1,-1)) for L,s in LS},depois=dep)
    # quanto o rolo fica à frente do tornozelo: encosta na canela e no peito do pé
    P,i=h.posa(q(0));T_=(i['T_l']+i['T_r'])/2;kk=un(T_-(i['G_l']+i['G_r'])/2);n_=v(0,kk[2],-kk[1]);rol=encosta(P[TRONCO],(T_-kk*.085)[1:],n_[1:],.042,.26)+.002
    return q
@ex('mesa_flexora','Mesa flexora',['posterior'],(2.5,1.9,1.45),(0,.18,.62),46,mais=('panturrilha',))
def _():
    A.estofo((.42,.62,.085),(0,-.40,.555),R((1,0,0),3));A.estofo((.42,.56,.085),(0,.22,.535),R((1,0,0),-5));A.caixa((.09,1.35,.07),(0,-.05,.44),mt='cinza')
    for y in(-.62,.42): A.caixa((.08,.08,.42),(0,y,.21),mt='cinza');A.caixa((.52,.07,.05),(0,y,.025),mt='cinza')
    A.caixa((.09,1.05,.05),(0,-.1,.05),mt='cinza');pel=v(0,.02,.722);ba=A.cil(.024,'cinza');ro=A.rolo((0,0,0),(0,0,1),.05);b2=A.cil(.018,'aco')
    PM=v(.25,-.86,.385);EM=un(v(0,-.62,.78))
    for s in(-1,1): c=PM*v(s,1,1);A.tubo(c-EM*.075,c+EM*.075,.017,'borracha');A.tubo((s*.0,-.68,.44),(s*.17,-.70,.40),.016,'cinza');A.tubo((s*.17,-.70,.40),c-EM*.08,.016,'cinza')
    for s in(-1,1): A.tubo((s*.25,.42,.44),(s*.25,.47,.60),.026,'cinza')
    A.tubo((-.25,.42,.44),(.25,.42,.44),.026,'cinza')
    def q(t):
        g=np.radians(4+106*t);k=v(0,np.cos(g),np.sin(g));fr=v(0,np.sin(g),-np.cos(g))
        def dep(i):
            G=(i['G_l']+i['G_r'])/2;P=G+k*.385-fr*.10;A.liga(ro,P-v(.22,0,0),P+v(.22,0,0));A.liga(ba,(-.25,.47,.60),P+v(-.25,0,0));A.liga(b2,P+v(-.257,0,0),P+v(.2,0,0))
        return dict(pelve=pel,incl=88,col=(0,0,0),pesc=-22,pes={L:em(torn=pel+v(s*.115,.433,-.045)+k*.468,ponta=fr,cima=-k,polo=(0,0,-1),bico=18) for L,s in LS},maos={L:em(alvo=PM*v(s,1,1),eixo=EM,polo=(s*1,.1,-.35)) for L,s in LS},depois=dep)
    return q
@ex('stiff','Stiff com barra',['posterior','gluteo'],(2.8,1.7,1.35),(0,.0,.91),41,mais=('lombar',))
def _():
    b=A.barra(1.95)
    def pose(t,c): return dict(pelve=mix((0,0,.975),(0,.25,.925),t),incl=3+76*t,col=(-6*t,0,0),pesc=-.25*(3+76*t),pes=pes(.11,ab=.12,polo=(.1,-1,.05)),maos={L:em(alvo=c+v(s*.27,0,0),eixo=(-s,0,0),polo=(s*.3,1,0)) for L,s in LS})
    f=pendura(pose,.27)
    def q(t): c=f(t);return dict(pose(t,c),depois=lambda i:A.poe(b,c))
    return q
@ex('afundo','Afundo com halteres',['quadriceps','gluteo'],(2.9,-1.6,1.3),(0,-.02,.86),39)
def _():
    H=hal()
    def q(t):
        pel=mix((0,.02,.855),(0,.04,.535),t)
        return dict(pelve=pel,incl=4+3*t,pes={'_l':em(torn=(.11,-.40,.075),ponta=(.08,-1,0),polo=(.05,-1,.1)),'_r':em(torn=(-.11,.50+.02*t,.14+.045*t),ponta=(-.03,-1,0),polo=(-.03,-1,-.2),bico=42+18*t,dedao=42+18*t)},maos={L:em(fk=(v(s*.20,.02,-1),v(s*.05,-.08,-1)),eixo=(0,-1,0)) for L,s in LS},depois=dois(H))
    return q
@ex('elevacao_pelvica','Elevação pélvica',['gluteo'],(3.05,-1.05,1.1),(0,-.02,.36),46,mais=('posterior',))
def _():
    A.estofo((1.05,.32,.075),(0,.52,.3225));A.caixa((.90,.06,.05),(0,.52,.26),mt='cinza')
    for s in(-1,1): A.caixa((.06,.06,.26),(s*.38,.52,.13),mt='cinza');A.caixa((.06,.44,.04),(s*.38,.52,.02),mt='cinza')
    b=A.barra(1.62,.145,2,1.12);al=A.rolo((0,0,0),(1,0,0),.036)
    def pose(t,c):
        # desce até o quadril quase tocar o chão e sobe até o tronco ficar reto
        inc=-42.5-47.5*t;M=R((1,0,0),inc);pel=v(0,.40,.375)-M@v(0,.10,.36)
        return dict(pelve=pel,incl=inc,col=(6-6*t,0,0),pesc=10+20*t,cabeca=8,pes={L:em(torn=(s*.19,-.545,.075),ponta=(s*.35,-1,0),polo=(s*.42,-.6,1)) for L,s in LS},maos={L:em(alvo=c+v(s*.36,0,0),eixo=(-s,0,0),polo=(s*1,.7,-.2)) for L,s in LS})
    # a barra mora no quadril: gira junto com a bacia, sempre encostada nela, sem correr para as coxas
    T_=np.linspace(0,1,21);Y=[]
    for t in T_:
        p=pose(t,v(0,0,.6));P,i=h.posa(p);M=R((1,0,0),p['incl']);C=corpo_todo(P,i);d=M@v(0,-1,0);op=[]
        for z in np.arange(.05,.16,.005): o=v(*p['pelve'])+M@v(0,0,z);y=encosta(C,o[1:],d[1:],.027,.16);op.append((y+.4*(z-.05),z,y))
        _,z,y=min(op);Y.append(v(*p['pelve'])+M@v(0,-y,z));tr=M@v(0,0,1);cx=un((i['G_l']+i['G_r']-i['A_l']-i['A_r'])*v(0,1,1))
        if 0: print('barra ao quadril',t,round(float(np.linalg.norm(Y[-1]-(i['A_l']+i['A_r'])/2)),3),'chao',round(float(i['roupa'][:,2].min()),3),'coxa-tronco',round(float(np.degrees(np.arccos(cx@tr)))),(M.T@(Y[-1]-v(*p['pelve']))).round(3))
    h.avisos.clear();f=curva(T_,Y)
    def q(t):
        c=f(t)
        def dep(i): A.poe(b,c);A.liga(al,c-v(.20,0,0),c+v(.20,0,0))
        return dict(pose(t,c),depois=dep)
    return q
def _maquina_coxa(fora):
    def f():
        pel=v(0,.10,.595);T=loc(pel,-14);cadeira(T,-14,.10,.455);pd={L:(A.caixa((.05,.24,.15),(0,0,0),None,'estofo',.02),A.cil(.022,'cinza'),A.cil(.022,'cinza')) for L,_ in LS}
        for s in(-1,1): A.tubo((s*.27,.14,.50),(s*.27,-.02,.50),.017,'borracha');A.tubo((s*.19,.08,.42),(s*.27,.06,.50),.015,'cinza')
        A.caixa((.16,.12,.40),(0,-.30,.20),mt='cinza')
        from mathutils import Matrix
        def q(t):
            a=np.radians(6+34*t) if fora else np.radians(40-35*t);m={}
            for L,s in LS:
                k=v(s*np.sin(a),-np.cos(a),0);G=pel+v(s*.11,0,-.01)+k*.433;m[L]=em(torn=G+v(s*.02,-.05,-.462),ponta=k+v(0,0,0),polo=k*1+v(0,0,.35))
            def dep(i):
                for L,s in LS:
                    k=v(s*np.sin(a),-np.cos(a),0);n=v(s*np.cos(a),np.sin(a),0)*(1 if fora else -1);G=i['G'+L];c=G-k*.07+n*.105;B=np.stack([n,k,np.cross(n,k)],1);pd[L][0].matrix_world=Matrix.Translation(c)@Matrix(B.tolist()).to_4x4()
                    o=c+n*(.045 if fora else .03);bx=v(o[0],o[1],.30);A.liga(pd[L][1],o,bx);A.liga(pd[L][2],bx,(s*.05,-.30,.30))
            return dict(pelve=pel,incl=-14,pesc=8,pes=m,maos={L:em(alvo=(s*.27,.05,.50),eixo=(0,-1,0),polo=(s*.6,1,0),dir=(0,-.1,-1)) for L,s in LS},depois=dep)
        return q
    return f
ex('cadeira_abdutora','Cadeira abdutora',['abdutor','gluteo'],(2.1,-2.6,1.5),(0,-.12,.72),46)(_maquina_coxa(True))
ex('cadeira_adutora','Cadeira adutora',['adutor'],(.7,-3.1,1.65),(0,-.14,.74),46)(_maquina_coxa(False))
@ex('panturrilha','Panturrilha em pé',['panturrilha'],(1.9,2.9,1.05),(0,.0,.99),41)
def _():
    H=hal();A.caixa((.62,.34,.12),(0,-.17,.06),mt='preto',ch=.012);A.caixa((.60,.30,.006),(0,-.17,.123),mt='borracha',ch=.002)
    def q(t):
        g=-16+58*t;m={};dz=0
        for L,s in LS:
            ponta=un(v(s*.12,-1,0));cima=v(0,0,1);r=h.rep[L];d0=r['B']-r['T'];l=np.hypot(d0[0],d0[1]);ax=np.cross(cima,ponta);d=R(ax,g)@(ponta*l+v(0,0,d0[2]));bola=v(s*.12,-.10,.126+.012);tz=bola-d;m[L]=em(torn=tz,ponta=ponta,polo=(s*.1,-1,0),bico=g,dedao=g);dz=tz
        return dict(pelve=(0,dz[1]+.0,dz[2]+.893),incl=2,pes=m,maos={L:em(fk=(v(s*.15,.02,-1),v(s*.02,-.08,-1)),eixo=(0,-1,0)) for L,s in LS},depois=dois(H))
    return q
def colchao(y0=-1.0,y1=.95): A.caixa((.72,y1-y0,.03),(0,(y0+y1)/2,.015),mt='estofo',ch=.012)
@ex('abdominal','Abdominal',['abdomen'],(2.5,-1.6,1.25),(0,.08,.26),50)
def _():
    colchao(-.75,1.05)
    def q(t):
        fx=4+44*t
        return dict(pelve=(0,-.05,.135),incl=-90,col=(fx,0,0),pesc=4+16*t,cabeca=4+6*t,pes={L:em(torn=(s*.12,-.60,.105),ponta=(s*.15,-1,0),polo=(s*.1,-.3,1)) for L,s in LS},maos={L:em(rel=(-s*.096,-.062,.222),eixo=(-s*.25,.1,1),eixo_rel=1,polo=(s*1,-.35,.25),palma=.10,pega=.02,fecha=.32,polegar=5) for L,s in LS})
    return q
@ex('elevacao_pernas','Elevação de pernas',['abdomen'],(2.6,-1.5,1.35),(0,-.02,.42),45,mais=('quadriceps',))
def _():
    colchao(-1.05,1.0)
    def q(t):
        g=np.radians(7+80*t);k=v(0,-np.cos(g),np.sin(g));fr=v(0,np.sin(g),np.cos(g));pel=v(0,.02,.150)
        return dict(pelve=pel,incl=-90+7*t*t,col=(2+3*t,0,0),pesc=6,pes={L:em(torn=pel+v(s*.075,0,0)+k*.885+fr*0,ponta=fr,cima=-k,polo=fr,bico=32) for L,s in LS},maos={L:em(alvo=(s*.27,-.06,.03),eixo=(-s,0,0),polo=(s*1,.2,.35),dir=(s*.05,-1,0),pega=.024,fecha=.08,dedos=(-130,40,30),polegar=-15) for L,s in LS})
    return q
@ex('prancha','Prancha',['abdomen','obliquo'],(2.5,-1.9,1.05),(0,.10,.30),48,seg=1.7,mais=('gluteo',))
def _():
    colchao(-.75,1.2)
    def q(t):
        an=v(0,1.0,.165);Hs=.335+.006*t;th=np.degrees(np.arcsin((Hs-.165)/1.37));k=R((1,0,0),90-th)@v(0,0,1);pel=an+k*.90+v(0,0,.012*t)
        return dict(pelve=pel,incl=90-th,col=(3*t,0,0),pesc=-10,pes={L:em(torn=(s*.09,1.0,.165),ponta=(0,-.12,-1),cima=(0,-1,.12),polo=(0,-.1,-1),dedao=72) for L,s in LS},maos={L:em(alvo=(s*.13,-.72,.075),eixo=(-s*.12,-.05,1),polo=(s*.3,.4,-1),dir=(-s*.2,-1,0)) for L,s in LS})
    return q

def suave(monta,peso=.4):
    """o cotovelo abre e fecha em ritmo constante: sem isto ele destrava de repente ao sair do braço esticado"""
    def m():
        q=monta();U=np.linspace(0,1,41);a=[];M=[]
        for x in U: f=h.posa(q(x))[1];a.append(f['cotx_l']);M.append(f['M_l']-f['S_l'])
        h.avisos.clear();da=np.abs(np.diff(a));dm=np.linalg.norm(np.diff(np.array(M),axis=0),axis=1);w=da/max(da.sum(),1e-6)*peso+dm/max(dm.sum(),1e-6)*(1-peso);g=np.r_[0,np.cumsum(w)]
        return lambda t:q(float(np.interp(t,g,U)))
    return m
for _k in('supino_reto','supino_inclinado','flexao','remada_baixa','remada_curvada','remada_unilateral','barra_fixa'): EX[_k]['monta']=suave(EX[_k]['monta'])
EX['crossover']['monta']=suave(EX['crossover']['monta'],0)

import json as _j
for _k,(_f,_l) in _j.load(open('quadra.json')).items(): EX[_k]['foco']=tuple(_f);EX[_k]['lente']=_l
import novos

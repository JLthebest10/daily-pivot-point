# Esqueleto e pele: recebe uma pose (alvos de mãos e pés, tronco) e devolve a malha.
import numpy as np,scipy.sparse as sp
d=np.load('corpo.npz');mm=np.load('musc.npz');P0=d['P'].astype(np.float32);N0=d['N'].astype(np.float32);Q=d['Q'];E=d['E'];W0=d['W'];cab=d['cab'];fim=d['fim'];nomes=list(d['nomes']);I={n:i for i,n in enumerate(nomes)};pai={n:p for n,p in zip(nomes,d['pais'])}
v=lambda *a:np.array(a,float)
def u(a): return a/max(np.linalg.norm(a),1e-9)
def orto(a,k): return u(a-k*(a@k))
def R(eixo,g):
    k=u(np.asarray(eixo,float));a=np.radians(g);K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def entre(a,b):
    a,b=u(a),u(b);c=np.cross(a,b);s=np.linalg.norm(c);k=a@b
    if s<1e-7: return np.eye(3)
    return R(c/s,np.degrees(np.arctan2(s,k)))
def ang(a,b,k): a,b=orto(a,k),orto(b,k);return np.degrees(np.arctan2(np.cross(a,b)@k,a@b))
def base(k,f): return np.stack([k,f,np.cross(k,f)],1)
J=lambda n:cab[I[n]].copy()
gr=np.bincount(E.ravel(),minlength=len(P0)).astype(np.float32)
Adj=sp.csr_matrix((np.ones(len(E)*2,np.float32),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(P0),)*2);Adj=sp.diags(1/gr)@Adj;Adj=Adj.astype(np.float32).tocsr()
# axila: o braço não puxa a lateral do tronco
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for L,sg in(('_l',1),('_r',-1)):
    q=P0[:,0]*sg;z=P0[:,2];s3=I['spine_03'];a=I['upperarm'+L];c=I['clavicle'+L]
    k=q*.72-(z-1.36)*-.0+0;lim=ss(q-.55*np.clip(1.36-z,0,.2),.150,.205)
    f=np.where(z<1.455,lim,1);W0[:,s3]+=W0[:,a]*(1-f);W0[:,a]*=f
    f=ss(z,1.315,1.43);W0[:,s3]+=W0[:,c]*(1-f);W0[:,c]*=f
for _ in range(5): W0=W0+(1-np.clip(W0[:,[I[n] for n in nomes if any(q in n for q in('index','middle','ring','pinky','thumb','hand','ball'))]].sum(1)*2,0,1))[:,None]*.5*(Adj@W0-W0)
# --- pesos: braço, antebraço e coxa ganham sub-ossos para a torção se espalhar
K=6;NB=[];cols=[]
for n in nomes:
    if n[:-2] in('upperarm','lowerarm','thigh'):
        A,B=J(n),J({'upperarm':'lowerarm','lowerarm':'hand','thigh':'calf'}[n[:-2]]+n[-2:]);k=B-A;t=np.clip((P0-A)@k/(k@k),0,1)*(K-1)
        for j in range(K): NB.append((n,j));cols.append(W0[:,I[n]]*np.clip(1-np.abs(t-j),0,1))
    else: NB.append((n,0));cols.append(W0[:,I[n]])
WB=np.stack(cols,1).astype(np.float32);IB={b:i for i,b in enumerate(NB)}
mist=np.clip((1-W0.max(1))*2.2,0,1).astype(np.float32)
mist*=1-np.clip(W0[:,[I[n] for n in nomes if any(q in n for q in('index','middle','ring','pinky','thumb','hand','ball'))]].sum(1)*2,0,1).astype(np.float32)
# região da axila e do alto do dorsal, que mistura braço e tronco
axila={};AX_L,AX_N=.75,60
for L,sg in(('_l',1),('_r',-1)):
    a_=W0[:,I['upperarm'+L]]+W0[:,I['clavicle'+L]];b_=np.clip(1-np.abs(2*np.clip(W0[:,I['upperarm'+L]],0,1)-1),0,1);D_=np.linalg.norm((P0-(J('upperarm'+L)+v(-sg*.015,.0,-.10)))/v(.10,.13,.17),axis=1)
    m_=np.maximum(np.clip(b_*1.6,0,1),1-ss(D_,.55,1.15))*(P0[:,0]*sg>.03)*(1-ss(P0[:,2],J('upperarm'+L)[2]+.0,J('upperarm'+L)[2]+.05))
    for _ in range(25): m_=m_*.4+.6*(Adj@m_)
    axila[L]=m_.astype(np.float32)
def quat(M):
    m=M;t=np.trace(m)
    if t>0: s=np.sqrt(t+1)*2;return np.array([s/4,(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s])
    i=int(np.argmax(np.diag(m)));j,k=(i+1)%3,(i+2)%3;s=np.sqrt(max(1e-12,1+m[i,i]-m[j,j]-m[k,k]))*2;q=np.zeros(4);q[0]=(m[k,j]-m[j,k])/s;q[i+1]=s/4;q[j+1]=(m[j,i]+m[i,j])/s;q[k+1]=(m[k,i]+m[i,k])/s;return q
def qm(a,b): return np.array([a[0]*b[0]-a[1:]@b[1:],*(a[0]*b[1:]+b[0]*a[1:]+np.cross(a[1:],b[1:]))])
# --- referências do repouso
LADO={'_l':1,'_r':-1};rep={}
for L,sg in LADO.items():
    S,C,H=J('upperarm'+L),J('lowerarm'+L),J('hand'+L);ub=u(C-S);fa=u(H-C);m1,ix,pk,m3=J('middle_01'+L),J('index_01'+L),J('pinky_01'+L),J('middle_03'+L)
    dh=u(m1-H);sh=orto(ix-pk,dh);ph=np.cross(dh,sh);h=1 if ph@(m3-m1)>0 else -1
    rep[L]=dict(S=S,C=C,H=H,ub=ub,fa=fa,fu=orto(fa,ub),ff=orto(-ub,fa),lu=np.linalg.norm(C-S),lf=np.linalg.norm(H-C),dh=dh,sh=sh,ph=ph*h,h=h)
    Q0,G,T,B=J('thigh'+L),J('calf'+L),J('foot'+L),J('ball'+L);uk=u(G-Q0);sk=u(T-G);frente=v(0,-1,0);toe=u(v(B[0]-T[0],B[1]-T[1],0))
    rep[L].update(Q0=Q0,G=G,T=T,B=B,uk=uk,sk=sk,fk=orto(toe,uk),fs=orto(toe,sk),lt=np.linalg.norm(G-Q0),ls=np.linalg.norm(T-G),toe=toe)
def ik(A,B,l1,l2,polo):
    k=B-A;D=np.linalg.norm(k);D2=min(D,(l1+l2)*.9985);k=k/max(D,1e-9);a=(l1*l1-l2*l2+D2*D2)/(2*D2);h=np.sqrt(max(0,l1*l1-a*a));p=orto(polo,k);return A+k*a+p*h,A+k*D2,D-D2
import os
BM=None
if os.path.exists('bermuda.npz'):
    BM={k:v_ for k,v_ in np.load('bermuda.npz').items()};_e=BM['E'];_n=len(BM['P']);BMA=sp.csr_matrix((np.ones(len(_e)*2,np.float32),(np.r_[_e[:,0],_e[:,1]],np.r_[_e[:,1],_e[:,0]])),(_n,)*2);BMA=(sp.diags(1/np.maximum(np.asarray(BMA.sum(1)).ravel(),1))@BMA).astype(np.float32).tocsr()
    BMm=(ss(BM['P'][:,2],BM['bainha']+.01,BM['bainha']+.06)*(1-ss(BM['P'][:,2],BM['cint']-.05,BM['cint']-.01)))[:,None].astype(np.float32)
    # o corpo por baixo do tecido não é desenhado
    _d=np.array([any(q in nomes[i] for q in('arm','hand','index','middle','ring','pinky','thumb','clav')) for i in W0.argmax(1)]);_co=~_d&(P0[:,2]>BM['bainha']+.045)&(P0[:,2]<BM['cint']-.022);QV=Q[~_co[Q].all(1)]
else: QV=Q
class Aviso(list): pass
avisos=Aviso()
def posa(p,forca=1.0,ativos=()):
    """p: pelve(pos), incl,giro,lado(graus), col=(flexão,lado,torção), pesc, cabeca, maos={L:dict(alvo,eixo,polo,...)}, pes={L:dict(tornozelo,ponta,bico,polo)}"""
    X={}
    def poe(n,M,origem_nova): X[n]=(M,origem_nova-M@J(n))
    def pt(n,q): M,t=X[n];return M@q+t
    pel=v(*p['pelve']);Mp=R((0,0,1),p.get('giro',0))@R((1,0,0),p.get('incl',0))@R((0,1,0),p.get('lado',0));poe('pelvis',Mp,pel);X['Root']=X['pelvis']
    fx,ld,tr=p.get('col',(0,0,0));M=Mp;an='pelvis'
    for n,f in(('spine_01',.3),('spine_02',.35),('spine_03',.35)):
        M=M@R((0,0,1),tr*f)@R((1,0,0),fx*f)@R((0,1,0),ld*f);poe(n,M,pt(an,J(n)));an=n
    peito=M
    M=M@R((1,0,0),p.get('pesc',0));M=M@R((0,0,1),p.get('pesc_giro',0));poe('neck_01',M,pt('spine_03',J('neck_01')));M=M@R((1,0,0),p.get('cabeca',0));poe('head',M,pt('neck_01',J('head')))
    inf={'peito':peito}
    for L,sg in LADO.items():
        r=rep[L];m=p['maos'][L];S0=pt('spine_03',J('upperarm'+L));cl=J('clavicle'+L)
        ergue,prot=m.get('ergue',0),m.get('prot',0)
        alvo=v(*m.get('alvo',(0,0,0)));eixo=u(v(*m['eixo']));polo=v(*m.get('polo',(0,1,0)));eixo=peito@eixo if m.get('eixo_rel') else eixo;polo=peito@polo if m.get('eixo_rel') else polo;rc=m.get('pega',.027)
        desce=peito@v(0,0,-1);fora=peito@v(sg,0,0)
        S=S0;Mc=peito
        fk=m.get('fk');d1,d2=(u(v(*fk[0])),u(v(*fk[1]))) if fk else (0,0)
        if fk and 'polo_' not in m: polo=u(d1-d2*.999) if d1@d2<.996 else polo
        for it in range(8):
            if fk: C=S+d1*r['lu'];H=C+d2*r['lf']
            elif it==0: H=alvo;C=(S+H)/2+u(polo)*.1
            el=np.degrees(np.arccos(np.clip(u(C-S)@desce,-1,1)));auto=np.interp(el,[25,60,120,180],[0,4,17,27]);fr=u(C-S)@(peito@v(0,-1,0));lt=u(C-S)@fora
            ap=np.clip(fr,-.6,1)*13*np.sin(np.radians(el))
            Mc=peito@R((0,1,0),-sg*(auto+ergue))@R((0,0,1),-sg*(ap*.7+prot));S=pt('spine_03',cl)+Mc@(J('upperarm'+L)-cl)
            if 'rel' in m: alvo=S+peito@v(*m['rel']);H=alvo if it==0 else H
            f=u(H-C) if it else u(alvo-S)
            f=m['dir'] if 'dir' in m else f
            f=u(v(*f));dh=orto(f,eixo)
            if m.get('punho'): dh=R(eixo,m['punho'])@dh
            ph=r['h']*np.cross(dh,eixo)
            if fk: C=S+d1*r['lu'];H=C+d2*r['lf'];alvo=H+dh*m.get('palma',.088)+ph*rc;falta=0;continue
            Hn=alvo-dh*m.get('palma',.088)-ph*rc
            C,H,falta=ik(S,Hn,r['lu'],r['lf'],polo)
        if falta>.004: avisos.append((L,'braço não alcança',round(falta,3)))
        poe('clavicle'+L,Mc,pt('spine_03',cl))
        k=u(C-S);fa=u(H-C);dob=np.degrees(np.arccos(np.clip(k@fa,-1,1)));fu=orto(-orto(polo,u(H-S)),k)
        # braço: gira do repouso e a torção se espalha
        Msw=entre(Mc@r['ub'],k)@Mc;tau=ang(Msw@r['fu'],fu,k)
        for j in range(K): tj=j/(K-1);X[('upperarm'+L,j)]=(lambda M:(M,S-M@r['S']))(R(k,tau*min(1,tj/.62))@Msw)
        Mu=X[('upperarm'+L,K-1)][0]
        # antebraço: cotovelo segue a dobra; punho segue a mão
        hz=np.cross(k,fu);ff=u(np.cross(hz,fa));hz0=np.cross(r['ub'],r['fu']);ff0=np.cross(hz0,r['fa'])
        Mf=base(fa,ff)@base(r['fa'],ff0).T
        Mh=np.stack([dh,eixo,ph],1)@np.stack([r['dh'],r['sh'],r['ph']],1).T
        ta=ang(Mf@r['sh'],eixo,fa);cen=m.get('torc',0);ta=(ta-cen+180)%360-180+cen
        inf['torc'+L]=round(ta);inf['cot'+L]=round(dob);inf['cotx'+L]=float(dob);inf['tau'+L]=round(tau)
        for j in range(K): tj=j/(K-1);M=R(fa,ta*np.clip((tj-.08)/.9,0,1)**1.1)@Mf;X[('lowerarm'+L,j)]=(M,C-M@r['C'])
        poe('hand'+L,Mh,H)
        fech=m.get('fecha',1)
        for dd in('index','middle','ring','pinky'):
            Mq=Mh;an='hand'+L
            for j,g in((1,m.get('dedos',(62,82,52))[0]),(2,m.get('dedos',(62,82,52))[1]),(3,m.get('dedos',(62,82,52))[2])):
                n=f'{dd}_0{j}'+L;Mq=R(Mh@r['sh'],-r['h']*-1*g*fech*(1 if True else 1))@Mq if False else R(np.cross(Mh@r['dh'],Mh@r['ph']),g*fech)@Mq;poe(n,Mq,pt(an,J(n)));an=n
        # polegar: passa por cima da pega e fecha sobre os dedos
        Mq=Mh;an='hand'+L;cc=H+dh*m.get('palma',.088)+ph*rc;s1=eixo-dh*(eixo@dh);aberto=m.get('fecha',1)<.5
        pts=[cc+s1*.047+ph*.010-dh*.040,cc+s1*.040+ph*.034-dh*.014,cc+s1*.022+ph*.038+dh*.016]
        for j in(1,2,3):
            n=f'thumb_0{j}'+L;o=pt(an,J(n));fm=(J(f'thumb_0{j+1}'+L) if j<3 else fim[I[n]])
            if not aberto: Mq=entre(Mq@(fm-J(n)),pts[j-1]-o)@Mq
            else: Mq=entre(Mq@(fm-J(n)),u(s1*.72+dh*.7)+ph*.08)@Mq
            poe(n,Mq,o);an=n
        # perna
        inf['el'+L]=float(np.degrees(np.arccos(np.clip(u(C-S)@desce,-1,1))))
        f=p['pes'][L];A=pt('pelvis',r['Q0']);T=v(*f['torn']);pol=v(*f.get('polo',(sg*.25,-1,0)));G,T,falta=ik(A,T,r['lt'],r['ls'],pol)
        if falta>.004: avisos.append((L,'perna não alcança',round(falta,3)))
        k=u(G-A);sk=u(T-G);fk=orto(orto(pol,u(T-A)),k);Msw=entre(Mp@r['uk'],k)@Mp;tau=ang(Msw@r['fk'],fk,k)
        for j in range(K): tj=j/(K-1);M=R(k,tau*min(1,tj/.7))@Msw;X[('thigh'+L,j)]=(M,A-M@r['Q0'])
        hz=np.cross(k,fk);hz0=np.cross(r['uk'],r['fk']);Ms=base(sk,u(np.cross(hz,sk)))@base(r['sk'],u(np.cross(hz0,r['sk']))).T;poe('calf'+L,Ms,G)
        inf['joe'+L]=round(np.degrees(np.arccos(np.clip(k@sk,-1,1))))
        # pé: direção dos dedos e inclinação (positivo = calcanhar sobe)
        toe=u(v(*f.get('ponta',(sg*.22,-1,0))));cima=u(v(*f.get('cima',(0,0,1))));cima=orto(cima,toe);Mt=np.stack([toe,cima,np.cross(toe,cima)],1)@np.stack([r['toe'],v(0,0,1),np.cross(r['toe'],v(0,0,1))],1).T
        Mt=R(np.cross(cima,toe),f.get('bico',0))@Mt;poe('foot'+L,Mt,T)
        poe('ball'+L,R(np.cross(cima,toe),-f.get('dedao',0))@Mt,pt('foot'+L,r['B']))
        inf.update({'M'+L:alvo,'E'+L:eixo,'D'+L:dh,'S'+L:S,'C'+L:C,'H'+L:H,'A'+L:A,'G'+L:G,'T'+L:T})
    # --- pele
    qs=np.zeros((len(NB),8));ref={}
    for i,(n,j) in enumerate(NB):
        M,t=X[(n,j)] if (n,j) in X else X[n];q=quat(M);pn=pai[n];
        rq=ref.get((n,j-1)) if j else ref.get((pn,K-1),ref.get((pn,0)))
        if rq is not None and q@rq<0: q=-q
        ref[(n,j)]=q;qs[i,:4]=q;qs[i,4:]=.5*qm(np.array([0,*t]),q)
    # segunda passada: pais definidos depois
    for _ in range(3):
        for i,(n,j) in enumerate(NB):
            pn=pai[n]
            if j==0 and pn:
                k=IB.get((pn,K-1),IB.get((pn,0)))
                if qs[i,:4]@qs[k,:4]<0: qs[i]*=-1
            if j and qs[i,:4]@qs[i-1,:4]<0: qs[i]*=-1
    def pele(pesos,Pv):
        B=pesos@qs.astype(np.float32);B/=np.linalg.norm(B[:,:4],axis=1,keepdims=True);w,a=B[:,:1],B[:,1:4];w2,b=B[:,4:5],B[:,5:]
        return Pv+2*np.cross(a,np.cross(a,Pv)+w*Pv)+2*(w*b-w2*a+np.cross(a,b))
    inc=np.zeros(len(P0),np.float32)
    for L,sg in LADO.items():
        md=(P0[:,0]*sg>0);fl=np.clip(inf['cot'+L]/130,0,1);inc+=md*(mm['biceps']*.013*fl+mm['triceps']*.007*(1-fl)*forca)
        inc+=md*mm['posterior']*.006*np.clip(inf['joe'+L]/110,0,1)
    for k in ativos: inc+=mm[k]*.0045*forca
    Pv=P0+N0*inc[:,None]
    Pn=pele(WB,Pv)
    for _ in range(10): Pn+=(mist[:,None]*.55)*(Adj@Pn-Pn)
    # braço acima da cabeça: a pele da axila estica em vez de estufar
    for L,sg in LADO.items():
        k_=float(ss(inf['el'+L],85,150))
        if k_<=0: continue
        g=(axila[L]*k_)[:,None];idx=np.where(axila[L]>1e-3)[0]
        Ms=np.stack([np.c_[X[b][0],X[b][1]] if b in X else np.c_[X[b[0]][0],X[b[0]][1]] for b in NB]).reshape(len(NB),12).astype(np.float32)
        B_=(WB[idx]@Ms).reshape(-1,3,4);li=np.einsum('nij,nj->ni',B_[:,:,:3],Pv[idx])+B_[:,:,3]
        Pn[idx]+=g[idx]*AX_L*(li-Pn[idx])
        for _ in range(AX_N): Pn+=g*.6*(Adj@Pn-Pn)
    if BM is not None:
        r_=pele(BM['W'],BM['P'])
        for _ in range(24): r_+=BMm*.5*(BMA@r_-r_)
        inf['roupa']=r_
    return Pn,inf

import numpy as np
d=np.load('corpo.npz');P=d['P'];N=d['N'];E=d['E'];W=d['W'];cab=d['cab'];nomes=list(d['nomes']);I={n:i for i,n in enumerate(nomes)}
u=lambda v:v/np.linalg.norm(v)
gr=np.bincount(E.ravel(),minlength=len(P))
def lisa(x,n):
    for _ in range(n): x=.5*x+.5*(np.bincount(E[:,0],x[E[:,1]],len(P))+np.bincount(E[:,1],x[E[:,0]],len(P)))/gr
    return x
def s(x,a,b):  # sobe de a até b
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def faixa(x,a,b,m): return s(x,a-m,a+m)*(1-s(x,b-m,b+m))
def eixo(A,B,f,x):  # t ao longo, ângulo em volta (0 frente, 90 fora, -90 dentro)
    k=B-A;L=np.linalg.norm(k);k=k/L;f=u(f-k*(f@k));l=np.cross(k,f);l=l if l@np.array([x,0,0])>0 else -l
    q=P-A;return q@k/L,np.degrees(np.arctan2(q@l,q@f)),np.linalg.norm(q-np.outer(q@k,k),axis=1)
M={}
def soma(k,m): M[k]=np.maximum(M.get(k,0),m)
x,y,z=P.T;ax=np.abs(x);nx,ny,nz=N.T
w=lambda *k:W[:,[I[a] for a in k]].sum(1)
for L,sg in(('_l',1),('_r',-1)):
    S,C,H=cab[I['upperarm'+L]],cab[I['lowerarm'+L]],cab[I['hand'+L]]
    br=s(w('upperarm'+L)+.55*w('clavicle'+L),.25,.5)*(x*sg>.0);t,a,r=eixo(S,C,H-C,sg);aa=np.abs(a)
    bz=w('upperarm'+L)+w('lowerarm'+L)
    soma('biceps',s(bz,.6,.9)*faixa(t,.36,.93,.06)*(1-s(aa,52,80)))
    soma('triceps',s(bz,.6,.9)*faixa(t,.22,.93,.07)*s(aa,78,102))
    # ombro: gota que desce pelo lado do braço
    lado=s(a,-20,20)*1.0
    cap=br*s(x*sg,.150,.178)*(1-s(t+.0022*np.minimum(np.abs(a-85),110),.50,.60))*s(z,1.33,1.37)
    fr=s(-(y-S[1]),.004,.03);tr=s(y-S[1],.018,.045)
    soma('ombro_f',cap*fr);soma('ombro_l',cap*(1-s(np.abs(y-S[1]-.01),.036,.054)));soma('ombro_t',cap*tr*s(z,1.36,1.4))
    t,a,r=eixo(C,H,-(S-C),sg);soma('antebraco',s(w('lowerarm'+L)+w('hand'+L)*.5,.5,.8)*faixa(t,.06,.80,.07))
    q=x*sg
    pe=s(-ny,.1,.45)*(1-br*s(q,.17,.2))
    infer=1.272+.35*np.clip(q-.09,0,1)**1.0+.10*np.clip(.05-q,0,1)
    soma('peito',pe*s(z,infer,infer+.022)*(1-s(z+.55*np.clip(q-.1,0,1),1.425,1.455))*s(q,.004,.018)*(1-s(q,.185,.215)))
    soma('peito_sup',pe*s(z,1.345,1.375)*(1-s(z+.55*np.clip(q-.1,0,1),1.43,1.46))*s(q,.004,.018)*(1-s(q,.185,.215)))
    tronco=1-s(w('upperarm'+L)+w('lowerarm'+L),.3,.6)
    bk=s(ny,-.25,.1);lim=.012;sup=1.375-.25*np.clip(.12-q,0,.12)
    soma('dorsal',tronco*bk*s(z,1.045+.42*np.clip(q-.03,0,1),1.08+.42*np.clip(q-.03,0,1))*(1-s(z,sup-.012,sup+.02))*s(q,.002,.016))
    # trapézio em losango
    larg=np.interp(z,[1.17,1.30,1.41,1.455,1.53,1.58],[.008,.045,.13,.17,.06,.045])
    soma('trapezio',(q>=-.002)*s(ny,-.35,.05)*s(z,1.16,1.2)*(1-s(z,1.545,1.575))*(1-s(q,larg-.012,larg+.014))*(1-br*s(q,.15,.18)))
    soma('trap_sup',(q>=-.002)*s(ny,-.55,-.1)*s(z,1.43,1.455)*(1-s(z,1.55,1.58))*(1-s(q,larg-.012,larg+.018))*(1-br*s(q,.15,.18)))
    soma('romboide',(q>=-.002)*s(ny,.0,.3)*faixa(z,1.25,1.42,.02)*(1-s(q,.10,.125)))
    soma('lombar',(q>=-.002)*s(ny,.1,.4)*faixa(z,1.02,1.20,.03)*(1-s(q,.055,.08)))
    soma('abdomen',(q>=-.002)*s(-ny,.2,.5)*faixa(z,.965+.55*np.clip(q-.02,0,1),1.268-.25*np.clip(q-.03,0,1),.012)*(1-s(q,.060+.1*np.clip(z-1.0,0,.12),.076+.1*np.clip(z-1.0,0,.12)))*(1-.75*np.exp(-(q/.0055)**2))*(1-.7*sum(np.exp(-((z-zz)/.006)**2) for zz in(1.105,1.158,1.212))))
    soma('obliquo',tronco*s(-ny,-.45,-.1)*faixa(z,1.01+.3*np.clip(.13-q,0,1),1.235-.3*np.clip(.13-q,0,1),.02)*s(q,.092,.106)*(1-br)*(1-s(W[:,[i for n,i in I.items() if n.endswith(L) and any(k in n for k in('hand','lowerarm','upperarm','index','middle','ring','pinky','thumb'))]].sum(1),.02,.1)))
    Q0,J0,T0=cab[I['thigh'+L]],cab[I['calf'+L]],cab[I['foot'+L]]
    soma('gluteo',s(ny,.0,.35)*s(z,.835,.862)*(1-s(z+.12*np.clip(.1-q,0,.1),1.0,1.035))*s(q,.004,.016))
    soma('abdutor',s(nx*sg,.15,.45)*faixa(z,.865,1.035,.02)*(z<1.08)*(1-s(w('hand'+L,'lowerarm'+L),.01,.05)))
    cx=s(w('thigh'+L)+w('calf'+L)+.5*w('pelvis'),.5,.8)
    t,a,r=eixo(Q0,J0,np.array([0,-1.,0]),sg);aa=np.abs(a)
    soma('quadriceps',cx*faixa(t,.16,.865+.075*s(np.abs(a+8),12,45),.03)*(1-s(a,88,108))*s(a,-72,-50))
    soma('posterior',cx*faixa(t,.32,.95,.05)*s(aa,100,120))
    soma('adutor',cx*faixa(t,.12,.62,.06)*s(-a,48,68)*(1-s(-a,122,140))*(1-s(z,.885,.91)))
    t,a,r=eixo(J0,T0,np.array([0,-1.,0]),sg);aa=np.abs(a)
    soma('panturrilha',s(w('calf'+L),.6,.9)*faixa(t,.05,.62,.05)*s(aa,72,95))
for k in M: M[k]=lisa(M[k].astype(float),14 if k in('romboide','lombar','quadriceps','posterior','biceps','triceps','adutor') else 8).astype(np.float32)
q=np.abs(x)
short=lisa(((z>.70+.06*(np.abs(x)<.03))&(z<1.012)&(W[:,[I['hand_l'],I['hand_r'],I['lowerarm_l'],I['lowerarm_r']]].sum(1)<.05)&~np.any(W[:,[i for n,i in I.items() if any(k in n for k in('index','middle','ring','pinky','thumb'))]]>.05,axis=1)).astype(float),2)
np.savez('musc.npz',short=short,**M);print({k:int((v>.5).sum()) for k,v in M.items()})

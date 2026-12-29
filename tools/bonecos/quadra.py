import numpy as np,cena,ex,homem as h,apar,json
def proj(P,cam,foco,lente):
    c=np.array(cam,float);f=np.array(foco,float)-c;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);d=P-c;z=d@f
    return np.c_[(d@r)/z,(d@u)/z]*lente/18   # x em -1..1 ; y em -.6875..  .6875
fora={}
for k,e in ex.EX.items():
    cena.nova((64,44),1);apar.MT.clear();q=e['monta']();B=[]
    for t in(0,.25,.5,.75,1):
        p=q(t);P,i=h.posa(p);p.get('depois') and p['depois'](i);h.avisos.clear();B.append(np.r_[P[::20],[i[m]+np.array([dx,0,dz]) for m in('M_l','M_r') for dx in(-.13,.13) for dz in(-.07,.07)]])
    P=np.concatenate(B);L=e['lente'];foco=np.array(e['foco'],float);A=.6875
    a=proj(P,e['cam'],foco,L);mn,mx=a.min(0),a.max(0);s=f"{k:20} x {mn[0]:.2f} {mx[0]:.2f}  y {mn[1]/A:.2f} {mx[1]/A:.2f}"
    if mn[1]/A<-.95 or mx[1]/A>.95 or mn[0]<-.93 or mx[0]>.93:
        for _ in range(60):
            a=proj(P,e['cam'],foco,L);mn,mx=a.min(0),a.max(0);cy=(mn[1]+mx[1])/2
            foco[2]+=cy*.5*18/L*np.linalg.norm(np.array(e['cam'])-foco)*.6
            m=max((mx[1]-mn[1])/2/A/.92,abs(mn[0])/.92,mx[0]/.92)
            if m>1: L*=max(.98,1/m)
        fora[k]=[foco.round(3).tolist(),round(L,1)];s+=f'  -> {fora[k]}'
    print(s,flush=True)
json.dump(fora,open('quadra.json','w'))

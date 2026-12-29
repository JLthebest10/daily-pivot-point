import sys,numpy as np,cena,ex,homem as h,apar
KS=sys.argv[3:] or list(ex.EX);n=20;P,N=int(sys.argv[1]),int(sys.argv[2])
for k in KS[P::N]:
    cena.nova((64,44),1);apar.MT.clear();q=ex.EX[k]['monta']();a=[];w={};mn=9
    for i in range(n+1):
        p=q((1-np.cos(np.pi*i/n))/2);Pv,f=h.posa(p);p.get('depois') and p['depois'](f);mn=min(mn,Pv[:,2].min());a.append([f['C_l'],f['C_r'],f['H_l'],f['H_r'],f['G_l'],f['G_r']]);
        for x in h.avisos: w[x[0]+x[1]]=max(w.get(x[0]+x[1],0),float(x[2]))
        h.avisos.clear()
    t=[f['torc_l'],f['torc_r']];ac=np.linalg.norm(np.diff(np.array(a),2,axis=0),axis=2);print(f"{k:22} tranco {ac.max()*1000:5.1f}mm  chão {mn*1000:6.1f}mm {w or ''}",flush=True)

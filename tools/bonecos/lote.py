import sys,os,time,numpy as np,cena,faz,ex,homem as h
for k in sys.argv[1:]:
    d=f'r/{k}';os.makedirs(d,exist_ok=True)
    if os.path.exists(f'r/{k}.ok'): continue
    n=int(round(ex.EX[k]['seg']*30));q=faz.prepara(k,(800,550),8);t0=time.time();j=[]
    for i in range(n+1):
        u=(1-np.cos(np.pi*i/n))/2;f=q(u);j.append([f['H_l'],f['C_l'],f['G_l'],f['H_r']])
        if not os.path.exists(f'{d}/{i:03d}.png'): cena.grava(os.path.abspath(f'{d}/{i:03d}.png'))
    a=np.array(j);ac=np.linalg.norm(np.diff(a,2,axis=0),axis=2).max();print('FEITO',k,n+1,round(time.time()-t0),'s; tranco máx mm',round(ac*1000,1),set(map(str,h.avisos)),flush=True);h.avisos.clear();open(f'r/{k}.ok','w').write('1')

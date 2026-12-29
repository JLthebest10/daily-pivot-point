import sys,os,time,numpy as np,cena,homem as h,ex,apar,bpy
def prepara(k,res,am):
    e=ex.EX[k];s=cena.nova(res,am);apar.MT.clear();apar.estudio(e['foco'],e['cam'],e['lente']);q=e['monta']();o=cena.corpo(h.P0,h.Q)
    base=np.full((len(h.P0),3),1.)*np.array([.095,.095,.102]);sh=h.mm['short'][:,None];base=base*(1-sh)+.012*sh
    a=np.max([h.mm[x] for x in e['musc']],0)[:,None];b=np.max([h.mm[x] for x in e['mais']],0)[:,None]*(1-a) if e['mais'] else 0*a
    def quadro(t):
        p=q(t);P,inf=h.posa(p,.5+.5*t,e['musc']);p.get('depois') and p['depois'](inf);o.data.vertices.foreach_set('co',P.astype(np.float32).ravel());o.data.update()
        g=.80+.12*t;c=base*(1-b*.20)+.75*b*.20;cena.pinta(o,c*(1-a)+g*a);return inf
    return quadro
if __name__=='__main__':
    os.makedirs('q',exist_ok=True)
    for k in sys.argv[2:]:
      try:
        q=prepara(k,(480,330) if sys.argv[1]=='t' else (960,660),10 if sys.argv[1]=='t' else 24)
        for i,t in enumerate([0,1] if sys.argv[1]=='t' else [float(sys.argv[1])]):
            inf=q(t);print(k,t,{a:b for a,b in inf.items() if a in('torc_l','cot_l','tau_l','joe_l')},list(h.avisos));h.avisos.clear();cena.grava(os.path.abspath(f'q/{k}_{i}.png'))
      except Exception as e:
        import traceback;print(k,'ERRO');traceback.print_exc()

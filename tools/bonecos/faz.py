import sys,os,time,numpy as np,cena,homem as h,ex,apar,bpy
def prepara(k,res,am):
    e=ex.EX[k];s=cena.nova(res,am);apar.MT.clear();apar.estudio(e['foco'],e['cam'],e['lente']);q=e['monta']();o=cena.corpo(h.P0,h.QV)
    ro=cena.bermuda(h.BM);cena.pinta(o,np.full((len(h.P0),3),1.)*np.array([.118,.118,.126]))
    def quadro(t):
        p=q(t);P,inf=h.posa(p,.5+.5*t,e['musc']);p.get('depois') and p['depois'](inf)
        for ob,V in((o,P),(ro,inf['roupa'])): ob.data.vertices.foreach_set('co',V.astype(np.float32).ravel());ob.data.update()
        return inf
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

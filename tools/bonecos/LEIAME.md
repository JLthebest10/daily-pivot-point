# Oficina dos bonecos

Gera os vídeos de `public/exercicios/`. Não faz parte do aplicativo: só é usada para criar ou ajustar um movimento.

Precisa de Python 3.13 com `bpy` 5.3.1 (Blender), `numpy`, `scipy`, `imageio`, de `ffmpeg` e do pacote `anny` do PyPI
descompactado em `anny/` (o corpo vem dos arquivos do MakeHuman, licença CC0).

1. `python corpo.py` e `python musc.py`: corpo, articulações e músculos (`corpo.npz`, `musc.npz`).
   `python bermuda.py` (precisa de `scikit-image`): a bermuda, tecido próprio que cai reto do quadril (`bermuda.npz`).
2. `ex.py`: um exercício por `@ex(...)`: câmera, músculos que incham (sem brilho), pose no começo e no fim, equipamento.
3. `python faz.py t <chave>`: imagens rápidas do começo e do fim. `python mov.py 0 1 <chaves>`: trancos e alcance.
   `python bate.py 0 1 <chaves>`: em mm, onde barra, peso ou aparelho entra no corpo e onde o braço entra nele mesmo.
4. `python quadra.py`: confere se o corpo cabe no quadro.
5. `python lote.py <chaves>` grava os quadros em `r/`; `python cod.py <chaves>` monta `gal/v/<chave>.mp4` e a capa.
6. Copie para `public/exercicios/`, inclua em `src/lib/mannequins.ts` e aumente `VERSION`.

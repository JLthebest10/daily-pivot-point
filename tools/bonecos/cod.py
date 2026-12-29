import sys,os,glob,shutil,subprocess,tempfile
from concurrent.futures import ThreadPoolExecutor
def um(k):
    f=sorted(glob.glob(f'r/{k}/*.png'));n=len(f)-1
    seq=list(range(n+1))+[n]*3+list(range(n-1,-1,-1))+[0]*3
    c=round(n*.55);seq=seq[c:]+seq[:c]   # começa no quadro da capa: a capa vira vídeo sem pulo
    d=tempfile.mkdtemp(dir='.')
    for i,x in enumerate(seq): os.symlink(os.path.abspath(f[x]),f'{d}/{i:04d}.png')
    subprocess.run(['ffmpeg','-y','-v','error','-framerate','30','-i',f'{d}/%04d.png','-vf','format=yuv420p','-c:v','libx264','-profile:v','high','-preset','veryslow','-crf','21','-threads','1','-color_range','tv','-an','-movflags','+faststart',f'gal/v/{k}.mp4'],check=True)
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'gal/v/{k}.mp4','-frames:v','1','-c:v','libwebp','-quality','84',f'gal/v/{k}.webp'],check=True)
    shutil.rmtree(d);print(k,len(seq),os.path.getsize(f'gal/v/{k}.mp4')//1024,'KB',os.path.getsize(f'gal/v/{k}.webp')//1024,'KB')
ks=sys.argv[1:] or [os.path.basename(x)[:-3] for x in sorted(glob.glob('r/*.ok'))]
list(ThreadPoolExecutor(3).map(um,ks))

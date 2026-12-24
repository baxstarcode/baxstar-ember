# the page's own picture, made here from the page's own files: python3 preview.py cmd|dep clip.mp3 out.mp4
import os,sys,subprocess,json,base64,numpy as np,cv2; from ear import pcm
m,src,out=sys.argv[1:4]; pcm(src).tofile('/tmp/p-%s.f32'%m); print(subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'run.mjs'),'/tmp/p-%s.f32'%m,'/tmp/p-%s.json'%m,m],capture_output=True,text=True).stdout.strip())
run=json.load(open('/tmp/p-%s.json'%m)); d=json.load(open('web/lips.json'))[m]; tw,th,co=d['tile']; pose=np.frombuffer(base64.b64decode(d['pose']),'<f4').reshape(-1,4); nx=np.frombuffer(base64.b64decode(d['next']),'<i2')
sh=cv2.imread(f'web/{m}-lips.webp').astype(np.float32); cap=cv2.VideoCapture(f'web/{m}-face.mp4'); fr=[]
while True:
    ok,f=cap.read()
    if not ok: break
    fr.append(f)
half=len(pose); rnd=2*half-2; assert len(fr)==rnd,(len(fr),rnd); cx,cy,rx,ry,t=d['oval']; yy,xx=np.mgrid[0:th,0:tw]; a=np.radians(t); u=((xx+.5-cx)*np.cos(a)+(yy+.5-cy)*np.sin(a))/rx; v=(-(xx+.5-cx)*np.sin(a)+(yy+.5-cy)*np.cos(a))/ry; s=np.clip((1.2-np.hypot(u,v))/.4,0,1); mk=(s*s*(3-2*s)).astype(np.float32)
W,H=d['size']; T=lambda i: sh[i//co*th:(i//co+1)*th,i%co*tw:(i%co+1)*tw]
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','25','-i','-','-i',src,'-c:v','libx264','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',out],stdin=subprocess.PIPE); was=d['rest']
for k,i in enumerate(run):
    f=k%rnd; q=pose[f if f<half else rnd-f]; b=fr[f].astype(np.float32); t_=T(i)
    if i!=was and nx[was]!=i: t_=(t_+T(nx[was] if nx[was]>=0 else was))/2
    was=i; M=np.array([[q[0],-q[1],q[2]],[q[1],q[0],q[3]]],np.float32); w=cv2.warpAffine(t_,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); n=cv2.warpAffine(mk,M,(W,H))[...,None]; p.stdin.write(np.clip(b*(1-n)+w*n,0,255).astype(np.uint8).tobytes())
p.stdin.close(); p.wait()

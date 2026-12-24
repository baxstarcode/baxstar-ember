# The face: where it is in every picture of a clip, and what its lips are doing.
#   python3 face.py cmd A     takes cmd/A.mp4 apart (hi/ full size, fr/ 1066x800) and writes cmd/A-lm.npz
# Needs numpy, opencv-python-headless, mediapipe and ffmpeg, and MediaPipe's face_landmarker.task in the working folder.
import sys, os, glob, subprocess, numpy as np, cv2
def landmarker():
    import mediapipe as mp; from mediapipe.tasks import python as P; from mediapipe.tasks.python import vision as V
    l=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path='face_landmarker.task'),num_faces=1,output_face_blendshapes=True))
    def look(bgr):
        r=l.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(bgr,cv2.COLOR_BGR2RGB))); h,w=bgr.shape[:2]
        return np.array([[p.x*w,p.y*h,p.z*w] for p in r.face_landmarks[0]],np.float32),{b.category_name:b.score for b in r.face_blendshapes[0]}
    return look
def sim(src,dst):   # similarity transform (2x3) that takes src onto dst
    a=src-src.mean(0); b=dst-dst.mean(0); s=(a**2).sum()
    c=(a*b).sum()/s; d=(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum()/s
    R=np.array([[c,-d],[d,c]]); t=dst.mean(0)-R@src.mean(0); return np.hstack([R,t[:,None]]).astype(np.float32)
ST=[33,133,362,263,168,6,197,195,10,151,9,8,127,356,4,5]
def small(a):   # the part that speaks: moustache to chin, at a third
    m=a[:,60:215,60:290]; return np.stack([cv2.resize(f,(77,52),interpolation=cv2.INTER_AREA) for f in m]).reshape(len(a),-1).astype(np.float32)
def art(z):   # what the lips are doing in every made frame, in pixels of the straightened face
    L=z['L']; a=z['a']; g=np.linalg.norm(L[:,13]-L[:,14],axis=1); w=np.linalg.norm(L[:,61]-L[:,291],axis=1); lo=L[:,17,1]-L[:,2,1]; ch=L[:,152,1]-L[:,2,1]
    iw=np.linalg.norm(L[:,78]-L[:,308],axis=1); x0,y0=372,380; te=[];dk=[]
    IN=[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]
    for f,l in zip(a,L):
        m=np.zeros(f.shape[:2],np.uint8); cv2.fillPoly(m,[np.round(l[IN]-[x0,y0]).astype(np.int32)],1); G=f.astype(np.float32).mean(2); v=G[m>0]
        te.append(np.percentile(v,85) if len(v)>12 else 0); dk.append(float((v<22).sum()) if len(v) else 0)
    return np.stack([g,w,lo,ch,iw,np.array(te),np.array(dk)],1)
if __name__=='__main__':
    m,c=sys.argv[1:3]
    for d,v in (('hi','null'),('fr','scale=1066:800:flags=area')): os.makedirs(f'{m}/{d}/{c}',exist_ok=True); subprocess.run(['ffmpeg','-v','error','-y','-i',f'{m}/{c}.mp4','-vf',v,'-q:v','2',f'{m}/{d}/{c}/%04d.jpg'],check=True)
    look=landmarker(); P=[];B=[]
    for f in sorted(glob.glob(f'{m}/fr/{c}/*.jpg')): p,b=look(cv2.imread(f)); P.append(p); B.append([b[k] for k in sorted(b)])
    np.savez(f'{m}/{c}-lm.npz',P=np.stack(P),B=np.array(B),names=sorted(b)); print(m,c,len(P))

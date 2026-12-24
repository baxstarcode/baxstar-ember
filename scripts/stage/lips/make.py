# From the made footage of a man speaking to what the page needs: his mouths (one sheet), his film, where his head is in it, and lips.json.
#   python3 make.py pool cmd|dep         measure every made picture (after face.py for each of his clips)
#   python3 make.py pick cmd|dep         choose the pictures that carry the most speech, and say how often M, B and P are really closed
#   python3 make.py bake cmd|dep 1.7     write the sheet and the film into web/; the number is how bright he is (1.7 the commander, 1.6 the deputy)
#   python3 make.py pack cmd dep         the ear and the men into web/lips.json
# Then web/* goes to assets/ember/stage/places/silo/, beside lips.mjs. Needs Pillow and scikit-learn as well.
import sys, os, glob, json, base64, hashlib, subprocess, pickle, numpy as np, cv2
from multiprocessing import Pool; from sklearn.decomposition import PCA
from ear import *; from face import sim, ST, small, art
CO=[0,1,2,5]; SCL=np.array([7.5,6.6,8.3,11.]); WT=np.array([1.3,1.1,.8,.5])
DOM={'P':(4,.022,.022),'F':(2.4,.03,.03),'W':(1.9,.05,.035),'OW':(1.5,.05,.05),'AO':(1.5,.05,.05),'UH':(1.2,.04,.04),'AA':(1.5,.045,.045),'AE':(1.4,.045,.045),'E':(1.4,.04,.04),'I':(1.35,.04,.04),'SH':(1.5,.045,.04),'S':(.8,.03,.03),'TH':(.8,.03,.03),'R':(.8,.04,.04),'AH':(.5,.03,.03),'Y':(.7,.03,.03),'L':(.5,.03,.03),'T':(.35,.025,.025),'N':(.35,.025,.025),'K':(.3,.025,.025),'H':(.15,.02,.02),'_':(1.1,.05,.05)}
LAG=.055
def table(R,lab,CLIPS,sharp=1.35):
    al=np.concatenate([R[c] for c in CLIPS])[:,CO]; m0=np.median(al,0); T={}
    for v in VN:
        x=np.array([R[c][k][CO] for c in CLIPS for k in range(len(R[c])) if VN[VI[lab[c][min(len(lab[c])-1,max(0,k*4+6))]]]==v]); T[v]=m0+(np.median(x,0)-m0)*sharp if len(x)>3 else m0
    lo=lambda i,p:np.percentile(al[:,i],p)
    T['P'][0]=min(T['P'][0],2.2); T['P'][2]=min(T['P'][2],lo(2,35)); T['F'][0]=min(T['F'][0],5); T['F'][2]=lo(2,15); T['_']=np.array([lo(0,12),102,lo(2,20),lo(3,30)])
    for v in('W','OW','AO'): T[v][1]=min(T[v][1],lo(1,8))
    T['AA'][0]=max(T['AA'][0],lo(0,88)); T['AE'][0]=max(T['AE'][0],lo(0,85)); T['W'][0]=min(T['W'][0],8)
    return np.array([T[v] for v in VN]),al
def track(p,TB,n,fps=25,lag=LAG):
    """p: which sound, every 10 ms. Gives where the lips should be in every picture."""
    hz=100; m=len(p); tt=np.arange(n)/fps+lag; tau=np.arange(-14,15)/hz; out=np.zeros((n,4)); clo=np.zeros(n)
    for k,t in enumerate(tt):
        i=np.clip(np.round((t+tau)*hz).astype(int),0,m-1); f=(t*hz-np.round(t*hz))/hz; num=np.zeros(4);den=1e-6
        for vi,v in enumerate(VN):
            a,b,c=DOM[v]; d=tau; K=np.exp(-.5*(d/np.where(d<0,c,b))**2); w=a*(p[i,vi]*K).sum()/hz/.05; num+=w*TB[vi]; den+=w
        out[k]=num/den; pi=VN.index('P'); clo[k]=np.clip((p[i,pi]*np.exp(-.5*(tau/.018)**2)).sum()/hz/.018,0,1)
    out[:,0]=out[:,0]*(1-clo)+TB[VN.index('P')][0]*clo; return out,clo
def choose(tgt,Rz,z,nxt,lam=.12,q=None,qw=0.,topk=90,clo=None):
    E=(z**2).sum(1).mean(); D=((tgt[:,None]-Rz[None])/SCL*WT)**2
    if clo is not None: D[:,:,0]*=1+3*clo[:,None]      # lips that must meet are worth more than a smooth run
    D=D.sum(2)
    if q is not None: D+=qw*((q[:,None]-z[None])**2).sum(2)/E
    n=len(tgt); C=np.argsort(D,1)[:,:topk]; prev=C[0]; Q=((z**2).sum(1)[:,None]+(z**2).sum(1)[None]-2*z@z.T)/E; cost=D[0,prev].copy(); cand=[prev]; back=[]
    for k in range(1,n):
        kp=np.argsort(cost)[:70]; f=nxt[prev[kp]]; f=f[f>=0]; cur=np.unique(np.r_[C[k],f]); pk=prev[kp]; nx=np.where(nxt[pk]>=0,nxt[pk],pk)
        T=lam*(5*Q[nx][:,cur]+(nx[:,None]!=cur[None])*1.+1.5*(pk[:,None]==cur[None]))
        tot=cost[kp][:,None]+T; bb=tot.argmin(0); b=kp[bb]; tot_=tot[bb,np.arange(len(cur))]; cost=tot_+D[k,cur]; back.append(b); prev=cur; cand.append(cur)
    o=[int(cost.argmin())]
    for b in back[::-1]: o.append(int(b[o[-1]]))
    o=o[::-1]; return np.array([cand[k][o[k]] for k in range(n)])
MEN={ # clips of him, which of them the film is (clip, first picture, how many), the shot (left, top, width in a 1066x800 picture), pictures kept
 'cmd':dict(dir='cmd',clips='ABCD',say=lambda c:c,base=('A',60,200),shot=(118,81,831),keep=200),
 'dep':dict(dir='dep',clips='DE',say=lambda c:'d'+c,base=('D',160,200),shot=(118,81,831),keep=200)}
W,H=1066,800; S=1450/W; SC=np.diag([S,S,1.]); BOX=(372,380,716,660); OUT=(800,600); TB_=(408,378,680,628); COLS=16; OVAL=(544,502,108,98,-8)
h3=lambda m:np.vstack([m,[0,0,1]])
def canon(m):      # his face, laid over the commander's: eyes on eyes, mouth on mouth
    R=np.load('cmd/A-lm.npz')['P'][:,:,:2].mean(0)
    if m=='cmd': return R
    D=np.load(f"{MEN[m]['dir']}/{MEN[m]['clips'][0]}-lm.npz")['P'][:,:,:2].mean(0); T=sim(D[ST],R[ST]); D=(T[:,:2]@D.T).T+T[:,2]; return D+(R[[61,291]].mean(0)-D[[61,291]].mean(0))
def pool(m):
    q=MEN[m]; R=canon(m); out={}; x0,y0,x1,y1=BOX
    for c in q['clips']:
        P=np.load(f"{q['dir']}/{c}-lm.npz")['P'][:,:,:2]; M=np.array([sim(p[ST],R[ST]) for p in P]); k=np.array([1,2,3,2,1.])/9; Mp=np.pad(M,((2,2),(0,0),(0,0)),'edge'); M=sum(k[i]*Mp[i:len(M)+i] for i in range(5)).astype(np.float32); a=[]
        for f,t in zip(sorted(glob.glob(f"{q['dir']}/fr/{c}/*.jpg")),M): t=t.copy(); t[:,2]-=[x0,y0]; a.append(cv2.warpAffine(cv2.imread(f),t,(x1-x0,y1-y0),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE))
        a=np.stack(a); L=np.einsum('nij,npj->npi',M[:,:,:2],P)+M[:,None,:,2]; out[c]=dict(a=a,M=M,L=L)
    CL=q['clips']; RR={c:art(out[c]) for c in CL}; SS={c:small(out[c]['a']) for c in CL}; SS={c:SS[c]-SS[c].mean(0) for c in CL}
    pc=PCA(16,svd_solver='randomized',random_state=0).fit(np.concatenate([SS[c] for c in CL])); z=np.concatenate([pc.transform(SS[c]) for c in CL]); refs=[(c,i) for c in CL for i in range(len(RR[c]))]
    nxt=np.array([i+1 if i+1<len(refs) and refs[i+1][0]==refs[i][0] else -1 for i in range(len(refs))])
    pickle.dump(dict(R=RR,M={c:out[c]['M'] for c in CL},z=z,refs=refs,nxt=nxt,mean=out[CL[0]]['a'].mean(0)),open(f'{m}-pool.pkl','wb')); al=np.concatenate([RR[c] for c in CL]); print(m,len(refs),'gap',np.percentile(al[:,0],[5,25,50,75,95,100]).round(1),'width',np.percentile(al[:,1],[1,8,50,92,99]).round(1),'low',np.percentile(al[:,2],[5,50,95]).round(1),'teeth',np.percentile(al[:,5],[5,50,95]).round(0))
def mouths(m): q=MEN[m]; D=pickle.load(open(f'{m}-pool.pkl','rb')); TB,al=table(D['R'],{c:lab[q['say'](c)] for c in q['clips']},q['clips']); return D,TB,al[:,:]
def heard(net,c): P=soft22(net,F[c])**1.5; return P/P.sum(1,keepdims=True)
def soft22(net,f): p=np.zeros((len(f),len(VN)),np.float32); p[:,net.classes_]=net.predict_proba(f); return p
def score(j,Rz,y):      # how many M, B and P are really closed
    hit=[]; ch=np.r_[0,np.flatnonzero(np.diff(y))+1,len(y)]
    for a,b in zip(ch[:-1],ch[1:]):
        if VN[VI[y[a]]]=='P': hit.append(Rz[j][max(0,int((a/100-.10)*25)):int(np.ceil((b/100+.02)*25))+1,0].min()<5)
    return round(float(np.mean(hit)),2),len(hit)
def pick(m):
    q=MEN[m]; net=pickle.load(open('ears.pkl','rb')); D,TB,al=mouths(m); z,nxt=D['z'],D['nxt']; use=np.zeros(len(z)); tg={}; mine=[c for c in TXT if (c[0]=='d')==(m=='dep')]
    for c in mine: tg[c],cl=track(heard(net,c),TB,int(np.ceil(len(F[c])/100*25))); np.add.at(use,choose(tg[c],al,z,nxt,.12,clo=cl),1)
    print('used',(use>0).sum(),'of',len(use)); t='dT' if m=='dep' else 'T'; no=pickle.load(open('ears-noT.pkl','rb')); n=len(tg[t]); tt,cl=track(heard(no,t),TB,n); j=choose(tt,al,z,nxt,.12,clo=cl); print('all pictures: M B P closed',score(j,al,lab[t]),'fit',np.abs(tt-al[j]).mean(0).round(1))
    for N in (160,200,260):
        keep=np.zeros(len(z),bool); o=np.argsort(-(use+.5*np.r_[use[1:],0]+.5*np.r_[0,use[:-1]])); keep[o[:N]]=True; ix=np.flatnonzero(keep); inv=-np.ones(len(z),int); inv[ix]=np.arange(len(ix)); nx=np.where(nxt[ix]>=0,inv[np.maximum(nxt[ix],0)],-1); j=choose(tt,al[ix],z[ix],nx,.12,clo=cl)
        print(N,'M B P closed',score(j,al[ix],lab[t]),'fit',np.abs(tt-al[ix][j]).mean(0).round(1),'runs',round(float((nx[j[:-1]]==j[1:]).mean()),2)); np.save(f'{m}-ix{N}.npy',ix)
    return
def grade(f,g_): g=f[...,0]*.114+f[...,1]*.587+f[...,2]*.299; g=np.clip(g/255*g_,0,1)**.92*.9+.03; return np.clip(np.stack([g*.88,g*.985,g*.84],2)*255,0,255).astype(np.uint8)
def geo(m): cx,cy,cw=MEN[m]['shot']; K=OUT[0]/cw; V=np.array([[K,0,-cx*K],[0,K,-cy*K],[0,0,1.]]); X0,Y0,X1,Y1=TB_; U=np.array([[K,0,-X0*K],[0,K,-Y0*K],[0,0,1.]]); return K,V,U,int(round((X1-X0)*K)),int(round((Y1-Y0)*K))
def tile(a): m,c,k,g=a; q=MEN[m]; K,V,U,tw,th=geo(m); T=U@h3(POOL['M'][c][k])@np.linalg.inv(SC); return grade(cv2.warpAffine(cv2.imread(f"{q['dir']}/hi/{c}/{k+1:04d}.jpg"),T[:2],(tw,th),flags=cv2.INTER_AREA).astype(np.float32),g)
def shot(a): m,k,g=a; q=MEN[m]; K,V,U,tw,th=geo(m); c,b0,n=q['base']; o=grade(cv2.warpAffine(cv2.imread(f"{q['dir']}/hi/{c}/{b0+k+1:04d}.jpg"),(V@np.linalg.inv(SC))[:2],OUT,flags=cv2.INTER_AREA).astype(np.float32),g); cv2.imwrite(f'out/{m}/{k:05d}.png',o); return o
def bake(m,g):
    global POOL; from PIL import Image; q=MEN[m]; POOL=pickle.load(open(f'{m}-pool.pkl','rb')); ix=np.load(f"{m}-ix{q['keep']}.npy"); K,V,U,tw,th=geo(m); c,b0,n=q['base']; os.makedirs(f'out/{m}',exist_ok=True); [os.remove(x) for x in glob.glob(f'out/{m}/*.png')]
    with Pool(4) as p: tl=p.map(tile,[(m,)+POOL['refs'][i]+(g,) for i in ix]); p.map(shot,[(m,k,g) for k in range(n)])
    A=np.zeros((-(-len(ix)//COLS)*th,COLS*tw,3),np.uint8)
    for i,t in enumerate(tl): A[i//COLS*th:(i//COLS+1)*th,i%COLS*tw:(i%COLS+1)*tw]=t
    im=Image.fromarray(A[...,::-1]); im.save(f'web/{m}-lips.webp',quality=66,method=6); im.resize((im.width//2,im.height//2),Image.LANCZOS).save(f'web/{m}-lips-s.webp',quality=58,method=6)
    for i,k in enumerate(list(range(n))+list(range(n-2,0,-1))): os.symlink(f'{k:05d}.png',f'out/{m}/s{i:05d}.png')
    X='-c:v libx264 -preset veryslow -profile:v main -pix_fmt yuv420p -g 50 -movflags +faststart -an'
    for s,crf,vf,j in (('',30,'hqdn3d=1.5:1.5:4:4',6),('-s',29,'scale=400:300:flags=lanczos,hqdn3d=1:1:3:3',5)): subprocess.run(f'ffmpeg -v error -y -r 25 -i out/{m}/s%05d.png {X} -crf {crf} -vf "{vf}" web/{m}-face{s}.mp4 && ffmpeg -v error -y -i web/{m}-face{s}.mp4 -frames:v 1 -q:v {j} web/{m}-face{s}.jpg',shell=True,check=True)
    ps=[]
    for k in range(n): T=V@np.linalg.inv(h3(POOL['M'][c][k+b0]))@np.linalg.inv(U); ps.append([T[0,0],T[1,0],T[0,2],T[1,2]])
    np.save(f'web/{m}-pose.npy',np.array(ps,np.float32)); print({f:os.path.getsize(f) for f in sorted(glob.glob(f'web/{m}-*'))})
b=lambda a,t:base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode()
def q8(w): s=np.abs(w).max(0)/127+1e-9; return dict(w=b(np.round(w/s),'<i1'),s=b(s,'<f4'))      # one step for each neuron
def one(m):
    q=MEN[m]; D,TB,al=mouths(m); ix=np.load(f"{m}-ix{q['keep']}.npy"); nxt=D['nxt']; inv=-np.ones(len(nxt),int); inv[ix]=np.arange(len(ix)); nx=np.where(nxt[ix]>=0,inv[np.maximum(nxt[ix],0)],-1); K,V,U,tw,th=geo(m)
    z=D['z'][ix]/np.sqrt((D['z']**2).sum(1).mean()); d=(((al[ix]-TB[VN.index('_')])/SCL*WT)**2).sum(1); rest=int(np.argmin(d)); ver=hashlib.md5(b''.join(open(f'web/{m}-{f}','rb').read() for f in ('face.mp4','face-s.mp4','lips.webp','lips-s.webp'))).hexdigest()[:8]; o=OVAL; print(m,'rest',rest,'tile',tw,th)
    return dict(v=ver,film=f'{m}-face',lips=f'{m}-lips',tile=[tw,th,COLS],size=list(OUT),oval=[(o[0]-TB_[0])*K,(o[1]-TB_[1])*K,o[2]*K,o[3]*K,o[4]],want=b(TB/SCL*WT,'<f4'),shape=b(al[ix]/SCL*WT,'<f4'),look=b(z,'<f4'),next=b(nx,'<i2'),pose=b(np.load(f'web/{m}-pose.npy'),'<f4'),rest=rest)
if __name__=='__main__':
    do=sys.argv[1]; m=sys.argv[2] if len(sys.argv)>2 else None
    if do=='pool': pool(m)
    if do=='pick': pick(m)
    if do=='bake': bake(m,float(sys.argv[3]))
    if do=='pack':
        net=pickle.load(open('ears.pkl','rb')); w1,w2=net.coefs_; b1,b2=net.intercepts_; assert list(net.classes_)==list(range(len(VN)))
        json.dump(dict(ears=dict(mu=b(mu,'<f4'),sd=b(sd,'<f4'),one=dict(**q8(w1),b=b(b1,'<f4')),two=dict(**q8(w2),b=b(b2,'<f4')),sounds=VN),**{k:one(k) for k in sys.argv[2:]},pull=[DOM[v] for v in VN]),open('web/lips.json','w'),separators=(',',':')); print(os.path.getsize('web/lips.json'))

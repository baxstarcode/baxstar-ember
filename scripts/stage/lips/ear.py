# The ear: which mouth-sound is made in every hundredth of a second of the officers' two voices.
#   python3 ear.py align     where each sound of the known lines falls (starts from the word times ElevenLabs gives with a clip)
#   python3 ear.py train     the small net: ears.pkl for the page, ears-noT.pkl without the two test lines, to measure with
# Needs numpy, scikit-learn, cmudict and ffmpeg. The clips are cmd/<name>.mp3 and dep/<name>.mp3 in the working folder.
import numpy as np, subprocess, re, pickle, os, sys, warnings; warnings.filterwarnings('ignore')
import cmudict; from sklearn.neural_network import MLPClassifier
SR=16000; N=400; HOP=160; NF=512; NM=32
def pcm(path):
    r=subprocess.run(['ffmpeg','-v','error','-i',path,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).copy()
def melbank():
    m=lambda f:2595*np.log10(1+f/700); im=lambda m:700*(10**(m/2595)-1)
    e=im(np.linspace(m(80),m(7600),NM+2)); b=e*NF/SR; F=np.zeros((NM,NF//2+1),np.float32)
    k=np.arange(NF//2+1)
    for i in range(NM):
        a,c,d=b[i:i+3]; F[i]=np.maximum(0,np.minimum((k-a)/(c-a),(d-k)/(d-c)))
    return F
MB=melbank(); HANN=np.hanning(N+1)[:-1].astype(np.float32)
def logmel(x):
    x=np.concatenate([np.zeros(N//2,np.float32),x,np.zeros(N,np.float32)])
    n=(len(x)-N)//HOP+1
    fr=np.stack([x[i*HOP:i*HOP+N]*HANN for i in range(n)])
    P=np.abs(np.fft.rfft(fr,NF))**2
    return np.log(P@MB.T+1e-5)       # frame i is centred on i*10 ms

# ----- the lines, and when each word is said -----
W={'A':"The .000 .116 wind .174 .418 goes .488 .743 north .836 1.149 by 1.219 1.416 three 1.509 2.078 five 2.357 2.809 to 2.856 2.914 ten 2.984 3.181 below 3.251 3.843 so 4.284 4.446 the 4.504 4.574 big 4.609 4.76 house 4.83 5.12 stays 5.166 5.515 put 5.584 6.06 and 6.571 6.71 you 6.78 6.873 owe 6.954 7.105 Bob 7.14 7.372 a 7.43 7.453 call 7.523 7.837 before 7.918 8.185 we 8.22 8.289 move 8.347 8.556 the 8.591 8.661 fuel 8.696 8.928 truck 8.986 9.23 or 9.288 9.358 check 9.427 9.648 both 9.729 9.938 pumps 9.996 10.681",
'B':"Put 0 .174 your .221 .337 boots .372 .627 on .708 1.103 shut 1.312 1.544 the 1.591 1.66 valve 1.707 2.264 choose 2.543 2.914 a 2.937 2.972 good 3.007 3.158 pair 3.204 3.39 of 3.437 3.483 gloves 3.553 4.18 and 4.389 4.551 watch 4.621 4.876 the 4.946 5.015 voltage 5.062 5.712 since 6.095 6.351 nobody 6.409 6.757 opens 6.815 7.094 that 7.129 7.268 heavy 7.326 7.523 door 7.581 7.86 without 7.988 8.348 the 8.382 8.452 yellow 8.498 8.742 code 8.812 9.474",
'C':"Whoever 0 .418 wrote .464 .708 this .743 .906 memo 1.022 1.37 should 1.44 1.672 be 1.719 1.823 ashamed 1.881 2.671 the 3.112 3.216 fish 3.309 3.611 are 3.657 3.774 shallow 3.808 4.47 the 4.981 5.109 ice 5.202 5.492 is 5.55 5.654 thick 5.77 6.27 and 6.711 6.862 we 6.908 7.013 push 7.071 7.303 that 7.373 7.512 green 7.582 7.849 button 7.918 8.185 five 8.278 8.917 six 9.242 10.066 maybe 10.507 10.809 seven 10.879 11.216 more 11.274 11.459 times 11.506 12.353",
'T':"You 0 .116 wanted .163 .383 to .406 .453 see .511 .673 me .731 .836 say .929 1.173 it 1.231 1.533 so 1.974 2.113 watch 2.171 2.392 my 2.45 2.531 mouth 2.612 3.135 Every 4.087 4.447 word 4.528 4.807 I 4.865 4.888 speak 5.039 5.434 now 5.527 5.724 moves 5.84 6.246 these 6.304 6.502 lips 6.56 7.14 because 7.523 7.825 the 7.86 7.941 sound 8.034 8.487 itself 8.556 9.102 is 9.706 9.868 driving 9.926 10.286 them 10.333 10.623 Bring 11.575 11.772 me 11.819 11.888 the 11.923 11.993 weather 12.039 12.515 a 12.724 12.794 bill 12.864 13.247 or 13.282 13.386 a 13.433 13.456 bad 13.491 13.711 idea 13.769 14.373 and 14.884 15.023 I'll 15.058 15.163 read 15.197 15.337 it 15.371 15.441 to 15.522 15.58 you 15.65 15.766 with 15.859 16.01 a 16.056 16.08 straight 16.126 16.416 face 16.463 17.067 Now 17.879 18.274 what 19.087 19.238 do 19.272 19.319 you 19.354 19.423 need 19.481 20.062"}
D=cmudict.dict()
def get(c):
    t=W[c].split(); return [(t[i],float(t[i+1]),float(t[i+2])) for i in range(0,len(t),3)]
def phones(w): 
    return [p.rstrip('012') for p in D[w.lower()][0]]
# the deputy's own word times for the same lines
W['dD']="Bob 0 .58 pop .801 1.022 the 1.092 1.161 hatch 1.219 1.626 bump 1.765 2.009 the 2.055 2.125 pump 2.171 2.613 and 2.775 2.938 move 3.019 3.286 that 3.321 3.495 fuel 3.565 3.878 before 3.948 4.284 five 4.354 4.969 We 5.434 5.596 view 5.701 5.898 the 5.956 6.038 map 6.096 6.56 weigh 6.746 6.943 the 6.978 7.048 bait 7.106 7.582 and 7.803 7.977 prove 8.058 8.406 it 8.441 8.522 works 8.58 9.219 My 9.683 9.823 father 9.927 10.241 owes 10.299 10.473 me 10.531 10.624 a 10.67 10.705 beer 10.786 11.32 how 11.785 11.959 about 12.017 12.296 now 12.354 12.876 oh 13.224 13.422 boy 13.526 14.153 the 14.502 14.664 whole 14.722 15.001 yard 15.059 15.384 froze 15.454 15.767 over 15.813 16.266 You 16.731 16.882 two 16.951 17.114 choose 17.172 17.451 a 17.474 17.509 shovel 17.567 18.043 ask 18.182 18.414 Pam 18.472 18.681 about 18.739 18.971 February 19.029 19.598 or 19.703 19.842 maybe 19.9 20.144 March 20.202 20.713 He 21.177 21.305 thinks 21.363 21.618 the 21.665 21.746 path 21.804 22.036 is 22.094 22.176 smooth 22.222 22.745 but 22.907 23.058 the 23.105 23.186 other 23.244 23.441 half 23.499 23.673 is 23.732 23.836 mud 23.917 24.405 so 24.625 24.753 look 24.811 24.997 up 25.067 25.357 push 25.519 26.088 pull 26.193 26.797 and 26.832 26.994 wave 27.052 27.296 goodbye 27.331 28.051 A 28.457 28.562 very 28.666 28.922 heavy 28.98 29.212 vest 29.27 29.734 apples 29.99 30.535 webs 30.698 31.209 lobsters 31.244 31.952 above 32.114 32.451 and 32.486 32.556 beyond 32.614 33.252"
W['dE']="The 0 .139 wind .197 .36 goes .418 .615 north .685 .917 by .975 1.149 three 1.219 1.579 five 1.625 1.892 to 1.927 1.985 ten 2.043 2.217 below 2.275 2.798 so 3.541 3.68 the 3.738 3.819 big 3.877 4.052 house 4.11 4.342 stays 4.365 4.621 put 4.679 5.12 and 5.991 6.141 you 6.199 6.304 owe 6.408 6.606 Bob 6.675 6.977 a 7.035 7.058 call 7.128 7.395 before 7.465 7.755 we 7.79 7.871 move 7.941 8.161 the 8.184 8.254 fuel 8.312 8.533 truck 8.579 8.835 or 9.055 9.218 check 9.287 9.531 both 9.601 9.833 pumps 9.891 10.402 Put 11.04 11.203 your 11.249 11.377 boots 11.435 11.691 on 11.76 12.074 shut 12.155 12.376 the 12.422 12.492 valve 12.55 13.13 choose 13.27 13.537 a 13.571 13.595 good 13.676 13.873 pair 13.931 14.14 of 14.175 14.222 gloves 14.291 14.814 and 14.976 15.127 watch 15.232 15.545 the 15.592 15.661 voltage 15.719 16.346 since 16.532 16.776 nobody 16.834 17.194 opens 17.252 17.519 that 17.554 17.693 heavy 17.751 17.96 door 18.018 18.262 without 18.32 18.61 the 18.657 18.726 yellow 18.784 19.051 code 19.109 19.702 Whoever 20.34 20.7 wrote 20.758 20.99 this 21.013 21.153 memo 21.234 21.524 should 21.582 21.768 be 21.815 21.896 ashamed 21.942 22.569 the 22.859 22.964 fish 23.033 23.242 are 23.289 23.393 shallow 23.428 23.997 the 24.16 24.276 ice 24.334 24.496 is 24.519 24.589 thick 24.647 25.077 and 25.332 25.483 we 25.541 25.657 push 25.727 25.948 that 26.006 26.156 green 26.226 26.493 button 26.563 26.888 five 27.109 27.643 six 27.933 28.467 maybe 28.757 29.071 seven 29.14 29.454 more 29.512 29.698 times 29.744 30.371"
W['dT']="You 0 .163 wanted .232 .534 to .569 .627 see .685 .848 me .906 1.022 say 1.115 1.347 it 1.405 1.591 so 1.777 1.939 watch 2.044 2.299 my 2.357 2.485 mouth 2.589 3.1 Every 3.739 4.052 word 4.11 4.354 I 4.412 4.447 speak 4.528 4.807 now 4.888 5.097 moves 5.213 5.503 these 5.55 5.747 lips 5.805 6.2 because 6.363 6.699 the 6.734 6.804 sound 6.862 7.105 itself 7.163 7.535 is 7.593 7.686 driving 7.744 8.104 them 8.162 8.464 Bring 9.474 9.671 me 9.718 9.811 the 9.857 9.938 weather 9.996 10.379 a 10.484 10.565 bill 10.67 11.064 or 11.146 11.273 a 11.32 11.343 bad 11.401 11.61 idea 11.668 12.225 and 13.096 13.247 I'll 13.305 13.468 read 13.526 13.712 it 13.77 13.839 to 13.886 13.955 you 14.025 14.118 with 14.176 14.327 a 14.362 14.397 straight 14.455 14.803 face 14.861 15.441 Now 16.451 16.869 what 17.055 17.229 do 17.264 17.334 you 17.392 17.485 need 17.543 18.205"

TXT={'A':"The wind goes north by three, five to ten below, so the big house stays put, and you owe Bob a call before we move the fuel truck or check both pumps.",
'B':"Put your boots on, shut the valve, choose a good pair of gloves, and watch the voltage, since nobody opens that heavy door without the yellow code.",
'C':"Whoever wrote this memo should be ashamed, the fish are shallow, the ice is thick, and we push that green button five, six, maybe seven more times.",
'D':"Bob, pop the hatch, bump the pump, and move that fuel before five. We view the map, weigh the bait, and prove it works. My father owes me a beer, how about now, oh boy, the whole yard froze over. You two choose a shovel, ask Pam about February or maybe March. He thinks the path is smooth, but the other half is mud, so look up, push, pull, and wave goodbye. A very heavy vest, apples, webs, lobsters, above and beyond.",
'T':"You wanted to see me say it, so watch my mouth. Every word I speak now moves these lips, because the sound itself is driving them. Bring me the weather, a bill, or a bad idea, and I'll read it to you with a straight face. Now, what do you need?",
'L':"Morning. Four things on the board, and two of them bite. The wind goes north by three, five to ten below, so the big house stays put. You owe Bob a call before lunch. Move the fuel truck, check both of the pumps, and watch the voltage on the far wall. We have forty five minutes. Put your boots on, shut the valve, and choose a good pair of gloves. Nobody opens that door without the code. I'll hold here while you finish your coffee. What would I do? Wait for the weather, then go. Five, six, seven, eight, nine. Paper first, politics later. That job is yours, this one is mine. The fish are shallow, the ice is thick, and the bait is fresh. Whoever wrote this memo should be ashamed. Push the green button, pull the yellow lever, and think about both. Zero problems. You're early, for once. Enjoy it.",
'U':"Here is the picture for tomorrow. Snow before breakfast, maybe two inches, then a sharp wind out of the northwest at fifteen to twenty five. The high is eleven above, the low is nine below. Your first appointment is at eight thirty, your second one is at noon, and nothing bumps into anything. Three people are waiting on an answer. Pam wants the price of the big pontoon. Vince asked about a refund. Somebody named Walter would like a job, and he spelled it wrong. If you do one thing before supper, pay the propane bill. Fifty six dollars, due Friday. Do not ship the beta before you have backed up the database. I looked at the map, and Highway ten is open, but the bridge by the mill is a mess. Leave about twenty minutes early. The moon is full, the walleye bite should pick up at dusk, and the ice by the public beach measures ten and a half inches. That is good enough for a wheel house, if you keep off the pressure ridge.",
'V':"I would not do that. The problem is not the pump, it is the wiring behind the panel, and you will chase it for a week. Buy the part, call a man who knows, and spend Saturday with your family. Here is a fair answer for the parent who wrote. Thank you for the message. I will look at the paper this afternoon and we can speak about it by phone. Short, warm, and done. The meeting moved from Thursday to Monday at four. Both of us know why. You asked for the history, so here it is. They built this place in nineteen sixty two, poured the concrete in the dead of winter, and hung the whole room on springs, so a blast could shove it around without breaking the men inside. Eight tons of door. Two keys, twelve feet apart, so no one man could turn them both. Nobody ever did. Good. Now go put some gas in the truck, feed the dog, and quit worrying about the robots. We have the watch."}
for _k in 'DTLU': TXT['d'+_k]=TXT[_k]      # the deputy says the same lines
TXT['dE']=' '.join(TXT[k] for k in 'ABC')
SRC=lambda c:f'dep/{c[1]}.mp3' if c[0]=='d' else f'cmd/{c}.mp3'
X={'walleye':['W','AO','L','AY'],"i'll":['AY','L'],"you're":['Y','UH','R'],'pontoon':['P','AA','N','T','UW','N'],'northwest':['N','AO','R','TH','W','EH','S','T'],'shallow':['SH','AE','L','OW'],'database':['D','EY','T','AH','B','EY','S'],'beta':['B','EY','T','AH'],'propane':['P','R','OW','P','EY','N'],'refund':['R','IY','F','AH','N','D']}
def ph(w): return X.get(w.lower()) or phones(w)
def seq(c):
    out=[('sil',None)]
    for w in re.findall(r"[A-Za-z']+",TXT[c]): out+= [(p,w) for p in ph(w)]+[('sil',None)]
    return out
PH=sorted({p for c in TXT for p,_ in seq(c)}); IX={p:i for i,p in enumerate(PH)}
MEL={c:np.maximum(logmel(pcm(SRC(c))),-9) for c in TXT}
K=list(range(-14,15,2))
def cx(M): return np.concatenate([M[np.clip(np.arange(len(M))+k,0,len(M)-1)] for k in K],1)
F={c:cx(MEL[c]) for c in TXT}; mu=np.concatenate(list(F.values())).mean(0); sd=np.concatenate(list(F.values())).std(0)+.3
F={c:((F[c]-mu)/sd).astype(np.float32) for c in F}
def viterbi(lp,s):
    n,m=len(lp),len(s); idx=np.array([IX[p] for p,_ in s]); e=lp[:,idx]; sil=np.array([p=='sil' for p,_ in s])
    INF=-1e9; d=np.full(m,INF); d[0]=e[0,0]; d[1]=e[0,1]; bp=np.zeros((n,m),np.int8)
    mind=2
    for t in range(1,n):
        a=d; b=np.r_[INF,d[:-1]]-.5; c2=np.r_[INF,INF,d[:-2]]-.7; c2[2:][~sil[1:-1]]=INF    # a pause between words may be left out
        q=np.stack([a-.05,b,c2]); k=q.argmax(0); d=q[k,np.arange(m)]+e[t]; bp[t]=k
    j=m-1 if d[m-1]>d[m-2] else m-2; P=np.zeros(n,int)
    for t in range(n-1,-1,-1): P[t]=j; j-=int(bp[t,j])
    return P
def label(P,s): return np.array([IX[s[j][0]] for j in P])
def near(c,n):      # word times known: a word's sounds may only be heard in or next to it
    o=np.full((n,len(PH)),-6.); o[:,IX['sil']]=0
    for w,a,b in get(c):
        i=[IX[p] for p in ph(w)]; o[max(0,int(a*100)-8):int(b*100)+10,i]=0
    return o

def align():
    lab={}
    for c in W:                       # start from the word times that came with four of the clips
        s=seq(c); n=len(F[c]); y=np.full(n,IX['sil'])
        for w,a,b in get(c):
            p=ph(w); a-=.04; e=np.linspace(a,b,len(p)+1)
            for i,q in enumerate(p): y[max(0,int(e[i]*100)):int(e[i+1]*100)]=IX[q]
        en=MEL[c].mean(1); y[en<en.min()+.8]=IX['sil']; lab[c]=y
    for it in range(6):
        cs=list(lab); Xs=np.concatenate([F[c] for c in cs]); Y=np.concatenate([lab[c] for c in cs])
        m=MLPClassifier(hidden_layer_sizes=(96,),alpha=.5,learning_rate_init=2e-3,max_iter=8 if it<4 else 14,batch_size=128,random_state=it).fit(Xs,Y)
        pr=np.log(np.bincount(Y,minlength=len(PH))/len(Y)+1e-3); full=np.full((1,len(PH)),-12.)
        for c in TXT:
            lp=np.full((len(F[c]),len(PH)),-12.); lp[:,m.classes_]=np.log(m.predict_proba(F[c])+1e-5); s=seq(c); P=viterbi(lp-pr*.6+(0 if c not in W else near(c,len(F[c]))),s); lab[c]=label(P,s)
        acc=(m.predict(Xs)==np.concatenate([lab[c] for c in cs])).mean(); print(it,'agree',round(float(acc),3))
    pickle.dump(dict(lab=lab,PH=PH,mu=mu,sd=sd),open('align.pkl','wb'))

# ----- what the mouth does for each sound: 22 kinds -----
lab=pickle.load(open('align.pkl','rb'))['lab'] if os.path.exists('align.pkl') else {}
for _c,_y in lab.items():      # an M, B or P starts with closed lips, before the burst that is heard: never shorter than 6 hundredths
    _p=[PH.index(x) for x in 'MBP']; _on=np.isin(_y,_p); _y=_y.copy(); _st=np.flatnonzero(_on&~np.r_[False,_on[:-1]])
    for _a in _st:
        _b=_a
        while _b<len(_y) and _on[_b]: _b+=1
        if _b-_a<6: _y[max(0,_b-6):_a]=_y[_a]
    lab[_c]=_y
VC={'sil':'_','P':'P','B':'P','M':'P','F':'F','V':'F','TH':'TH','DH':'TH','T':'T','D':'T','S':'S','Z':'S','N':'N','L':'L','SH':'SH','ZH':'SH','CH':'SH','JH':'SH','K':'K','G':'K','NG':'K','HH':'H','R':'R','ER':'R','W':'W','Y':'Y','UW':'W','UH':'UH','OW':'OW','OY':'OW','AO':'AO','AA':'AA','AY':'AA','AW':'AA','AH':'AH','AE':'AE','EH':'E','EY':'E','IH':'I','IY':'I'}
VN=sorted(set(VC.values())); VI=np.array([VN.index(VC[p]) for p in PH])
def fit(tr): return MLPClassifier(hidden_layer_sizes=(128,),alpha=1.,learning_rate_init=2e-3,max_iter=12,batch_size=256,random_state=0).fit(np.concatenate([F[c] for c in tr]),np.concatenate([VI[lab[c]] for c in tr]))
if __name__=='__main__':
    if sys.argv[1]=='align': align()
    if sys.argv[1]=='train':
        m=fit([c for c in TXT if c not in ('T','dT')]); print('never heard:',{t:(m.predict(F[t])==VI[lab[t]]).mean().round(3) for t in ('T','dT')}); pickle.dump(m,open('ears-noT.pkl','wb')); pickle.dump(fit(list(TXT)),open('ears.pkl','wb'))

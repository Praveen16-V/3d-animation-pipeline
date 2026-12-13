import sys, cv2, numpy as np, json
def gray(f): return cv2.cvtColor(cv2.resize(f,(90,160),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
out=[]
for p in sys.argv[1:]:
    if p.endswith('/'):
        import glob; fr=[cv2.imread(x) for x in sorted(glob.glob(p+'*.jpg'))]; fps=float(sys.argv[-1]) if False else 6
    else:
        cap=cv2.VideoCapture(p); fps=cap.get(cv2.CAP_PROP_FPS); fr=[]
        while True:
            ok,f=cap.read()
            if not ok: break
            fr.append(f)
    g=[gray(f) for f in fr]; step=int(round(fps))  # 1 s apart
    d1=[float(np.abs(g[i]-g[i-1]).mean()) for i in range(1,len(g))]
    ds=[float(np.abs(g[i]-g[i-step]).mean()) for i in range(step,len(g),step)]
    out.append({"name":p,"movingFrames%":round(100*np.mean(np.array(d1)>0.004)),"perFrameChangeMedian":round(float(np.median(d1)),4),
                "secondsWithBigChange%":round(100*np.mean(np.array(ds)>0.06)),"changePerSecondMedian":round(float(np.median(ds)),3)})
print(json.dumps(out,indent=1))

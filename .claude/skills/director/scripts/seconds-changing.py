import cv2,numpy as np,glob,sys
fr=[cv2.imread(f) for f in sorted(glob.glob(sys.argv[1]+'/*.jpg'))]
g=[cv2.cvtColor(cv2.resize(f,(90,160)),cv2.COLOR_BGR2GRAY).astype(np.float32)/255 for f in fr]
ds=[float(np.abs(g[i]-g[i-3]).mean()) for i in range(3,len(g),3)]
print('secondsWithBigChange%',round(100*np.mean(np.array(ds)>0.06)),'median',round(float(np.median(ds)),3))

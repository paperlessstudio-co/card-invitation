"""Leaves: olive-brown -> soft sage green. work/plate.png -> plates/plate_sage.png"""
import cv2,numpy as np,sys
a=cv2.imread('work/plate.png').astype(np.float32)/255;b=cv2.imread('work/clean_brown2.png').astype(np.float32)/255
lb=cv2.cvtColor(cv2.GaussianBlur(b,(0,0),1),cv2.COLOR_BGR2Lab);h=np.degrees(np.arctan2(lb[...,2],lb[...,1]));C=np.hypot(lb[...,1],lb[...,2])
al=cv2.imread('work/alpha.png',0)/255.
w=np.clip((h-62)/8,0,1)*np.clip((66-lb[...,0])/6,0,1)*np.clip((C-8)/5,0,1)*(1-al);w=cv2.GaussianBlur(w.astype(np.float32),(0,0),1)
l=cv2.cvtColor(a,cv2.COLOR_BGR2Lab);t=np.radians(27)
A2=(l[...,1]*np.cos(t)-l[...,2]*np.sin(t))*.85;B2=(l[...,1]*np.sin(t)+l[...,2]*np.cos(t))*.85
l[...,1]+=w*(A2-l[...,1]);l[...,2]+=w*(B2-l[...,2])
cv2.imwrite(sys.argv[1],np.clip(cv2.cvtColor(l,cv2.COLOR_Lab2BGR)*255,0,255).round().astype(np.uint8))

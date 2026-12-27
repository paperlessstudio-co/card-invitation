"""Mocha satin -> sage satin (same green family as the website's Soft Pink, Sage & Champagne preview), without fringes."""
import numpy as np, cv2
im=cv2.imread('work/clean_brown.png')
# leftovers of the sample's thin line + a speck
for (x0,y0,x1,y1) in [(178,570,212,586),(958,573,980,590)]:
    m=np.zeros(im.shape[:2],np.uint8);m[y0:y1,x0:x1]=((cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)[y0:y1,x0:x1]<185)*255);m=cv2.dilate(m,np.ones((5,5)))
    im=cv2.inpaint(im,m,4,cv2.INPAINT_TELEA)
sp=np.zeros(im.shape[:2],np.uint8);sp[1783:1808,386:412]=255;im=cv2.inpaint(im,sp,5,cv2.INPAINT_TELEA)
cv2.imwrite('work/clean_brown2.png',im)
a=im.astype(np.float32)/255
L,A,B=cv2.split(cv2.cvtColor(cv2.GaussianBlur(a,(0,0),.8),cv2.COLOR_BGR2Lab));C=np.hypot(A,B);h=np.degrees(np.arctan2(B,A))
H,W=L.shape
m=((L<50)&(h>42.3)&(h<61)&(C>13))|((L<13)&(h>25)&(h<75))
# seal + interior of paper are never satin
s=np.zeros((H,W),np.uint8);cv2.circle(s,(223,1712),84,1,-1);m&=(s==0)
m=m.astype(np.uint8);
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((2,2)))
n,lb,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
m=(st[lb,4]>60)&(lb>0)
# bright satin folds have the ribbon's hue: marked by hand
fz=np.zeros((H,W),np.uint8)
R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
for q in [[(740,0),(1080,0),(1080,190),(1000,150),(940,110),(740,110)],R(925,150,1000,200),R(835,193,893,222),R(1008,205,1080,325),R(1030,365,1065,400),R(0,790,114,885),R(236,0,302,18),R(0,890,16,925),R(0,1185,98,1255),R(990,1080,1080,1120),R(0,1795,175,1920),[(405,1860),(520,1862),(520,1795),(465,1805)]]:
    cv2.fillPoly(fz,[np.array(q)],1)
m|=(fz>0)&(L<66)
inv=(~m).astype(np.uint8);n,lb,st,_=cv2.connectedComponentsWithStats(inv,connectivity=4);m|=(st[lb,4]<25)
m=m.astype(np.float32);cv2.imwrite('work/mask.png',m*255)
def gf(I,p,r,eps):  # colour-guided filter via grey guides averaged
    b=lambda x:cv2.blur(x,(2*r+1,)*2)
    I3=I.reshape(H,W,3);mI=b(I3);mp=b(p);cov=b(I3*p[...,None])-mI*mp[...,None]
    S=np.empty((H,W,3,3),np.float32)
    for i in range(3):
        for j in range(3): S[...,i,j]=b(I3[...,i]*I3[...,j])-mI[...,i]*mI[...,j]
    S+=np.eye(3,dtype=np.float32)*eps
    k=np.linalg.solve(S,cov[...,None])[...,0];q=mp-(k*mI).sum(-1)
    return (b(k)*I3).sum(-1)+b(q)
al=np.clip(gf(a,m,4,1e-4),0,1);al=np.clip((al-.06)/.86,0,1)
near=cv2.dilate(m,np.ones((7,7)));al*=near;al=np.maximum(al,cv2.erode(m,np.ones((3,3))))
cv2.imwrite('work/alpha.png',al*255)
core=cv2.erode(m,np.ones((3,3)));w=cv2.GaussianBlur(core,(0,0),4)
F=cv2.GaussianBlur(a*core[...,None],(0,0),4)/np.maximum(w,1e-4)[...,None]
F=np.where(core[...,None]>0,a,np.where(w[...,None]>1e-3,F,a))
def S(F):
    l=cv2.cvtColor(F.astype(np.float32),cv2.COLOR_BGR2Lab);x=l[...,0]
    y=np.interp(x,[5,15,30,45,60],[31,42,57,71,80]).astype(np.float32)     # lighter cloth, same folds
    c=np.interp(y,[30,55,80],[11,16,13]).astype(np.float32);t=np.radians(128)
    return cv2.cvtColor(np.dstack([y,c*np.cos(t),c*np.sin(t)]).astype(np.float32),cv2.COLOR_Lab2BGR)
o=a+al[...,None]*(S(F)-F)
cv2.imwrite('work/plate.png',np.clip(o*255,0,255).round().astype(np.uint8))

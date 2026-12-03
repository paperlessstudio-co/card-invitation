"""Remove baked-in typography from the master artwork (mask by colour difference + LaMa inpaint)."""
import sys, cv2, numpy as np
from PIL import Image
from simple_lama_inpainting import SimpleLama
src, out_img, out_mask = sys.argv[1:4]
img = cv2.cvtColor(np.asarray(Image.open(src).convert('RGB')), cv2.COLOR_RGB2BGR)
lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
# background estimate: big median on each channel
bg = np.dstack([cv2.medianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2LAB)[:, :, c], 61) for c in range(3)]).astype(np.float32)
diff = np.sqrt(((lab - bg) ** 2).sum(2))
boxes = [(270,325,680,420),(240,425,700,465),(400,480,530,556),(205,535,745,760),
         (150,680,195,730),(750,700,800,755),(430,755,560,845),(205,830,725,1085),
         (290,1080,650,1120),(300,1118,645,1178),(340,1180,600,1205)]
region = np.zeros(diff.shape, np.uint8)
for x0,y0,x1,y1 in boxes: region[y0:y1, x0:x1] = 1
mask = ((diff > 9) & (region > 0)).astype(np.uint8) * 255
mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3,3),np.uint8))
mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
mask[region == 0] = 0
cv2.imwrite(out_mask, mask)
res = SimpleLama()(Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)), Image.fromarray(mask))
res = res.crop((0,0,img.shape[1],img.shape[0]))
# keep original pixels outside mask (LaMa can shift colours slightly)
r = np.asarray(res).astype(np.float32); o = cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(np.float32)
m = cv2.GaussianBlur(mask, (7,7), 0)[..., None] / 255.
Image.fromarray((r*m + o*(1-m)).astype(np.uint8)).save(out_img)
print('done', mask.mean()/255)

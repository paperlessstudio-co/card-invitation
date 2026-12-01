import cv2, numpy as np, json, sys
S = sys.argv[1]
img = cv2.imread(f"{S}/card.png")
H, W = img.shape[:2]
# element boxes (x0,y0,x1,y1) in 1080x1920 space
boxes = {
    "bism":   (350, 385, 770, 480),
    "div1":   (250, 488, 835, 562),
    "majlis": (175, 560, 965, 615),
    "spk1":   (195, 675, 300, 790),
    "arien":  (280, 640, 880, 885),
    "spk2":   (815, 815, 930, 950),
    "amp":    (470, 870, 710, 975),
    "spk3":   (235, 985, 295, 1055),
    "amir":   (280, 935, 900, 1160),
    "div2":   (275, 1155, 845, 1235),
    "date":   (330, 1240, 800, 1310),
    "bow":    (470, 1320, 650, 1440),
    "quote":  (295, 1450, 835, 1518),
    "hline":  (430, 1512, 700, 1575),
}
lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
med = cv2.medianBlur(img, 41)
medlab = cv2.cvtColor(med, cv2.COLOR_BGR2LAB).astype(np.float32)
diff = np.sqrt(((lab - medlab) ** 2 * np.array([1, 1.6, 1.6])).sum(-1))
paperish = (medlab[..., 0] > 175).astype(np.uint8)
paperish = cv2.erode(paperish, np.ones((9, 9), np.uint8))
raw = ((diff > 13) & (paperish > 0)).astype(np.uint8)
mask = np.zeros((H, W), np.uint8)
for k, (x0, y0, x1, y1) in boxes.items():
    mask[y0:y1, x0:x1] = raw[y0:y1, x0:x1]
mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
cv2.imwrite(f"{S}/textmask.png", mask * 255)
blank = cv2.inpaint(img, mask, 6, cv2.INPAINT_TELEA)
# re-grain inpainted area to match paper texture
noise = np.random.default_rng(1).normal(0, 3.2, img.shape).astype(np.float32)
noise = cv2.GaussianBlur(noise, (0, 0), 0.8)
m3 = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2)[..., None]
blank = np.clip(blank.astype(np.float32) + noise * m3, 0, 255).astype(np.uint8)
cv2.imwrite(f"{S}/blank.png", blank)
json.dump(boxes, open(f"{S}/boxes.json", "w"))
print("mask px", mask.sum())

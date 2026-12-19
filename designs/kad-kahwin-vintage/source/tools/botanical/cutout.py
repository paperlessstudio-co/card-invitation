# Cut a botanical plate out of its paper background -> RGBA PNG
import sys, cv2, numpy as np
def cut(src, dst, maxs=2200, t0=7.0, t1=16.0, minfrac=0.004, bottom=0.10, top=0.06):
    im = cv2.imread(src); h, w = im.shape[:2]; s = maxs / max(h, w)
    if s < 1: im = cv2.resize(im, (int(w*s), int(h*s)), interpolation=cv2.INTER_AREA)
    h, w = im.shape[:2]
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    # 1) rough mask from border colour
    # paper colour = most common light colour in the central 80% of the plate
    cy0, cy1, cx0, cx1 = int(h*.1), int(h*.9), int(w*.1), int(w*.9)
    cen = lab[cy0:cy1, cx0:cx1].reshape(-1, 3)
    q = (cen // 4).astype(np.int32); key = q[:, 0] * 4096 + q[:, 1] * 64 + q[:, 2]
    vals, cnt = np.unique(key, return_counts=True); mkey = vals[np.argmax(cnt)]
    med = np.median(cen[key == mkey], 0)
    import os
    if os.environ.get('MODE') == 'border':
        b = np.concatenate([lab[:20].reshape(-1,3), lab[-20:].reshape(-1,3), lab[:, :20].reshape(-1,3), lab[:, -20:].reshape(-1,3)])
        med = np.median(b, 0)
    d0 = np.sqrt(((lab - med)**2 * [0.6, 1.4, 1.4]).sum(2))
    rough = (d0 > 14).astype(np.uint8)
    rough = cv2.dilate(rough, np.ones((25, 25), np.uint8))
    # 2) smooth paper model by inpainting the subject at low res
    sm = 4; small = cv2.resize(im, (w//sm, h//sm), interpolation=cv2.INTER_AREA)
    rm = cv2.resize(rough, (w//sm, h//sm), interpolation=cv2.INTER_NEAREST)
    bg = cv2.inpaint(small, rm*255, 15, cv2.INPAINT_TELEA)
    bg = cv2.GaussianBlur(bg, (0, 0), 6)
    bg = cv2.resize(bg, (w, h), interpolation=cv2.INTER_CUBIC)
    if rough.mean() > 0.45:  # framed scan: paper model from the dominant colour only
        c = cv2.cvtColor(np.uint8([[med]]), cv2.COLOR_LAB2BGR)[0, 0]
        bg = np.zeros_like(im); bg[:] = c
    blab = cv2.cvtColor(bg, cv2.COLOR_BGR2LAB).astype(np.float32)
    dd = lab - blab
    d = np.sqrt(dd[..., 0]**2 * 0.55 + dd[..., 1]**2 * 1.6 + dd[..., 2]**2 * 1.6)
    d = cv2.GaussianBlur(d, (0, 0), 0.8)
    a = np.clip((d - t0) / (t1 - t0), 0, 1)
    # 3) keep big components, drop captions / specks
    m = (a > 0.35).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lb, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros(n, bool); area = h * w
    for i in range(1, n):
        x, y, ww, hh, ar = st[i]
        if ar < minfrac * area: continue
        if y > h * (1 - bottom) or y + hh < h * top: continue
        if hh < h * 0.04 and ww > hh * 4: continue  # text line
        if x <= 2 or y <= 2 or x + ww >= w - 2 or y + hh >= h - 2:
            if ww > w * 0.92 or hh > h * 0.92 or ar < 0.02 * area: continue  # frame / mat / edge junk
        comp = lb == i
        if ar < 0.03 * area and d0[comp].mean() < 12: continue  # pale paper fragment
        keep[i] = True
    km = keep[lb].astype(np.uint8)
    # fill small enclosed holes (pale petal centres)
    inv = 1 - km; n2, lb2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n2):
        if st2[i, 4] < 0.0015 * area and st2[i, 0] > 0 and st2[i, 1] > 0: km[lb2 == i] = 1
    zone = cv2.dilate(km, np.ones((9, 9), np.uint8)).astype(np.float32)
    zone = cv2.GaussianBlur(zone, (0, 0), 2)
    alpha = np.maximum(a, km.astype(np.float32) * (cv2.erode(km, np.ones((5,5),np.uint8)) > 0)) * zone
    alpha = np.clip(alpha, 0, 1)
    # 4) colour decontamination of the paper tint
    af = np.maximum(alpha, 0.05)[..., None]
    fg = (im.astype(np.float32) - (1 - af) * bg.astype(np.float32)) / af
    fg = np.clip(fg, 0, 255)
    fg = np.where(alpha[..., None] > 0.97, im.astype(np.float32), fg)
    out = np.dstack([fg.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    ys, xs = np.where(alpha > 0.02)
    if len(xs): out = out[max(0, ys.min()-6):ys.max()+6, max(0, xs.min()-6):xs.max()+6]
    cv2.imwrite(dst, out)
if __name__ == '__main__':
    for p in sys.argv[1:]:
        i = p.split('/')[-1].split('.')[0]; cut(p, f'cut/{i}.png'); print(i, flush=True)

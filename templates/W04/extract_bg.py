from extract_common import *
ref = frame(0.2)
fr = [ref] + [warp_to(frame(t), ecc(ref, frame(t))) for t in np.arange(0.0, 0.46, 0.0334) if abs(t-0.2) > 0.01]
bg = np.median(np.stack(fr), axis=0)
cv2.imwrite(os.path.join(OUT, 'bg.png'), np.clip(bg, 0, 255).astype(np.uint8))
print('bg ok', bg.mean())

"""Extend the 20 s reference song to ~30 s by repeating a 16-beat phrase at the most similar loop point.
python extend_song.py in.wav out.wav"""
import sys, numpy as np, librosa, soundfile as sf
src, dst = sys.argv[1:3]
y, sr = librosa.load(src, sr=None, mono=False)
mono = librosa.to_mono(y)
hop = 512
_, beats = librosa.beat.beat_track(y=mono, sr=sr, hop_length=hop)
bt = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
chroma = librosa.feature.chroma_cqt(y=mono, sr=sr, hop_length=hop)
mfcc = librosa.feature.mfcc(y=mono, sr=sr, hop_length=hop, n_mfcc=20)
feat = np.vstack([librosa.util.normalize(chroma, axis=0), librosa.util.normalize(mfcc, axis=0) * 0.6])
fb = librosa.util.sync(feat, beats)  # beat-synchronous
best = None
N = 16
for i in range(2, len(beats) - N - 4):
    j = i + N
    if bt[j] > 17.5: break  # stay before the fade-out tail
    w = 3  # compare the beats around the splice
    a = fb[:, i - w:i + w]; b = fb[:, j - w:j + w]
    if a.shape != b.shape: continue
    sim = (a * b).sum() / (np.linalg.norm(a) * np.linalg.norm(b))
    if best is None or sim > best[0]: best = (sim, i, j)
sim, i, j = best
ti, tj = bt[i], bt[j]
print(f'splice: jump from {tj:.3f}s back to {ti:.3f}s  (similarity {sim:.3f})')
if y.ndim == 1: y = y[None]
si, sj = int(ti * sr), int(tj * sr); xf = int(0.12 * sr)
head = y[:, :sj + xf].copy(); tail = y[:, si:].copy()
fade = np.linspace(0, 1, xf)
mix = head[:, -xf:] * np.cos(fade * np.pi / 2) + tail[:, :xf] * np.sin(fade * np.pi / 2)
out = np.concatenate([head[:, :-xf], mix, tail[:, xf:]], axis=1)
sf.write(dst, out.T, sr)
print('length', out.shape[1] / sr)

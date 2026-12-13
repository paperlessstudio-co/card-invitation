"""Extend a short song clip by jumping back one musical phrase.
Usage: python3 tools/loop_audio.py in.wav out.wav --jump-from 19.21 --lag 11.8403 [--xfade 0.25] [--fade-out 2.5] [--fade-in 0.3] [--length 35.69]
Output = in[0:jump_from] + crossfade + in[jump_from-lag:end]."""
import argparse, wave, numpy as np
ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('dst')
ap.add_argument('--jump-from', type=float, required=True); ap.add_argument('--lag', type=float, required=True)
ap.add_argument('--xfade', type=float, default=0.25); ap.add_argument('--fade-out', type=float, default=2.5)
ap.add_argument('--fade-in', type=float, default=0.3)
ap.add_argument('--length', type=float, default=None, help='trim the result to this many seconds (before the fade-out)')
a = ap.parse_args()
w = wave.open(a.src); sr = w.getframerate(); ch = w.getnchannels()
x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, ch).astype(np.float32)
j = int(a.jump_from * sr); L = int(round(a.lag * sr)); xf = int(a.xfade * sr)
head = x[:j - xf // 2]
t = np.linspace(0, np.pi / 2, xf)[:, None]
mix = x[j - xf // 2:j - xf // 2 + xf] * np.cos(t) + x[j - L - xf // 2:j - L - xf // 2 + xf] * np.sin(t)
tail = x[j - L - xf // 2 + xf:]
y = np.concatenate([head, mix, tail])
if a.length: y = y[:int(a.length * sr)]
fi = int(a.fade_in * sr); y[:fi] *= np.linspace(0, 1, fi)[:, None]
fo = int(a.fade_out * sr); y[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
o = wave.open(a.dst, 'wb'); o.setnchannels(ch); o.setsampwidth(2); o.setframerate(sr)
o.writeframes(np.clip(y, -32768, 32767).astype(np.int16).tobytes()); o.close()
print(f'{a.dst}: {len(y) / sr:.3f}s')

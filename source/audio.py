"""Step 4 — extend the chosen TikTok sound to the 30 s video with a seamless, musically matched loop.
usage: python3 audio.py <source.wav> <out.m4a>
The source clip is 20 s; the phrase at ~8.37 s repeats at ~16.79 s (8.42 s loop, mel correlation 0.75),
so the track plays 0 -> 16.79, jumps back to 8.37, and repeats that phrase until 30 s."""
import subprocess, sys
import numpy as np
import librosa
import soundfile as sf

src, out = sys.argv[1], sys.argv[2]
y, sr = librosa.load(src, sr=44100, mono=False)
y = np.atleast_2d(y)
B = 16.788
A = B - 8.42  # loop length confirmed by onset + mel-spectrogram correlation (r=0.75)
TOTAL = 30.0
mono = y.mean(0)


def refine(a, b, win=0.25, search=0.012):
    """Fine-align jump target a to source point b by waveform correlation."""
    n, s = int(win * sr), int(search * sr)
    ref = mono[int(b * sr):int(b * sr) + n]
    best, bo = -1e9, 0
    for o in range(-s, s + 1, 4):
        seg = mono[int(a * sr) + o:int(a * sr) + o + n]
        c = float(np.dot(ref, seg) / (np.linalg.norm(ref) * np.linalg.norm(seg) + 1e-9))
        if c > best:
            best, bo = c, o
    return a + bo / sr, best


A2, corr = refine(A, B)
print("loop target %.4f (corr %.3f)" % (A2, corr))
xf = int(0.12 * sr)
fade_out = np.sin(np.linspace(0, np.pi / 2, xf)) [::-1]
fade_in = np.sin(np.linspace(0, np.pi / 2, xf))
iB, iA = int(B * sr), int(A2 * sr)
out_sig = y[:, :iB].copy()
while out_sig.shape[1] < TOTAL * sr + xf:
    seg = y[:, iA:iB + xf]
    tail = out_sig[:, -xf:] * fade_out + seg[:, :xf] * fade_in  # crossfade into the repeat
    out_sig = np.concatenate([out_sig[:, :-xf], tail, seg[:, xf:iB - iA]], axis=1)
# the original continuation after the loop point is used for the very last repeat implicitly (same phrase)
out_sig = out_sig[:, :int(TOTAL * sr)]
n = out_sig.shape[1]
env = np.ones(n)
fi = int(0.25 * sr)
env[:fi] = np.linspace(0, 1, fi)
fo0 = int(27.6 * sr)
env[fo0:] = np.cos(np.linspace(0, np.pi / 2, n - fo0)) ** 1.5
out_sig *= env
tmp = out + ".wav"
sf.write(tmp, out_sig.T, sr)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar", "44100", "-c:a", "aac", "-b:a", "192k", out], check=True)
print("wrote", out)

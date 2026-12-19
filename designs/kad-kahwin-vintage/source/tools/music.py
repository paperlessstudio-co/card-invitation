# Original procedural music beds (royalty-free, synthesized from scratch). usage: python3 music.py <1|2|3> out.wav
import sys, wave, numpy as np
SR = 44100; DUR = 32.0
N = int(SR * DUR); rng = np.random.default_rng(7)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a, r):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def tone(m, dur, kind):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    if kind == 'harp':
        y = sum(np.sin(2*np.pi*f*k*t + k) * a for k, a in [(1, 1), (2, .45), (3, .18), (4, .08)]) * env(n, .004, .9)
    elif kind == 'piano':
        y = sum(np.sin(2*np.pi*f*k*1.0007**k*t) * a for k, a in [(1, 1), (2, .5), (3, .25), (4, .12), (5, .06)]) * env(n, .006, 1.4)
    elif kind == 'bell':
        y = (np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.5) + .25*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.25)) * env(n, .002, 1.8)
    elif kind == 'pluck':  # Karplus-Strong
        p = int(SR / f); buf = rng.uniform(-1, 1, p); y = np.zeros(n)
        for i in range(n):
            y[i] = buf[i % p]; buf[i % p] = .5 * (buf[i % p] + buf[(i + 1) % p]) * .996
        y *= env(n, .002, 1.2)
    elif kind == 'pad':
        y = sum(np.sin(2*np.pi*f*(1 + d)*t) for d in (-.003, 0, .003)) / 3
        y += .3 * np.sin(2*np.pi*f*2*t)
        a = np.minimum(1, t / 1.2); rl = np.minimum(1, (dur - t) / 1.2)
        y *= a * np.clip(rl, 0, 1)
    return y
def place(buf, y, t0, g):
    i = int(t0 * SR); j = min(N, i + len(y))
    if i < N: buf[i:j] += y[:j - i] * g
def reverb(x, sec=2.6, mix=.35):
    n = int(sec * SR); ir = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR / (sec / 6.0))
    ir[:int(.02*SR)] *= np.linspace(0, 1, int(.02*SR))
    L = len(x) + n; F = 1 << (L - 1).bit_length()
    w = np.fft.irfft(np.fft.rfft(x, F) * np.fft.rfft(ir, F), F)[:len(x)]
    w /= np.max(np.abs(w)) + 1e-9; w *= np.max(np.abs(x))
    return (1 - mix) * x + mix * w
def chord(root, q): return [root + i for i in ({'M': [0, 4, 7], 'm': [0, 3, 7]}[q])]
d = sys.argv[1]; out = sys.argv[2]
L = np.zeros(N); R = np.zeros(N)
if d == '1':  # F major, 72 bpm, harp arpeggios over a warm pad
    bpm = 72; beat = 60 / bpm; prog = [(65, 'M'), (62, 'm'), (70, 'M'), (72, 'M')]
    bar = 4 * beat; t = 0; b = 0
    while t < DUR:
        r, q = prog[b % 4]; c = chord(r - 12, q)
        for m in c: y = tone(m, bar + 1.2, 'pad'); place(L, y, t, .10); place(R, y, t, .10)
        place(L, tone(r - 24, bar, 'harp'), t, .22); place(R, tone(r - 24, bar, 'harp'), t, .18)
        arp = [c[0], c[1], c[2], c[0] + 12, c[1] + 12, c[2] + 12, c[0] + 24, c[2] + 12]
        for k, m in enumerate(arp):
            y = tone(m, 2.2, 'harp'); pan = .5 + .35 * np.sin(k)
            place(L, y, t + k * beat / 2, .16 * (1 - pan) * 2); place(R, y, t + k * beat / 2, .16 * pan * 2)
        t += bar; b += 1
elif d == '2':  # E-flat major, 66 bpm, slow piano with bell melody
    bpm = 66; beat = 60 / bpm; prog = [(63, 'M'), (60, 'm'), (68, 'M'), (70, 'M')]
    mel = [[79, 77, 75, 70], [79, 80, 79, 75], [77, 75, 72, 75], [74, 77, 82, 79]]
    bar = 4 * beat; t = 0; b = 0
    while t < DUR:
        r, q = prog[b % 4]; c = chord(r - 12, q)
        for m in c: y = tone(m, bar + 1.5, 'pad'); place(L, y, t, .07); place(R, y, t, .07)
        place(L, tone(r - 24, 3, 'piano'), t, .25); place(R, tone(r - 24, 3, 'piano'), t, .25)
        for k in range(4):
            for j, m in enumerate(c[1:] if k % 2 else c[:2]):
                y = tone(m, 2.5, 'piano'); place(L, y, t + k * beat + j * .03, .10); place(R, y, t + k * beat + j * .03, .12)
        if b >= 1:
            for k, m in enumerate(mel[b % 4]):
                y = tone(m, 3, 'bell'); place(L, y, t + k * beat, .07); place(R, y, t + k * beat + .012, .09)
        t += bar; b += 1
else:  # G major, 84 bpm, bright guitar-like plucks with a light shimmer
    bpm = 84; beat = 60 / bpm; prog = [(67, 'M'), (64, 'm'), (60, 'M'), (62, 'M')]
    bar = 4 * beat; t = 0; b = 0
    patt = [0, 2, 1, 2, 0, 2, 1, 2]
    while t < DUR:
        r, q = prog[b % 4]; c = chord(r - 12, q)
        for m in c: y = tone(m + 12, bar + 1, 'pad'); place(L, y, t, .045); place(R, y, t, .045)
        place(L, tone(r - 24, 2, 'pluck'), t, .30); place(R, tone(r - 24, 2, 'pluck'), t, .30)
        place(L, tone(r - 24, 2, 'pluck'), t + 2 * beat, .22); place(R, tone(r - 24, 2, 'pluck'), t + 2 * beat, .22)
        for k, ix in enumerate(patt):
            y = tone(c[ix] + 12, 1.4, 'pluck'); pan = .3 if k % 2 else .7
            place(L, y, t + k * beat / 2, .2 * (1 - pan) * 2); place(R, y, t + k * beat / 2, .2 * pan * 2)
        if b % 2 == 1:
            for k, m in enumerate([c[2] + 24, c[1] + 24, c[0] + 24]):
                y = tone(m, 2, 'bell'); place(L, y, t + (5 + k) * beat / 2, .035); place(R, y, t + (5 + k) * beat / 2, .045)
        t += bar; b += 1
L = reverb(L); R = reverb(R, 2.8)
tt = np.arange(N) / SR
fade = np.minimum(1, tt / 1.5) * np.clip((DUR - tt) / 2.8, 0, 1)
st = np.stack([L * fade, R * fade], 1)
st = np.tanh(st / np.max(np.abs(st)) * 1.1) * 0.5  # gentle limiter, ~ -6 dBFS peak
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', out)

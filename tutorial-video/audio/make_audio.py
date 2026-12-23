"""Builds the soundtrack: synthesised UI sound effects at the cue times the
composition exports (output/sfx.json) + an original, gentle music bed.
Everything is generated here, so there is nothing to license.
Usage: python3 audio/make_audio.py [--from S --to S] [--no-music] [--out output/audio.wav]
"""
import json, sys, argparse, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument('--from', dest='t0', type=float, default=0); ap.add_argument('--to', dest='t1', type=float)
ap.add_argument('--no-music', action='store_true'); ap.add_argument('--out', default='output/audio.wav'); a = ap.parse_args()
dur = float(open('output/duration.txt').read()); t1 = a.t1 or dur; T0 = a.t0
N = int((t1 - T0) * SR) + SR
rng = np.random.default_rng(7)
def env(n, att, dec):  # attack (s), exponential decay time constant (s)
    t = np.arange(n) / SR; return np.minimum(1, t / max(att, 1e-4)) * np.exp(-t / dec)
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)
def tone(f, n, ph=0): return np.sin(2 * np.pi * f * np.arange(n) / SR + ph)

# Owner, 2026-12-23: far fewer and softer effects ("cute and aesthetic", not noisy). Only these exist:
# a music-box note per step (climbing), a tiny soft tap, a two-note "ding", and a little chime.
def box_note(f, n, dec=.7, amp=1):   # music box: pure tone with a faint, quickly fading sparkle
    t = np.arange(n) / SR
    return (tone(f, n) + .22 * tone(2 * f, n) * np.exp(-t * 5) + .07 * tone(4.02 * f, n) * np.exp(-t * 16)) * env(n, .004, dec) * amp
def seq(notes, gap, dec=.7, amp=.2):
    n = int((gap * len(notes) + dec * 4) * SR); x = np.zeros(n)
    for i, f in enumerate(notes): o = int(i * gap * SR); x[o:] += box_note(f, n - o, dec, amp)
    return x
C5, D5, E5, G5, A5, C6, D6, E6, G6 = 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98
def s_tap():
    n = int(.16 * SR); t = np.arange(n) / SR; f = 520 + 160 * np.exp(-t / .012)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .003, .028) * .11
SYN = dict(tap=s_tap, ding=lambda: seq([E5, A5], .13, .55, .15), ding2=lambda: seq([A5, C6, E6], .11, .6, .15), chime=lambda: seq([C5, E5, G5, C6], .12, .9, .17))
for i, pair in enumerate([(C5, G5), (D5, A5), (E5, G5), (G5, C6), (A5, D6), (C6, E6), (D6, G6)]):
    SYN[f'step{i + 1}'] = lambda p=pair: seq(p, .15, .6, .13)

fx = np.zeros(N)
for cue in json.load(open('output/sfx.json')):
    st = cue['t'] - T0
    if st < -2 or st > t1 - T0: continue
    x = SYN[cue['type']]() * cue.get('gain', 1); o = int(st * SR)
    if o < 0: x = x[-o:]; o = 0
    e = min(N, o + len(x)); fx[o:e] += x[:e - o]

# a soft room around the notes
rn = int(1.1 * SR); ir = lp(rng.standard_normal(rn), 3800) * np.exp(-np.arange(rn) / SR / .28); ir /= np.sqrt((ir ** 2).sum())
fx *= .7
m = 1 << int(np.ceil(np.log2(N + rn))); fx = lp(fx + .22 * np.fft.irfft(np.fft.rfft(fx, m) * np.fft.rfft(ir, m), m)[:N], 6500)

# ---- music: soft electric-piano chords, plucked arpeggio, warm bass, light shaker (F major, 84 bpm)
music = np.zeros(N)
if not a.no_music:
    bpm = 84; beat = 60 / bpm; bar = 4 * beat
    def ep(f, n, vel=1):  # electric-piano-ish voice
        t = np.arange(n) / SR
        mod = np.sin(2 * np.pi * f * 14 * t) * 0.6 * np.exp(-t * 3)
        return (np.sin(2 * np.pi * f * t + mod) + .25 * np.sin(4 * np.pi * f * t)) * env(n, .006, 1.4) * vel
    midi = lambda m: 440 * 2 ** ((m - 69) / 12)
    prog = [[53, 57, 60, 64], [50, 57, 60, 65], [46, 53, 57, 62], [48, 55, 58, 64]]   # Fmaj7, Dm7(add), Bbmaj7, C7sus-ish
    bass = [41, 38, 34, 36]
    arp_pat = [0, 2, 1, 3, 2, 1, 3, 2]
    total = dur + 2; nb = int(total / bar) + 1
    for b in range(nb):
        ch = prog[b % 4]; t0 = b * bar - T0
        for m in ch:
            o = int((t0 + .01 * (m % 3)) * SR)
            if -bar * SR < o < N:
                x = ep(midi(m), int(bar * 1.3 * SR), .10); s = max(0, -o); e = min(N, o + len(x)); music[max(o, 0):e] += x[s:e - o]
        for i, k in enumerate(arp_pat):    # gentle 8th-note arpeggio, an octave up
            if b < 2: break
            o = int((t0 + i * beat / 2) * SR); x = ep(midi(ch[k] + 12), int(.9 * SR), .045 if i % 2 else .06)
            if 0 <= o < N: e = min(N, o + len(x)); music[o:e] += x[:e - o]
        o = int(t0 * SR); n = int(bar * SR); x = tone(midi(bass[b % 4]), n) * env(n, .02, 1.6) * .16
        if 0 <= o < N: e = min(N, o + n); music[o:e] += x[:e - o]
        if b >= 2:
            for i in range(8):
                o = int((t0 + i * beat / 2) * SR); n = int(.08 * SR)
                x = hp(rng.standard_normal(n), 6000) * env(n, .004, .02) * (.035 if i % 2 else .02)
                if 0 <= o < N: e = min(N, o + n); music[o:e] += x[:e - o]
    # music-box melody (original 8-bar tune over the chords), from bar 3
    def mbox(f, n, vel):
        t = np.arange(n) / SR
        return (tone(f, n) + .3 * tone(f * 3.01, n) * np.exp(-t * 6) + .1 * tone(f * 5.43, n) * np.exp(-t * 12)) * env(n, .001, .55) * vel
    MEL = [[(0, 72), (1.5, 69), (2, 72), (3, 76)], [(0, 77), (1, 76), (2, 74), (3, 72)],
           [(0, 74), (1.5, 72), (2, 70), (3, 69)], [(0, 67), (2, 72), (3, 70)],
           [(0, 72), (1, 77), (2, 76), (3, 72)], [(0, 74), (1.5, 72), (2, 69), (3, 72)],
           [(0, 70), (1, 74), (2, 77), (3, 74)], [(0, 76), (1, 74), (2, 72)]]
    for b in range(2, nb):
        if (b - 2) % 16 >= 8 and (b - 2) % 16 < 10: continue      # breathe now and then
        for bt, m in MEL[(b - 2) % 8]:
            o = int((b * bar + bt * beat - T0) * SR); x = mbox(midi(m + 12), int(1.6 * SR), .055)
            if 0 <= o < N: e = min(N, o + len(x)); music[o:e] += x[:e - o]
    # simple stereo-ish room: a few feedback delays
    wet = np.zeros(N)
    for d, g in [(.031, .35), (.047, .3), (.071, .25), (.113, .2)]:
        k = int(d * SR); y = music.copy()
        for _ in range(6): y = np.concatenate([np.zeros(k), y[:-k]]) * g + music * 0; wet += y
    music = lp(music + wet * .6, 7000)
    tt = (np.arange(N) / SR) + T0
    music *= np.clip(tt / 1.5, 0, 1) * np.clip((dur - tt) / 2.5, 0, 1)
    music *= 10 ** (-3 / 20)
    fx *= .8

mix = fx + music
L = mix; R = mix.copy()
if not a.no_music:  # slight width
    k = int(.012 * SR); R = fx + np.concatenate([np.zeros(k), music[:-k]])
st = np.stack([L, R], 1)
st *= min(1, .89 / max(1e-9, np.abs(st).max()))   # levels are set by hand: never pushed louder
wavfile.write(a.out, SR, (st[: int((t1 - T0) * SR)] * 32767).astype(np.int16))
print('wrote', a.out, f'{t1 - T0:.2f}s', 'cues:', len(json.load(open('output/sfx.json'))))

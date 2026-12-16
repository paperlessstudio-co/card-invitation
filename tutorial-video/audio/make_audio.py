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

def s_tap():
    n = int(.09 * SR); x = bp(rng.standard_normal(n), 1800, 5200) * env(n, .0008, .012) * .9
    return x + tone(1150, n) * env(n, .0005, .018) * .35
def s_key():
    n = int(.05 * SR); return bp(rng.standard_normal(n), 2500, 7000) * env(n, .0005, .007) * .45
def s_swipe():
    n = int(.32 * SR); t = np.arange(n) / SR; x = rng.standard_normal(n)
    sweep = bp(x, 600, 3200) * np.sin(np.pi * np.minimum(1, t / .32)) ** 2
    return sweep * .22
def s_whoosh():
    n = int(.6 * SR); t = np.arange(n) / SR; x = lp(rng.standard_normal(n), 2200)
    return hp(x, 250) * np.sin(np.pi * t / .6) ** 3 * .25
def s_rise():
    n = int(1.3 * SR); t = np.arange(n) / SR; x = lp(rng.standard_normal(n), 1600)
    return hp(x, 200) * (t / 1.3) ** 2 * np.exp(-np.maximum(0, t - 1.1) * 20) * .3
def bell(f, n, dec=.9, amp=1):
    return sum(tone(f * m, n) * env(n, .002, dec / (1 + i * .8)) * g for i, (m, g) in enumerate([(1, 1), (2.0, .35), (3.01, .18), (4.2, .08)])) * amp
def s_chime():
    n = int(2.2 * SR); x = np.zeros(n)
    for i, f in enumerate([783.99, 987.77, 1174.66, 1567.98]):   # G5 B5 D6 G6
        o = int(i * .085 * SR); x[o:] += bell(f, n - o, 1.1, .32)
    return x
def s_select():
    n = int(.35 * SR); return bell(1318.5, n, .18, .28) + bell(1760, n, .14, .12)
def s_pop():
    n = int(.12 * SR); t = np.arange(n) / SR; f = 500 + 900 * t / .12
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .002, .03) * .35
def s_upload():
    n = int(.5 * SR); x = np.zeros(n); x += bell(1046.5, n, .2, .2); o = int(.09 * SR); x[o:] += bell(1396.9, n - o, .25, .2); return x
def s_load():
    n = int(.25 * SR); return bell(880, n, .12, .12)
def s_bubble():   # soft "bloop" when a 3D decoration pops in
    n = int(.22 * SR); t = np.arange(n) / SR; f = 380 + 520 * (1 - np.exp(-t / .03))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .003, .05) * .32
def s_sparkle():  # twinkle for stickers
    n = int(.7 * SR); x = np.zeros(n)
    for i, f in enumerate([2093, 2637, 3136, 3951]):
        o = int(i * .045 * SR); x[o:] += tone(f, n - o) * env(n - o, .001, .12) * .07
    return x + hp(rng.standard_normal(n), 7000) * env(n, .002, .06) * .04
def s_msgIn():
    n = int(.4 * SR); x = bell(987.77, n, .16, .22); o = int(.07 * SR); x[o:] += bell(1318.5, n - o, .2, .2); return x
def s_msgOut():
    n = int(.25 * SR); t = np.arange(n) / SR; f = 700 + 700 * t / .25
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .002, .05) * .25 + bp(rng.standard_normal(n), 2000, 6000) * env(n, .001, .01) * .2
def s_coin():
    n = int(.6 * SR); x = bell(1975.5, n, .1, .16); o = int(.08 * SR); x[o:] += bell(2637, n - o, .3, .18); return x
SYN = dict(bubble=s_bubble, sparkle=s_sparkle, msgIn=s_msgIn, msgOut=s_msgOut, coin=s_coin, tap=s_tap, key=s_key, swipe=s_swipe, whoosh=s_whoosh, rise=s_rise, chime=s_chime, select=s_select, pop=s_pop, upload=s_upload, load=s_load)

fx = np.zeros(N)
for cue in json.load(open('output/sfx.json')):
    st = cue['t'] - T0
    if st < -2 or st > t1 - T0: continue
    x = SYN[cue['type']]() * cue.get('gain', 1); o = int(st * SR)
    if o < 0: x = x[-o:]; o = 0
    e = min(N, o + len(x)); fx[o:e] += x[:e - o]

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

mix = fx + music
L = mix; R = mix.copy()
if not a.no_music:  # slight width
    k = int(.012 * SR); R = fx + np.concatenate([np.zeros(k), music[:-k]])
st = np.stack([L, R], 1)
st /= max(1e-9, np.abs(st).max()) / 0.89
wavfile.write(a.out, SR, (st[: int((t1 - T0) * SR)] * 32767).astype(np.int16))
print('wrote', a.out, f'{t1 - T0:.2f}s', 'cues:', len(json.load(open('output/sfx.json'))))

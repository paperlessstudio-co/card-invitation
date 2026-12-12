"""Original music-box waltz for the Tasik Swan sample (synthesised, no samples used).
Usage: python3 music.py out.wav [seconds]"""
import sys, wave
import numpy as np

SR = 44100
dur = float(sys.argv[2]) if len(sys.argv) > 2 else 28.0
N = int(SR * dur)
out = np.zeros(N + SR * 4)

def note_hz(n):  # n = semitones from A4
    return 440.0 * 2 ** (n / 12)

NAMES = {'C': -9, 'D': -7, 'E': -5, 'F': -4, 'G': -2, 'A': 0, 'B': 2}
def hz(name):
    base, octv = name[:-1], int(name[-1])
    s = NAMES[base[0]] + (1 if '#' in base else 0) - (1 if base.endswith('b') and len(base) > 1 else 0)
    return note_hz(s + (octv - 4) * 12)

def music_box(f, length, vel):
    t = np.arange(int(SR * length)) / SR
    # tine: fundamental + slightly inharmonic partials, fast attack, long decay
    sig = (np.sin(2 * np.pi * f * t) * 1.0
           + np.sin(2 * np.pi * f * 2.0 * t) * 0.35 * np.exp(-t * 3)
           + np.sin(2 * np.pi * f * 5.4 * t) * 0.12 * np.exp(-t * 9)
           + np.sin(2 * np.pi * f * 3.01 * t) * 0.08 * np.exp(-t * 5))
    env = np.exp(-t * 2.2) * (1 - np.exp(-t * 600))
    return sig * env * vel

def pad(f, length, vel):
    t = np.arange(int(SR * length)) / SR
    sig = sum(np.sin(2 * np.pi * f * k * t + k) / k ** 1.6 for k in (1, 2, 3))
    env = np.minimum(1, t / 0.6) * np.minimum(1, (length - t) / 0.8).clip(0)
    return sig * env * vel

def add(sig, at):
    i = int(at * SR)
    out[i:i + len(sig)] += sig[:max(0, len(out) - i)]

bpm = 92
beat = 60 / bpm          # 3/4 waltz
bar = beat * 3
# chords per bar (D major, gentle I-vi-IV-V movement)
prog = [('D3', 'F#3', 'A3'), ('B2', 'D3', 'F#3'), ('G2', 'B2', 'D3'), ('A2', 'C#3', 'E3'),
        ('D3', 'F#3', 'A3'), ('G2', 'B2', 'D3'), ('E3', 'G3', 'B3'), ('A2', 'C#3', 'E3')]
# melody: (note, start beat in bar, length in beats); one list per bar, 8-bar phrase
mel = [
    [('F#5', 0, 2), ('A5', 2, 1)],
    [('B5', 0, 1.5), ('A5', 1.5, .5), ('F#5', 2, 1)],
    [('G5', 0, 2), ('B5', 2, 1)],
    [('A5', 0, 3)],
    [('F#5', 0, 1), ('E5', 1, 1), ('D5', 2, 1)],
    [('B4', 0, 2), ('D5', 2, 1)],
    [('E5', 0, 1.5), ('F#5', 1.5, .5), ('G5', 2, 1)],
    [('E5', 0, 2), ('C#5', 2, 1)],
]
bars = int(dur / bar) + 1
for b in range(bars):
    t0 = 0.6 + b * bar
    if t0 > dur - 1: break
    chord = prog[b % 8]
    add(pad(hz(chord[0]) / 2, bar * 1.05, .05), t0)
    for i, n in enumerate(chord):          # waltz accompaniment: bass on 1, chord on 2 and 3
        if i == 0: add(music_box(hz(n), 2.5, .22), t0)
        else:
            add(music_box(hz(n) * 2, 1.6, .08), t0 + beat)
            add(music_box(hz(n) * 2, 1.6, .07), t0 + 2 * beat)
    phrase = mel[b % 8]
    octave_up = (b // 8) % 2 == 1          # second time round an octave higher, lighter
    for n, s, l in phrase:
        f = hz(n) * (2 if octave_up and hz(n) < 900 else 1)
        add(music_box(f, 3.0, .30 if not octave_up else .22), t0 + s * beat)
    # tiny twinkle sparkle every other bar
    if b % 2 == 1:
        add(music_box(hz('A6'), 1.2, .05), t0 + 2.5 * beat)

# simple reverb: a few feedback delays
rev = out.copy()
for d, g in ((0.031, .45), (0.047, .38), (0.071, .3), (0.113, .22)):
    k = int(d * SR)
    tmp = out.copy()
    for rep in range(1, 7):
        sh = k * rep
        tmp[sh:] += out[:-sh] * (g ** rep)
    rev += tmp * .25
sig = rev[:N]
# fades
fi, fo = int(.4 * SR), int(2.5 * SR)
sig[:fi] *= np.linspace(0, 1, fi)
sig[-fo:] *= np.linspace(1, 0, fo) ** 1.5
sig = sig / np.max(np.abs(sig)) * 0.6
stereo = np.stack([sig, np.roll(sig, int(.012 * SR)) * .97], axis=1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((stereo * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[1], dur, 's')

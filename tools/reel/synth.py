import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
rng = np.random.default_rng(7)

def t(n): return np.arange(n) / SR
def midi(m): return 440.0 * 2 ** ((m - 69) / 12)
def env(n, a=0.005, d=0.2, s=0.0, r=0.05, hold=None):
    e = np.zeros(n); A = max(1, int(a*SR)); D = max(1, int(d*SR)); R = max(1, int(r*SR))
    hold = n - R if hold is None else int(hold*SR)
    e[:A] = np.linspace(0, 1, A)[:n]
    if A < n: 
        seg = np.arange(n - A)
        e[A:] = s + (1 - s) * np.exp(-seg / D)
    if hold < n: e[hold:] *= np.linspace(1, 0, n - hold) ** 2
    return e
def lp(x, f, o=2):  return sosfilt(butter(o, min(f, SR/2-100), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2):  return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi):  return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def saw(f, n, ph=0):
    p = (f * t(n) + ph) % 1.0; return 2 * p - 1
def tri(f, n): return 2 * np.abs(saw(f, n)) - 1

def kick(n=int(0.45*SR), punch=1.0, tone=48):
    tt = t(n); f = tone + 110 * np.exp(-tt * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-tt * 7) * punch + 0.15 * lp(rng.standard_normal(n), 3000) * np.exp(-tt * 120)
def snare(n=int(0.3*SR)):
    tt = t(n); return 0.55 * bp(rng.standard_normal(n), 900, 7000) * np.exp(-tt * 18) + 0.3 * np.sin(2*np.pi*190*tt) * np.exp(-tt * 25)
def clap(n=int(0.35*SR)):
    tt = t(n); nz = bp(rng.standard_normal(n), 1000, 5000)
    e = sum(np.exp(-np.clip(tt - d, 0, None) * 90) * (tt >= d) for d in (0, 0.011, 0.022)) * 0.5 + np.exp(-tt * 14) * (tt >= 0.03)
    return nz * e * 0.6
def hat(n=int(0.08*SR), open_=False):
    n = int((0.35 if open_ else 0.06) * SR); tt = t(n)
    return hp(rng.standard_normal(n), 7000) * np.exp(-tt * (9 if open_ else 70)) * 0.35
def rim(n=int(0.08*SR)):
    tt = t(n); return (np.sin(2*np.pi*1700*tt) + 0.5*np.sin(2*np.pi*820*tt)) * np.exp(-tt * 60) * 0.3

def epiano(m, dur, vel=0.5):
    n = int(dur * SR); f = midi(m); tt = t(n)
    mod = np.sin(2*np.pi*f*tt) * 1.6 * np.exp(-tt * 4)
    x = np.sin(2*np.pi*f*tt + mod) + 0.25*np.sin(2*np.pi*2*f*tt)*np.exp(-tt*3)
    return x * env(n, 0.004, 0.9, 0.25, 0.2) * vel
def piano(m, dur, vel=0.5):
    n = int(dur * SR); f = midi(m); tt = t(n); x = np.zeros(n)
    for k, a in enumerate([1, .5, .28, .16, .09, .05], 1):
        x += a * np.sin(2*np.pi*f*k*(1+0.0004*k*k)*tt) * np.exp(-tt * (1.2 + 0.9*k))
    return x * env(n, 0.002, 2.0, 0.0, 0.15) * vel
def pad(ms, dur, vel=0.25, cut=1400):
    n = int(dur * SR); x = np.zeros(n)
    for m in ms:
        for d in (-0.08, 0, 0.07): x += saw(midi(m) * 2 ** (d / 12), n, rng.random())
    x = lp(x / (3 * len(ms)), cut, 2)
    return x * env(n, dur * 0.35, 10, 1.0, dur * 0.3) * vel
def bass(m, dur, vel=0.6, cut=420, kind='saw'):
    n = int(dur * SR); f = midi(m)
    x = saw(f, n) if kind == 'saw' else np.sin(2*np.pi*f*t(n)) + 0.3*tri(f*2, n)
    x = lp(x, cut, 3) if kind == 'saw' else x
    return x * env(n, 0.006, 0.25, 0.6, 0.04) * vel
def pluck(m, dur, vel=0.4, cut=2200):
    n = int(dur * SR); x = saw(midi(m), n) + 0.5 * saw(midi(m) * 1.004, n)
    tt = t(n); x = lp(x, cut, 2) * np.exp(-tt * 9)
    return x * env(n, 0.002, 1, 1, 0.02) * vel

def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if i < len(buf): buf[i:j] += x[: j - i]
def reverb(x, secs=2.2, mix=0.25, damp=5000):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-t(n) * 6.9 / secs)
    ir = lp(ir, damp); ir /= np.sqrt(np.sum(ir ** 2))
    return x * (1 - mix) + fftconvolve(x, ir)[: len(x)] * mix
def duck(x, beats, amt=0.6, rel=0.18):
    g = np.ones(len(x))
    for b in beats:
        i = int(b * SR); n = int(rel * SR); j = min(len(x), i + n)
        g[i:j] = np.minimum(g[i:j], 1 - amt * np.exp(-t(j - i) * 5 / rel) )
    return x * g
def crackle(n, amt=0.02):
    x = np.zeros(n); idx = rng.integers(0, n, n // 900); x[idx] = rng.standard_normal(len(idx))
    return lp(hp(x, 800), 6000) * amt + lp(rng.standard_normal(n), 1200) * amt * 0.15
def master(L, R=None, target=-14):
    st = np.stack([L, L if R is None else R], 1)
    st = np.tanh(st * 1.2) / np.tanh(1.2)
    st /= np.max(np.abs(st)) + 1e-9; return st * 0.89
def save(path, st):
    from scipy.io import wavfile
    wavfile.write(path, SR, (st * 32767).astype(np.int16))

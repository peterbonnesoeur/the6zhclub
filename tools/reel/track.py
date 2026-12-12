import sys; sys.path.insert(0, '.')
from synth import *
BPM = 124; b = 60 / BPM; BARS = 13
L = int((BARS * 4 * b + 3.0) * SR)
drums = np.zeros(L); arp = np.zeros(L); pads = np.zeros(L); low = np.zeros(L)
seq = [41, 53, 48, 53, 44, 53, 48, 56]; kicks = []
KICK = {1,2,3,4,5,6,7,9,10,11}; HATS = {2,3,4,5,6,7,9,10,11}; CLAP = {3,4,5,6,7,9,10,11}; RIM = {5,6,7,9,10}; HAT16 = {6,7,9,10}
cutoff = [450,600,900,1200,1400,1600,2200,2800,1300,2600,3200,1800,900]
for bar in range(BARS):
    t0 = bar * 4 * b
    place(pads, pad([65, 68, 72] if bar % 4 < 2 else [63, 67, 70], 4 * b + .3, 0.13 if bar != 8 else 0.2, 900), t0)
    for s in range(16):
        m = seq[s % 8] + (0 if bar % 4 < 2 else -2)
        c0 = cutoff[bar]; c1 = cutoff[min(bar + 1, BARS - 1)]; c = c0 + (c1 - c0) * s / 16
        place(arp, pluck(m, b / 4 * 1.2, 0.33 if s % 4 else 0.45, c), t0 + s * b / 4)
    if bar in KICK and bar >= 2:
        for s, d in ((0, .4), (1.5, .3), (2, .4), (3.5, .3)): place(low, bass(seq[0] - 12 + (0 if bar % 4 < 2 else -2), d * b * 2, 0.4, 300), t0 + s * b)
    for q in range(4):
        if bar in KICK: place(drums, kick(tone=46), t0 + q * b); kicks.append(t0 + q * b)
        if bar in HATS:
            for s in ((0, .25, .5, .75) if bar in HAT16 else (.5,)): place(drums, hat() * (0.45 if s == .5 else 0.16), t0 + (q + s) * b)
        if bar in CLAP and q in (1, 3): place(drums, clap() * 0.55, t0 + q * b)
        if bar in RIM and q == 2: place(drums, rim(), t0 + (q + .75) * b)
    if bar == 7: place(drums, hat(open_=True) * 0.6, t0 + 3.5 * b)
place(drums, kick(tone=44) * 1.1, 12 * 4 * b)   # last hit on the end card
mix = drums + duck(reverb(arp, 1.4, .24) + reverb(pads, 3.2, .5) + low, kicks, .55)
st = master(mix); fade = int(2.5 * SR); st[-fade:] *= np.linspace(1, 0, fade)[:, None]
save('track.wav', st)
import subprocess
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','track.wav','-af','loudnorm=I=-14:TP=-1.0','-ar','48000','-c:a','aac','-b:a','256k','track.m4a'])
print('len', len(st)/SR, 'bar', 4*b)

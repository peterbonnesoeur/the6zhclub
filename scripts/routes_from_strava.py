#!/usr/bin/env python3
"""Rebuild the heat-map routes in js/map-data.js from Strava activity exports.

Input: one or more JSON files as returned by the Strava connector's search_activities
(with include_polyline=true), e.g. runs within 4 km of Bürkliplatz.
Keeps Tuesday runs that start between 04:00 and 06:30 local time, then cuts each run to
start at its first pass within RADIUS m of Bürkliplatz and end at its last pass within
RADIUS m of JUNG. Runs that never do both are dropped. GPS jumps > 180 m are split.
Nothing before Bürkliplatz or after JUNG is kept, so no home address can show.

Usage: python3 scripts/routes_from_strava.py [--radius 150] [--write] export1.json [export2.json ...]
"""
import argparse, datetime, json, math, pathlib

ap = argparse.ArgumentParser()
ap.add_argument('files', nargs='+'); ap.add_argument('--radius', type=float, default=150); ap.add_argument('--write', action='store_true')
A = ap.parse_args()
MAP = pathlib.Path(__file__).resolve().parent.parent / 'js' / 'map-data.js'
PRE = 'window.SixZH.mapData = '

def decode(s):
    pts, i, lat, lng = [], 0, 0, 0
    while i < len(s):
        for k in (0, 1):
            r = sh = 0
            while True:
                b = ord(s[i]) - 63; i += 1; r |= (b & 31) << sh; sh += 5
                if b < 32: break
            v = ~(r >> 1) if r & 1 else r >> 1
            if k == 0: lat += v
            else: lng += v
        pts.append((lat / 1e5, lng / 1e5))
    return pts

acts = {}
for f in A.files:
    for a in json.load(open(f))['activities']: acts[a['id']] = a
src = MAP.read_text(); i = src.index(PRE) + len(PRE); MD, end = json.JSONDecoder().raw_decode(src[i:])
W, S, E, N = MD['bounds']; KX, KY = MD['kx'], MD['ky']; ST, FI = MD['start'], MD['finish']

routes, skipped = [], 0
for a in sorted(acts.values(), key=lambda a: a['start_local']):
    t = datetime.datetime.fromisoformat(a['start_local'])
    if not (t.weekday() == 1 and 4 <= t.hour and (t.hour, t.minute) < (6, 30) and a.get('reduced_polyline')): continue
    p = [((lo - W) * KX, (N - la) * KY) for la, lo in decode(a['reduced_polyline'])]
    si = next((k for k, q in enumerate(p) if math.dist(q, ST) < A.radius), None)
    fi = None if si is None else next((k for k in range(len(p) - 1, si, -1) if math.dist(p[k], FI) < A.radius), None)
    if fi is None: skipped += 1; continue
    p = [tuple(ST)] + p[si:fi + 1] + [tuple(FI)]
    segs = [[]]
    for q in p:
        if segs[-1] and math.dist(segs[-1][-1], q) > 180: segs.append([])
        segs[-1].append(q)
    d = ' '.join('M' + ' L'.join('%.0f %.0f' % q for q in s) for s in segs if len(s) > 1)
    km = sum(math.dist(p[k - 1], p[k]) for k in range(1, len(p))) / 1000
    routes.append({'date': t.date().isoformat(), 'km': round(km, 1), 'd': d})

print(f'{len(routes)} routes kept, {skipped} early Tuesday runs skipped (never Bürkliplatz -> JUNG)')
if A.write:
    MD['routes'] = routes
    MAP.write_text(src[:src.index(PRE)] + PRE + json.dumps(MD, separators=(',', ':')) + src[i + end:])
    print('wrote', MAP)

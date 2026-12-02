# Procedural "modelling program" wireframes for the link objects, fitted to the images (pixel units, y down).
# Every edge belongs to a closed mesh, so all lines meet at vertices. Output matches what main.js reads:
# p: int16 segment endpoints, pt: int16 vertices (editor dots), v/i: occluder mesh, w/d: proportions.
import json, base64, math, sys
import numpy as np

class Mesh:
    def __init__(s): s.V = []; s.F = []  # faces are polygons (quads/tris); edges come from polygon outlines
    def add(s, p): s.V.append(np.array(p, float)); return len(s.V) - 1
    def face(s, *ids): s.F.append(list(ids))

def lathe(m, cx, cz, prof, n, rot=0.0):
    """prof: list of (y, r); r == 0 gives a single pole vertex. Returns ring ids."""
    rings = []
    for y, r in prof:
        if r <= 0: rings.append([m.add((cx, y, cz))] * n); continue
        rings.append([m.add((cx + r * math.sin(rot + 2 * math.pi * k / n), y, cz + r * math.cos(rot + 2 * math.pi * k / n))) for k in range(n)])
    for a, b in zip(rings, rings[1:]):
        for k in range(n):
            k2 = (k + 1) % n
            ids = [a[k], a[k2], b[k2], b[k]]
            ids = [x for i, x in enumerate(ids) if x not in ids[:i]]
            if len(ids) >= 3: m.face(*ids)
    return rings

def cap(m, ring):
    if len(set(ring)) > 2: m.face(*ring[::-1])

def box(m, x0, x1, y0, y1, z0, z1, cuts_y=()):
    ys = [y0, *cuts_y, y1]
    rings = []
    for y in ys:
        rings.append([m.add((x0, y, z0)), m.add((x1, y, z0)), m.add((x1, y, z1)), m.add((x0, y, z1))])
    for a, b in zip(rings, rings[1:]):
        for k in range(4): m.face(a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])
    cap(m, rings[0]); m.face(*rings[-1])
    return rings

def column():
    W, H = 253, 512
    m = Mesh(); cx, cz = 126.5, 0.0; N = 20
    box(m, 29, 224, 508, 467, -97.5, 97.5, cuts_y=(488,))          # plinth
    # base mouldings: torus, scotia, torus (measured from the image's outline), then the fluted shaft
    base = [(467, 86), (458, 86), (447, 77), (437, 66), (423, 74), (412, 64), (406, 61)]
    shaft = [(y, 60.5) for y in (406, 372, 338, 304, 270, 236, 202)]
    neck = [(188, 61), (183, 68), (171, 68), (165, 63)]
    bell = [(165, 63), (140, 73), (115, 87), (90, 99), (66, 106), (56, 106)]
    prof = [(467, 0)] + base + shaft[1:] + neck + bell[1:] + [(56, 0)]
    lathe(m, cx, cz, prof, N, rot=math.pi / N)
    # abacus: a slab with a bevelled top, wider than the bell
    box(m, 3, 250, 56, 36, -123, 123)
    box(m, 12, 241, 36, 24, -114, 114)
    # rosette on the front of the abacus
    ros = [(24, 0), (22, 16), (16, 24), (9, 22), (4, 12), (3, 0)]
    rr = lathe(m, cx, 0, [(y, r) for y, r in ros], 10)
    for ring in rr:  # push it towards the viewer
        for i in set(ring): m.V[i][2] += 96
    # corner volutes: flat spirals under each abacus corner, joined to the corner
    for sx in (-1, 1):
        for sz in (-1, 1):
            c = np.array([cx + sx * 104, 78, sz * 104.0]); prev = None
            for k in range(23):
                a = k * 0.5; r = 22 * (1 - k / 26)
                p = c + np.array([sx * r * math.cos(a) * 0.75, -r * math.sin(a), sz * r * math.cos(a) * 0.75])
                i = m.add(p)
                if prev is not None: m.F.append([prev, i])
                prev = i
    return m, W, H

def prism(m, T, S, B, rs, rb, rot=0.0, n=6, loops=1):
    T, S, B = map(np.array, (T, S, B))
    ax = (S - B); ax /= np.linalg.norm(ax)
    u = np.cross(ax, [0, 0, 1.0]); u /= np.linalg.norm(u); v = np.cross(ax, u)
    def ring(c, r): return [m.add(c + r * (math.cos(rot + 2 * math.pi * k / n) * u + math.sin(rot + 2 * math.pi * k / n) * v)) for k in range(n)]
    rings = [ring(B, rb)]
    for j in range(1, loops + 1):
        f = j / (loops + 1); rings.append(ring(B + (S - B) * f, rb + (rs - rb) * f))
    rings.append(ring(S, rs))
    for a, b in zip(rings, rings[1:]):
        for k in range(n): m.face(a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])
    t = m.add(T)
    top = rings[-1]
    for k in range(n): m.face(top[k], top[(k + 1) % n], t)
    m.face(*rings[0][::-1])

def rock(m, c, r, seed, flat):
    rng = np.random.default_rng(seed)
    p = (1 + 5 ** 0.5) / 2
    P = np.array([(-1, p, 0), (1, p, 0), (-1, -p, 0), (1, -p, 0), (0, -1, p), (0, 1, p), (0, -1, -p), (0, 1, -p), (p, 0, -1), (p, 0, 1), (-p, 0, -1), (-p, 0, 1)], float)
    Fi = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    P /= np.linalg.norm(P, axis=1)[:, None]
    P *= (0.8 + 0.35 * rng.random(12))[:, None]
    P[:, 1] = np.minimum(P[:, 1], flat)  # flat-ish base and top like broken stone
    ids = [m.add(c + q * r) for q in P]
    for f in Fi: m.face(*(ids[i] for i in f))

def crystal():
    W, H = 420, 512
    m = Mesh()
    # (tip, shoulder centre, base centre, shoulder radius, base radius, spin, depth)
    C = [((270, 3), (244, 132), (222, 430), 96, 58, 0.25, 0),
         ((42, 157), (80, 232), (168, 420), 54, 36, 0.4, -30),
         ((402, 180), (352, 252), (268, 420), 52, 34, 0.1, -20),
         ((5, 312), (42, 342), (112, 400), 30, 24, 0.3, 25),
         ((406, 330), (374, 360), (326, 410), 29, 22, 0.5, 25),
         ((148, 290), (158, 322), (182, 420), 24, 20, 0.2, 45),
         ((218, 352), (219, 372), (216, 420), 16, 14, 0.0, 70)]
    for T, S, B, rs, rb, rot, z in C:
        m_T = (T[0], T[1], z); m_S = (S[0], S[1], z); m_B = (B[0], B[1], z * 0.6)
        prism(m, m_T, m_S, m_B, rs, rb, rot, loops=1 if rs > 40 else 0)
    # rocks at the foot: low-poly stones (centre, radii, seed, flatten)
    R = [((95, 445, 30), (78, 60, 60), 1, 0.75), ((228, 462, 45), (108, 46, 55), 2, 0.8), ((335, 452, 35), (70, 52, 55), 3, 0.7),
         ((392, 440, 0), (26, 46, 40), 4, 0.8), ((32, 432, 10), (26, 40, 36), 5, 0.8)]
    for c, r, sd, fl in R: rock(m, np.array(c, float), np.array(r, float), sd, fl)
    return m, W, H

def export(m, W, H, dst):
    V = np.array(m.V); S = H - 12
    N = np.stack([(V[:, 0] - W / 2) / S, (H / 2 - V[:, 1]) / S, V[:, 2] / S], 1)
    Q = np.clip(np.round(N * 32767), -32767, 32767).astype(np.int16)
    edges = set()
    for f in m.F:
        for a, b in zip(f, f[1:] + f[:1]) if len(f) > 2 else [tuple(f)]:
            if a != b: edges.add((min(a, b), max(a, b)))
    seg = np.array([[*Q[a], *Q[b]] for a, b in sorted(edges)], np.int16).ravel()
    tris = [(f[0], f[k], f[k + 1]) for f in m.F if len(f) > 2 for k in range(1, len(f) - 1)]
    used = sorted({i for e in edges for i in e})
    pts = Q[used].ravel()
    b64 = lambda a: base64.b64encode(a.tobytes()).decode()
    out = dict(w=round((W - 12) / S, 4), d=round(float(N[:, 2].max() - N[:, 2].min()), 4), seg=len(edges),
               p=b64(seg), pt=b64(pts), v=b64(Q.ravel()), i=b64(np.array(tris, np.uint16).ravel()))
    json.dump(out, open(dst, 'w'))
    print(dst, 'verts', len(V), 'edges', len(edges), 'tris', len(tris))

if __name__ == '__main__':
    od = sys.argv[1]
    export(*crystal(), f'{od}/link-crystal-wire.json')
    export(*column(), f'{od}/link-column-wire.json')

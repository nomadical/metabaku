# blender -b -P pack.py -- <a name in cast.py> : <who>.npz -> <who>.person (mesh in three detail levels), <who>.png (face)
import os, sys, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hairs import *
OUT = os.environ['PEOPLE']; who = sys.argv[-1]; s = scene(1200, 900); t0 = time.time()
_, F, UV, FT, G = B.load_base(); D = np.load(f'{OUT}/{who}.npz'); V, W, J = D['V'], D['w'], D['J']; L = landmarks(V, F, G); ix = B.BONES.index; k = V[:, 1].max() / 1.77
from cast import CAST, SKIN as TONES
P_ = CAST[who]; sex, extra, style = P_['sex'], P_.get('extra', []), P_['hair']; man = sex == 'man'; opt = dict(skin=TONES[P_['skin']], lips=(0.60, 0.38, 0.33) if man else (0.66, 0.33, 0.32), hair=P_['color'], stubble=P_.get('stubble', 0), moustache=P_.get('moustache', 0), brow=1.0 if man else 0.7, iris=(0.24, 0.13, 0.07)); child = 'tall' in P_
hs = (L['top'] - L['eye'][1]) / 0.111; LS = {a: (b if b is None else b / hs) for a, b in L.items()}; line = lambda p: hairline(p / hs, LS, sex, style) if style != 'scarf' else hairline(p / hs, LS, sex); print('head', round(hs, 3))
SKIN, TOP, LOW, SHOE, HAIR, FACE, BAG, DARK, SCARF = range(9); SIZE = 1024; EYE = (0.0, 0.94, 0.06) # the eye's square in the texture: left, bottom, side
tri = lambda f: [t for q in f for t in ([[q[0], q[1], q[2]], [q[0], q[2], q[3]]] if len(q) == 4 else [list(q)])]
AW = W[:, [ix(f'{b}.{q}') for q in 'lr' for b in ('arm', 'fore', 'hand', 'fing', 'tips')]].sum(1); HW = W[:, [ix(f'{b}.{q}') for q in 'lr' for b in ('hand', 'fing', 'tips')]].sum(1); FW = W[:, [ix(f'{b}.{q}') for q in 'lr' for b in ('foot', 'toes')]].sum(1)
bi = [i for i, q in enumerate(G) if q == 'body']; neck = J[ix('neck')][1]; Y = lambda i: V[F[i]].mean(0)
# ---- the head keeps the base mesh's own texture places ----
hi = [i for i in bi if Y(i)[1] > neck - 0.13 * k and AW[F[i]].mean() < 0.4]; uvs = np.array([UV[t] for i in hi for t in FT[i]]); lo, hiuv = uvs.min(0), uvs.max(0); sc = np.array([1.0, 0.93]) / (hiuv - lo); print('head uv', lo.round(3), hiuv.round(3), 'faces', len(hi))
# ---- the face's texture: the skin's place behind every texel, painted ----
P3 = np.zeros((SIZE, SIZE, 3)); hit = np.zeros((SIZE, SIZE), bool)
for i in hi:
    p, q = V[F[i]], (np.array([UV[t] for t in FT[i]]) - lo) * sc * SIZE
    for T in ([0, 1, 2], [0, 2, 3]) if len(p) == 4 else ([0, 1, 2],):
        a, b, c = q[T]; x0, y0 = np.floor(q[T].min(0) - 1).astype(int); x1, y1 = np.ceil(q[T].max(0) + 1).astype(int); x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, SIZE - 1), min(y1, SIZE - 1); X, Yy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Yy - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Yy - c[1])) / d; m = (l0 > -0.02) & (l1 > -0.02) & (1 - l0 - l1 > -0.02); r, cc = np.nonzero(m); pts = l0[m][:, None] * p[T[0]] + l1[m][:, None] * p[T[1]] + (1 - l0 - l1)[m][:, None] * p[T[2]]; P3[y0 + r, x0 + cc] = pts; hit[y0 + r, x0 + cc] = True
img = np.tile(np.array(opt['skin']), (SIZE, SIZE, 1)); pts = P3[hit]; img[hit] = paint(pts / hs, LS, opt, line(pts))
for _ in range(6): # bleed over the seams
    for ax, sh in ((0, 1), (0, -1), (1, 1), (1, -1)): h2 = np.roll(hit, sh, ax) & ~hit; img[h2] = np.roll(img, sh, ax)[h2]; hit |= h2
n = int(EYE[2] * SIZE); gx, gy = np.meshgrid((np.arange(n) + 0.5) / n * 2.2 - 1.1, (np.arange(n) + 0.5) / n * 2.2 - 1.1); r = L['ball']; e = np.c_[gx.ravel() * r, gy.ravel() * r, np.full(n * n, 1.0)]; img[int(EYE[1] * SIZE):int(EYE[1] * SIZE) + n, :n] = eyecolor(e, np.zeros(3), r, opt['iris']).reshape(n, n, 3)
im = bpy.data.images.new('face', SIZE, SIZE); im.pixels.foreach_set(np.dstack([img, np.ones((SIZE, SIZE))]).astype('f').ravel()); im.filepath_raw = f'{OUT}/{who}.png'; im.file_format = 'PNG'; im.save(); print('painted', round(time.time() - t0, 1))
# ---- the parts: V, F, w, uv per corner or None, colour, slot, triangles wanted per level ----
parts = []
from mathutils import Vector as Vc
NB = normals(V, [F[i] for i in bi]); gv, gf, gn = [], [], 0
for name in map(str, D['names']): gv.append(D[name + '_P']); gf += [[int(i) + gn for i in q if i >= 0] for q in D[name + '_F']]; gn += len(gv[-1])
GT = BVHTree.FromPolygons(np.concatenate(gv).tolist(), gf); under = {}
def hidden(a): # skin with cloth right over it: it would only ever show by poking through
    if a not in under: h = GT.ray_cast(Vc(V[a] - NB[a] * 0.012), Vc(NB[a]), 0.075); under[a] = h[0] is not None
    return under[a]
def add(v, f, w, slot, col, want, uv=None): parts.append((v, f, w, slot, np.broadcast_to(np.array(col, float), (len(v), 3)).copy(), want, uv))
hv = [i for i in hi if not all(map(hidden, F[i]))]; ids = np.unique(np.concatenate([F[i] for i in hv])); m = {a: b for b, a in enumerate(ids)}; add(V[ids], [[m[a] for a in F[i]] for i in hv], W[ids], FACE, (1, 1, 1), (3600, 500, 90), [[(UV[t] - lo) * sc for t in FT[i]] for i in hv])
for g in ('helper-l-eye', 'helper-r-eye'):
    v, f, w = compact(V, [a for a, q in zip(F, G) if q == g], W); f = [a for a in f if v[a].mean(0)[2] > v[:, 2].mean()]; v, f, w = compact(v, f, w); c = np.array([(v[:, 0].max() + v[:, 0].min()) / 2, (v[:, 1].max() + v[:, 1].min()) / 2]); q = (v[:, :2] - c) / L['ball']; q = (q / 2.2 + 0.5) * EYE[2] + EYE[:2]; add(v, f, w, FACE, (1, 1, 1), (120, 24, 0), [[q[a] for a in b] for b in f])
hf = [F[i] for i in hi]; u, f, w = compact(V, hf, W); u, f, w = subdivide(u, f, w); u = relax(u, f, 1, 0.4, np.isin(np.arange(len(u)), list(rim(f)))); e = L['eye']; one = lambda b: np.eye(len(B.BONES))[ix(b)]; hc = lambda t: np.repeat(np.asarray(t)[:, None], 3, 1) / 1.4; both = lambda a, b, k: one(a) * (1 - k) + one(b) * k
CB = BVHTree.FromPolygons(np.concatenate([np.concatenate(gv), V[ids]]).tolist(), gf + [[m[a] + gn for a in F[i]] for i in hv])
def clear(p, d, gap): # out along d until `gap` clear of clothes and skin
    h = CB.ray_cast(Vc(p + d * 0.35), Vc(-d), 0.45); return p if h[0] is None else p + d * max(0, (np.array(h[0]) - p) @ d + gap)
if style != 'scarf': v, f, w, tone = cap(u / hs, f, w, LS, sex, style=style); v = v * hs
if style != 'scarf' and 'cap' in extra: v = np.c_[v, tone]; v, f, w = clip(v, f, w, lambda p: e[1] + 0.052 * hs - p[:, 1]); tone = v[:, 3]; v = v[:, :3] # none through the cap
if style != 'scarf': add(v, f, w, HAIR, hc(tone), (2000, 320, 70))
if style == 'pony': v, f, w, tone = tail(LS, one('head')); add(v * hs, f, w, HAIR, hc(tone), (700, 120, 24))
if style == 'bun': v, f, w, tone = ball(e / hs + [0, 0.035, -0.205], (0.040, 0.038, 0.030), one('head')); add(v * hs, f, w, HAIR, hc(tone), (400, 80, 20))
if style in ('bob', 'long'): v, f, w, tone = curtain(LS, one('head'), both('neck', 'chest', 0.75), lambda p, d, g: clear(p * hs, d, g * hs) / hs, 0.125 if style == 'bob' else 0.33); add(v * hs, f, w, HAIR, hc(tone), (1700, 260, 60))
if style == 'scarf': # round the face, under the chin, over the shoulders
    sf = [F[i] for i in hi]; v, f, w = compact(V, sf, W); v, f, w = subdivide(v, f, w); mo = L['mouth']
    def face(p): x, y, z = p[:, 0], p[:, 1] - (e[1] - 0.022 * hs), p[:, 2]; q = np.hypot(x / (0.066 * hs), y / (0.088 * hs)); return np.maximum((q - 1) * 0.07 * hs, e[2] - 0.045 * hs - z)
    v, f, w = clip(v, f, w, face); v, f, w = clip(v, f, w, lambda p: p[:, 1] - (neck - 0.045)); R = np.isin(np.arange(len(v)), list(rim(f))); n0 = normals(v, f); low_ = st(e[1] - 0.07, e[1] - 0.13, v[:, 1]); v = v + n0 * (0.010 + 0.010 * low_)[:, None]
    v = relax(v, f, 10, 0.5, R); hang = np.array([[np.sin(a), 0, np.cos(a)] for a in np.arctan2(v[:, 0], v[:, 2] - J[ix('neck')][2])]); v = v + hang * (low_ * 0.012 * (noise(np.c_[np.arctan2(v[:, 0], v[:, 2] - J[ix('neck')][2]) * 5, v[:, 1] * 14, v[:, 0] * 0], 1, 4)))[:, None]; v = relax(v, f, 3, 0.4, R)
    for i in np.where(v[:, 1] < neck + 0.05)[0]: v[i] = clear(v[i], hang[i], 0.010)
    add(v, f, w, SCARF, (1, 1, 1), (1900, 300, 70))
def tube(P, r, n=6): # a thin rod along points
    P = np.array(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); a = np.cross(T, [0.13, 0.97, 0.2]); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(T, a); v = np.concatenate([P + (a * np.cos(t) + b * np.sin(t)) * r for t in np.arange(n) / n * 2 * np.pi]); m_ = len(P); return v, [[i * m_ + j, i * m_ + j + 1, (i + 1) % n * m_ + j + 1, (i + 1) % n * m_ + j] for i in range(n) for j in range(m_ - 1)]
def pillow(c, size, round_=0.35, n=10): # a soft box
    V_, F_ = [], []
    for ax in range(3):
        for sg in (-1, 1):
            o = len(V_); g = np.linspace(-1, 1, n)
            for i in g:
                for j in g: p = np.zeros(3); p[ax] = sg; p[(ax + 1) % 3] = i; p[(ax + 2) % 3] = j; q = p / np.linalg.norm(p) * 1.25; V_.append(np.array(c) + (p * (1 - round_) + q * round_) * np.array(size) / 2)
            for i in range(n - 1):
                for j in range(n - 1): q = [o + i * n + j, o + (i + 1) * n + j, o + (i + 1) * n + j + 1, o + i * n + j + 1]; F_.append(q if sg > 0 else q[::-1])
    return np.array(V_), F_
def strap(P, wide, gap, w_of, slot, want): # a band laid over the clothes through points P (seen from out), wide m
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.linspace(0, d[-1], 28); P = np.c_[[np.interp(q, d, P[:, a]) for a in range(3)]].T
    for _ in range(5): P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25
    N_ = []
    for i in range(len(P)): h = GT.find_nearest(Vc(P[i])); n_ = np.array(h[1]); hp = np.array(h[0]); n_ = n_ if n_ @ (hp - [0, hp[1], J[ix('chest')][2]]) > 0 or hp[1] > neck - 0.06 and n_[1] > 0 else -n_; P[i] = hp + n_ * gap if np.linalg.norm(P[i] - hp) < 0.09 else P[i]; N_.append(n_)
    for _ in range(3): P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25
    for _ in range(2):
        for i in range(1, len(P) - 1):
            c0 = np.array([0, min(P[i][1], neck - 0.08), J[ix('chest')][2] + 0.02]); d_ = P[i] - c0; d_ /= np.linalg.norm(d_); h = GT.ray_cast(Vc(c0 + d_ * 0.5), Vc(-d_), 0.5)
            if h[0] and (np.array(h[0]) - c0) @ d_ + gap > (P[i] - c0) @ d_: P[i] = np.array(h[0]) + d_ * gap
        Q = P.copy(); P[1:-1] = P[1:-1] * 0.6 + (P[:-2] + P[2:]) * 0.2 if _ == 0 else P[1:-1]
    T_ = np.gradient(P, axis=0); S_ = np.cross(T_, np.array(N_)); S_ /= np.linalg.norm(S_, axis=1, keepdims=True); v = np.concatenate([P - S_ * wide / 2, P + S_ * wide / 2]); n_ = len(P); add(v, [[i, i + 1, n_ + i + 1, n_ + i] for i in range(n_ - 1)], np.array([w_of(p) for p in v]), slot, (1, 1, 1), want)
trunk = lambda p: (lambda k: one('hips') * (1 - k) + one('chest') * k)(float(st(J[ix('hips')][1] + 0.05, J[ix('chest')][1] + 0.05, p[1])))
sh = J[ix('arm.l')]; sd = np.sign(sh[0]); hipy = J[ix('hips')][1]; front = lambda x, y: np.array((lambda h: h[0] if h[0] else (x, y, 0.1))(GT.ray_cast(Vc((x, y, 0.8)), Vc((0, 0, -1))))); back = lambda x, y: np.array((lambda h: h[0] if h[0] else (x, y, -0.1))(GT.ray_cast(Vc((x, y, -0.8)), Vc((0, 0, 1)))))
if 'backpack' in extra:
    y = (neck + J[ix('chest')][1]) / 2 - 0.05; b = back(0, y); H = 0.40; c = b + [0, -0.03, -0.075]; v, f = pillow(c, (0.29, H, 0.15)); v2, f2 = pillow(c + [0, -0.07, -0.075], (0.23, 0.19, 0.06)); w = np.tile(one('chest') * 0.7 + one('spine') * 0.3, (len(v), 1)); add(v, f, w, BAG, (1, 1, 1), (620, 110, 30)); add(v2, f2, np.tile(w[0], (len(v2), 1)), BAG, (0.85, 0.85, 0.85), (300, 40, 0))
    for q in (-1, 1): x = q * abs(sh[0]) * 0.62; strap([back(x, neck - 0.13), [x, neck + 0.03, J[ix('neck')][2] - 0.02], front(x, neck - 0.08), front(x * 1.12, neck - 0.2), front(x * 1.35, J[ix('chest')][1] - 0.02), [q * (abs(sh[0]) + 0.0), J[ix('chest')][1] - 0.06, J[ix('chest')][2]], back(q * 0.13, J[ix('chest')][1] - 0.08)], 0.045, 0.010, trunk, BAG, (108, 26, 8))
if 'bag' in extra: # over the far shoulder, on the other hip
    y = hipy + 0.0; side = -sd; hx = GT.ray_cast(Vc((side * 0.6, y, J[ix('hips')][2])), Vc((-side, 0, 0))); x = abs(hx[0][0]) if hx[0] else 0.2; c = np.array([side * (x - 0.01), y - 0.02, J[ix('hips')][2] + 0.115]); v, f = pillow(c * [1, 1, 1], (0.10, 0.19, 0.25)); wb = one('hips'); add(v, f, np.tile(wb, (len(v), 1)), BAG, (1, 1, 1), (520, 90, 26)); v2, f2 = pillow(c + [side * 0.035, 0.045, 0], (0.05, 0.10, 0.252)); add(v2, f2, np.tile(wb, (len(v2), 1)), BAG, (0.8, 0.8, 0.8), (240, 30, 0)); xs = sd * abs(sh[0]) * 0.60; hz = J[ix('hips')][2]
    strap([c + [0, 0.09, 0.06], front(side * 0.11, J[ix('spine')][1] + 0.08), front(0, J[ix('chest')][1] + 0.06), front(xs * 0.8, neck - 0.10), [xs, neck + 0.03, J[ix('neck')][2] - 0.02], back(xs * 0.8, neck - 0.10), back(0, J[ix('chest')][1] + 0.04), back(side * 0.13, J[ix('spine')][1] + 0.04), c + [0, 0.09, -0.08]], 0.024, 0.011, trunk, BAG, (54, 30, 0))
if 'phone' in extra: # in the right hand, lying in the palm
    q = 'r' if J[ix('hand.r')][0] < 0 else 'l'; a, b = J[ix('hand.' + q)], J[ix('fing.' + q)]; s_ = np.sign(a[0]); c = b * 0.85 + a * 0.15 + [-s_ * 0.030, -0.025, 0.010]; u_ = (b - a) / np.linalg.norm(b - a); v, f = pillow([0, 0, 0], (0.010, 0.150, 0.072), 0.06, 4); t_ = np.cross([1, 0, 0], u_); t_ /= np.linalg.norm(t_); v = c + v[:, :1] * [1, 0, 0] - v[:, 1:2] * u_ + v[:, 2:] * t_; add(v, f, np.tile(one('hand.' + q), (len(v), 1)), DARK, (0.9, 0.9, 1.0), (108, 12, 0))
if 'glasses' in extra:
    for q in (-1, 1):
        a = np.linspace(0, 2 * np.pi, 25); P = np.c_[q * (e[0] + 0.001) + np.cos(a) * 0.0235, e[1] - 0.003 + np.sin(a) * 0.0185 * (1 - 0.1 * np.sin(a)), np.full(25, e[2] + 0.020 * hs) - 0.10 * np.abs(np.cos(a) * 0.0235 + 0.004) * 1.0]; v, f = tube(P, 0.0014, 5); add(v, f, np.tile(one('head'), (len(v), 1)), DARK, (1, 1, 1), (240, 48, 0))
        v, f = tube([[q * (e[0] + 0.025), e[1] + 0.002, e[2] + 0.016], [q * 0.071 * hs, e[1] + 0.003, e[2] - 0.004], [q * 0.079 * hs, e[1] + 0.002, e[2] - 0.05], [q * 0.081 * hs, e[1] - 0.004, e[2] - 0.095]], 0.0014, 5); add(v, f, np.tile(one('head'), (len(v), 1)), DARK, (1, 1, 1), (60, 20, 0))
    v, f = tube([[-0.0075, e[1] + 0.001, e[2] + 0.018], [0, e[1] + 0.004, e[2] + 0.021], [0.0075, e[1] + 0.001, e[2] + 0.018]], 0.0014, 5); add(v, f, np.tile(one('head'), (len(v), 1)), DARK, (1, 1, 1), (40, 0, 0))
if 'cap' in extra: # the wide flat cap old men wear
    n, m_ = 9, 32; vv, ff = [], []; cz, y0 = e[2] - 0.088 * hs, e[1] + 0.047 * hs
    prof = [(0.99, 0.0), (1.06, 0.010), (1.15, 0.024), (1.17, 0.036), (1.10, 0.050), (0.90, 0.062), (0.6, 0.069), (0.25, 0.072), (0.01, 0.073)]
    for r, h in prof:
        for j in range(m_): a = 2 * np.pi * j / m_; vv.append([np.sin(a) * 0.082 * hs * r, y0 + h * hs - 0.012 * hs * (1 - np.cos(a)) * 0.5 - (0.022 * hs * max(0, np.cos(a)) * min(1, r) if h > 0.005 else 0), cz + np.cos(a) * 0.104 * hs * (r + (0.13 * max(0, np.cos(a)) if 0.02 < h < 0.055 else 0))])
    for i in range(n - 1):
        for j in range(m_): ff.append([i * m_ + j, i * m_ + (j + 1) % m_, (i + 1) * m_ + (j + 1) % m_, (i + 1) * m_ + j])
    vv = np.array(vv); add(vv, ff, np.tile(one('head'), (len(vv), 1)), LOW, (1.15, 1.1, 1.05), (520, 120, 40)); pv = []; pf = []
    for i, r in enumerate((0.98, 1.16, 1.34)):
        for j in range(13): a = np.radians(-62 + 124 * j / 12); pv.append([np.sin(a) * 0.082 * hs * (0.98 + (r - 0.98) * np.cos(a) ** 0.7), y0 + 0.004 - 0.016 * i * hs, cz + np.cos(a) * 0.104 * hs * r])
    for i in range(2):
        for j in range(12): pf.append([i * 13 + j, (i + 1) * 13 + j, (i + 1) * 13 + j + 1, i * 13 + j + 1])
    add(np.array(pv), pf, np.tile(one('head'), (39, 1)), LOW, (0.95, 0.9, 0.85), (48, 20, 0))
def arm_share(i): # 0 at the elbow, 1 at the wrist
    p = Y(i); q = 'l' if (p[0] > 0) == (J[ix('hand.l')][0] > 0) else 'r'; a, b = J[ix('fore.' + q)], J[ix('hand.' + q)]; return (p - a) @ (b - a) / ((b - a) @ (b - a))
short = P_['top'] in ('tee', 'blouse')
if short: bw = D['blouse_w'][:, [ix(f'{b}.{q}') for q in 'lr' for b in ('arm', 'fore')]].sum(1); sleeve = D['blouse_P'][bw > 0.7, 1].min() + 0.001
hands = [F[i] for i in bi if (HW[F[i]].mean() > 0.3 or (AW[F[i]].mean() > 0.5 and (Y(i)[1] < sleeve if short else arm_share(i) > 0.7)))]; v, f, w = compact(V, [a for a in hands if not all(map(hidden, a))], W); add(v, f, w, SKIN, (1, 1, 1), (2000 if short else 1500, 240, 40))
if 'skirt_P' in D: v, f, w = compact(V, [F[i] for i in bi if Y(i)[1] < D['skirt_P'][:, 1].min() + 0.05 and Y(i)[1] > J[ix('foot.l')][1] - 0.012 and AW[F[i]].mean() < 0.1], W); add(v, f, w, SKIN, (1, 1, 1), (500, 90, 24))
# shoes, drawn round each foot: half width, height of the instep and height of the sole's edge from heel to toe
for q in 'lr':
    ft = V[[a for a in np.unique(np.concatenate([F[i] for i in bi])) if W[a, [ix('foot.' + q), ix('toes.' + q)]].sum() > 0.5 and V[a, 1] < J[ix('foot.' + q)][1]]]; z0, z1 = ft[:, 2].min() - 0.012, ft[:, 2].max() + 0.014; S = (z1 - z0) / 0.285; heel = ft[ft[:, 2] < z0 + 0.09 * S]; toe = ft[ft[:, 2] > z1 - 0.09 * S]; xa, xb = (heel[:, 0].min() + heel[:, 0].max()) / 2, (toe[:, 0].min() + toe[:, 0].max()) / 2; an = J[ix('foot.' + q)]
    kt = [0, 0.03, 0.10, 0.22, 0.36, 0.52, 0.68, 0.82, 0.92, 0.975, 1]; kw = [0.012, 0.025, 0.034, 0.037, 0.037, 0.043, 0.049, 0.047, 0.038, 0.024, 0.008]; kh = [0.060, 0.082, 0.092, 0.098, 0.096, 0.080, 0.064, 0.054, 0.046, 0.036, 0.024]; wide = S * (1.0 if man else 0.92); fatter = max(1.0, (np.ptp(toe[:, 0]) / 2 + 0.006) / (0.049 * wide)); n, m_ = 26, 16; vv, ff, cc = [], [], []
    for i in range(n):
        t = i / (n - 1); t = 0.5 - 0.5 * np.cos(np.pi * t) if 0 else t; hw = np.interp(t, kt, kw) * wide * fatter; hh = np.interp(t, kt, kh) * S; cx = xa + (xb - xa) * t; z = z0 + (z1 - z0) * t; sole = 0.022 * S if t > 0.3 else 0.026 * S
        prof = [(0, 0), (0.86, 0), (1.05, 0.004), (1.07, sole * 0.9), (1.0, sole), (1.0, sole + (hh - sole) * 0.3), (0.90, sole + (hh - sole) * 0.62), (0.62, sole + (hh - sole) * 0.88), (0, hh)]
        for x_, y_ in prof + [(-x_, y_) for x_, y_ in prof[-2:0:-1]]: vv.append([cx + x_ * hw, y_, z]); cc.append((2.1 if man and P_['top'] == 'tee' else 0.45) if y_ < sole * 0.95 else 1.0)
    for i in range(n - 1):
        for j in range(m_): ff.append([i * m_ + j, i * m_ + (j + 1) % m_, (i + 1) * m_ + (j + 1) % m_, (i + 1) * m_ + j])
    for o_, sg in ((0, 1), ((n - 1) * m_, -1)):
        c_ = len(vv); vv.append(np.mean(vv[o_:o_ + m_], 0)); cc.append(1.0)
        for j in range(m_): ff.append([o_ + (j + 1) % m_, o_ + j, c_][::sg])
    vv = np.array(vv); k_ = st(z1 - 0.105 * S, z1 - 0.055 * S, vv[:, 2]); w_ = one('foot.' + q) * (1 - k_)[:, None] + one('toes.' + q) * k_[:, None]; nn = normals(vv, ff); ctr = np.array([(xa + xb) / 2, 0.03, (z0 + z1) / 2])
    if ((vv - ctr) * nn).sum() < 0: ff = [a[::-1] for a in ff]
    add(vv, ff, w_, SHOE, np.repeat(np.array(cc)[:, None], 3, 1), (520, 100, 20))
def smooth_cloth(v, f): # the simulation's crumples out, the folds kept; hems run clean
    from collections import Counter
    C = Counter(tuple(sorted((a[i], a[(i + 1) % len(a)]))) for a in f for i in range(len(a))); ed = np.array([e for e, q in C.items() if q == 1]); R = np.isin(np.arange(len(v)), ed); v = v.copy()
    for _ in range(12): s = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(s, ed[:, 0], v[ed[:, 1]]); np.add.at(s, ed[:, 1], v[ed[:, 0]]); np.add.at(c, ed.ravel(), 1); v[R] = v[R] * 0.5 + (s[R] / c[R][:, None]) * 0.5
    r = v.copy()
    for _ in range(14): r = relax(r, f, 1, 0.6, R)
    away = np.linalg.norm(v - r, axis=1); k = st(0.0035, 0.009, away)[:, None]
    for _ in range(5): v = relax(v, f, 1, 0.45, R)
    for q in 'lr': d = np.linalg.norm(v - (J[ix('arm.' + q)] * [0.86, 1, 1] - [0, 0.09, 0]), axis=1); k = np.maximum(k, st(0.15, 0.09, d)[:, None]) # the armpits: no folds inside folds
    for _ in range(12): r = relax(r, f, 1, 0.6, R)
    return v * (1 - k) + r * k
def cuffs(v, f, w): # closed round the wrist, a straight edge
    R = np.isin(np.arange(len(v)), list(rim(f))); v = v.copy()
    for q in 'lr':
        a, b = J[ix('fore.' + q)], J[ix('hand.' + q)]; L_ = np.linalg.norm(b - a); d = (b - a) / L_; aw = w[:, [ix(x + '.' + q) for x in ('fore', 'hand', 'fing', 'tips')]].sum(1); t = (v - a) @ d / L_; on = (aw > 0.6) & (t > 0.7); sk_ = V[(W[:, [ix('fore.' + q), ix('hand.' + q)]].sum(1) > 0.9)]; ts = (sk_ - a) @ d / L_; ring_ = sk_[np.abs(ts - 0.95) < 0.05]; c0 = ring_.mean(0) - d * ((ring_.mean(0) - a) @ d); r0 = np.linalg.norm(ring_ - c0 - np.outer((ring_ - a) @ d, d), axis=1).mean() + 0.0095
        for i in np.where(on)[0]:
            ti = min(t[i], 1.03); ti = 1.03 if R[i] else ti; p = v[i] - a; ax = c0 + d * ti * L_; rad = v[i] - a - d * (p @ d) + a - c0; n_ = np.linalg.norm(rad) + 1e-9; g_ = st(0.72, 0.9, t[i]); v[i] = ax + rad / n_ * (n_ * (1 - g_) + r0 * g_)
    return v
def over(v, w, y1): # a shirt's tail stays outside the trousers and moves with them
    tv, tf_ = smooth_cloth(D['trousers_P'], TF), TF; Tt = BVHTree.FromPolygons(tv.tolist(), tf_); v, w = v.copy(), w.copy(); tw = D['trousers_w']; c0 = np.array([0, 0, J[ix('hips')][2]])
    for i in np.where(v[:, 1] < y1)[0]:
        d = v[i] - c0; d[1] = 0; d /= np.linalg.norm(d) + 1e-9; h = Tt.ray_cast(Vc(v[i] + d * 0.3), Vc(-d), 0.45)
        if h[0]: v[i] += d * max(0, (np.array(h[0]) - v[i]) @ d + 0.014)
        near_ = np.argsort(((tv - v[i]) ** 2).sum(1))[:6]; g_ = st(y1, y1 - 0.07, v[i, 1]); w[i] = w[i] * (1 - g_) + tw[near_].mean(0) * g_
    return v, w
TF = [[int(i) for i in q if i >= 0] for q in D['trousers_F']] if 'trousers_F' in D else None
seam = lambda x, a, r: 1 - 0.35 * np.exp(-((x - a) / r) ** 2)
for name in map(str, D['names']):
    v = D[name + '_P']; f = [[int(i) for i in q if i >= 0] for q in D[name + '_F']]; w = D[name + '_w']; v = smooth_cloth(v, f)
    if name == 'shirt' or (name == 'blouse' and P_['top'] == 'long'): v = cuffs(v, f, w)
    if name == 'blouse' and 'skirt_P' in D: v, f, w = clip(v, f, w, lambda p: p[:, 1] - np.where(np.abs(p[:, 0]) < abs(J[ix('fore.l')][0]) - 0.03, D['skirt_P'][:, 1].max() - 0.035, -9)) # what is tucked in is not there
    if TF and name != 'trousers': aw_ = w[:, [ix(f'{b}.{q}') for q in 'lr' for b in ('arm', 'fore', 'hand', 'fing', 'tips')]].sum(1); ov, ow = over(v, w, J[ix('spine')][1] + 0.02); v = np.where((aw_ < 0.4)[:, None], ov, v); w = np.where((aw_ < 0.4)[:, None], ow, w); v = relax(v, f, 1, 0.3)
    add(v, f, w, LOW if name in ('trousers', 'skirt') else TOP, (1, 1, 1), dict(shirt=(4200, 520, 90), trousers=(2400, 360, 70), blouse=(3000, 400, 80), skirt=(2600, 320, 60))[name])
    if name == 'shirt': # a collar folded over, a placket with buttons
        import bmesh
        E = {}; 
        from collections import Counter
        C = Counter(tuple(sorted((a[i], a[(i + 1) % len(a)]))) for a in f for i in range(len(a))); ed = [e for e, q in C.items() if q == 1 and np.linalg.norm(v[e[0]] - [0, neck, J[ix('neck')][2]]) < 0.14 * k]; adj = {}
        for a, b in ed: adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
        seen, best = set(), [] # the neck's edge is the longest one there; a loose stitch can leave a small hole
        for a0 in adj:
            if a0 in seen: continue
            st_, c_ = [a0], []; seen.add(a0)
            while st_: a = st_.pop(); c_.append(a); new_ = [b for b in adj[a] if b not in seen]; seen.update(new_); st_ += new_
            best = max(best, c_, key=len)
        start = max(best, key=lambda a: v[a][2]); loop = [start]; prev = None
        while True:
            nx = [a for a in adj[loop[-1]] if a != prev]; prev = loop[-1]
            if not nx or nx[0] == start: break
            loop.append(nx[0])
            if len(loop) > 500: break
        P = v[loop + [start]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.linspace(0.012, d[-1] - 0.012, 40); P = np.c_[[np.interp(q, d, P[:, a]) for a in range(3)]].T
        for _ in range(4): P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25
        o = P - [0, 0, J[ix('neck')][2] + 0.01]; o[:, 1] = 0; o /= np.linalg.norm(o, axis=1, keepdims=True); up = np.array([0, 1, 0]); a = np.abs(np.linspace(-1, 1, 40))[:, None]; rows = [P - o * 0.004 - up * 0.004, P + up * 0.018 - o * 0.004, P + up * 0.030 + o * 0.001, P + up * 0.024 + o * 0.009, P - up * (0.004 + 0.022 * a ** 3) + o * (0.017 + 0.012 * a ** 3), P - up * (0.007 + 0.022 * a ** 3) + o * 0.013]
        cv = np.concatenate(rows); cf = [[r * 40 + i, r * 40 + i + 1, (r + 1) * 40 + i + 1, (r + 1) * 40 + i] for r in range(5) for i in range(39)]; cw = np.zeros((len(cv), len(B.BONES))); cw[:, ix('neck')] = 0.4; cw[:, ix('chest')] = 0.6; add(cv, cf, cw, TOP, (1.06, 1.06, 1.06), (390, 100, 0))
        T = BVHTree.FromPolygons(v.tolist(), f); from mathutils import Vector
        ys = np.linspace(v[:, 1].min() + 0.008, P[:, 1].min() - 0.002, 30); pv, pf = [], []
        for y in ys:
            for x in (-0.017, -0.0165, 0.0165, 0.017):
                h = T.ray_cast(Vector((x, y, 0.6)), Vector((0, 0, -1))); pv.append([x, y, (h[0][2] if h[0] else pv[-4][2]) + (0.0035 if abs(x) < 0.0168 else -0.002)])
        pf = [[i * 4 + c, i * 4 + c + 1, i * 4 + c + 5, i * 4 + c + 4] for i in range(29) for c in range(3)]; near = lambda p: w[np.argmin(((v - p) ** 2).sum(1))]; pv = np.array(pv); add(pv, pf, np.array([near(p) for p in pv]), TOP, (1.04, 1.04, 1.04), (174, 0, 0))
        for i in range(1, 29, 4):
            c = pv[i * 4 + 1] * [0, 1, 1] + [0, 0, 0.0015]; a = np.arange(8) / 8 * 2 * np.pi; add(np.r_[c + np.c_[np.cos(a), np.sin(a), 0 * a] * 0.0055, [c + [0, 0, 0.002]]], [[j, (j + 1) % 8, 8] for j in range(8)], np.tile(near(c), (9, 1)), TOP, (1.5, 1.5, 1.5), (8, 0, 0))
# ---- hollows: how much sky each point sees ----
av, af, n = [], [], 0
for v, f, *_ in parts: av.append(v); af += [[a + n for a in q] for q in f]; n += len(v)
T = BVHTree.FromPolygons(np.concatenate(av).tolist(), af); rs = np.random.default_rng(2); dirs = rs.normal(size=(20, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
from mathutils import Vector
def ao(v, n): 
    o = np.zeros(len(v))
    for i in range(len(v)):
        d = dirs + n[i] * 1.05; p = Vector(v[i] + n[i] * 0.004); o[i] = sum(T.ray_cast(p, Vector(q), 0.22)[0] is None for q in d.tolist()) / len(d)
    return 0.42 + 0.58 * o
levels = []
for lv in range(3):
    pos, nor, uvo, bi4, bw4, col, idx = [], [], [], [], [], [], []; base = 0
    for pi, (v, f, w, slot, c, want, uv) in enumerate(parts):
        if not want[lv]: continue
        me = bpy.data.meshes.new('p'); me.from_pydata(v.tolist(), [], f); 
        if uv: ul = me.uv_layers.new(name='u'); ul.data.foreach_set('uv', np.array([a for q in uv for a in q], 'f').ravel())
        o = bpy.data.objects.new('p', me); s.collection.objects.link(o); nt = len(tri(f))
        if want[lv] < nt * 0.95: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = want[lv] / nt; q.use_collapse_triangulate = True
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); nv = len(e.vertices); P = np.zeros(nv * 3, 'f'); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3).astype(float); q = np.zeros(len(e.loop_triangles) * 3, 'i'); e.loop_triangles.foreach_get('vertices', q); ll = np.zeros(len(e.loop_triangles) * 3, 'i'); e.loop_triangles.foreach_get('loops', ll)
        from mathutils.kdtree import KDTree
        kd = KDTree(len(v)); [kd.insert(a, i) for i, a in enumerate(v.tolist())]; kd.balance(); hn = normals(v, f); own = normals(P, q.reshape(-1, 3).tolist()); src = np.array([min(kd.find_n(a, 10), key=lambda h: h[2] + 0.03 * (1 - hn[h[1]] @ own[i]))[1] for i, a in enumerate(P.tolist())]); N = hn[src]; # the nearest point that faces the same way: a cuff is not the hip it hangs beside
        N = np.where((N * own).sum(1, keepdims=True) < 0.2, own, N); O = ao(P, N) if lv < 2 else np.full(nv, 0.8)
        if uv: U = np.zeros(len(e.loops) * 2, 'f'); e.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2)[ll]; key = np.c_[q, np.round(U * 4096).astype(int)]; un, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); ref = q[first]; uo = U[first]; q = inv.ravel()
        else: ref = np.arange(nv); uo = np.zeros((nv, 2))
        w4 = np.argsort(-w[src], 1)[:, :4]; ww = np.take_along_axis(w[src], w4, 1); ww /= ww.sum(1, keepdims=True); qv = np.round(ww * 255); qv[:, 0] += 255 - qv.sum(1); cc = np.clip(c[src] * O[:, None] / 1.6, 0, 1)
        pos.append(P[ref]); nor.append(N[ref]); uvo.append(uo); bi4.append(w4[ref]); bw4.append(qv[ref]); col.append(np.c_[np.round(cc * 255), np.full(nv, slot)][ref]); idx.append(q + base); base += len(ref)
    levels.append([np.concatenate(a) for a in (pos, nor, uvo, bi4, bw4, col, idx)]); print('level', lv, 'triangles', len(levels[-1][6]) // 3, 'points', base, round(time.time() - t0, 1))
fit = P_['height'] / P_.get('tall', P_['height']); J = J * fit; V = V * fit # children: down to their own size
for a in levels: a[0] = a[0] * fit
pmin, pmax = levels[0][0].min(0) - 0.01, levels[0][0].max(0) + 0.01; blob, head = b'', dict(sex=sex, child=child, phone='phone' in extra, low=P_['low'], hair=P_['color'], skin=opt['skin'], bones=B.BONES, parent=[-1 if B.PARENT[b] is None else ix(B.PARENT[b]) for b in B.BONES], joints=np.round(J, 4).tolist(), min=pmin.tolist(), size=(pmax - pmin).tolist(), height=float(V[[a for i in bi for a in F[i]], 1].max()), levels=[])
for P, N, U, bi_, bw_, C, I in levels:
    h = {'points': len(P), 'at': {}}
    for n, a in (('position', np.c_[np.round((P - pmin) / (pmax - pmin) * 65535), np.zeros(len(P))].astype('<u2')), ('uv', np.round(np.clip(U, 0, 1) * 65535).astype('<u2')), ('normal', np.c_[np.round(N * 127), np.zeros(len(N))].astype('i1')), ('bone', bi_.astype('u1')), ('weight', bw_.astype('u1')), ('color', C.astype('u1')), ('index', I.astype('<u2'))): h['at'][n] = [len(blob), int(a.size)]; blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
    head['levels'].append(h)
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{OUT}/{who}.person', 'wb').write(struct.pack('<I', len(j)) + j + blob); print('bytes', len(blob), 'total', round(time.time() - t0, 1), 's')

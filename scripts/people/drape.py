# blender -b -P drape.py -- <a name in cast.py> : body, shoes and draped clothes in the standing pose -> <who>.npz
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dress import *
OUT = os.environ['PEOPLE']; who = sys.argv[-1]; scene()
from cast import CAST
P_ = CAST[who]; V, F, UV, FT, G, w, J = B.person(dict(targets=P_['targets'], height=P_.get('tall', P_['height']))); k = V[:, 1].max() / 1.77
STAND = B.stand(J, P_.get('out', 7)); STEPS = 7; hip, neck = J['hips'][1], J['neck'][1]
def at(t):
    R = {}
    for b, r in STAND.items():
        a = np.degrees(np.arccos(np.clip((np.trace(r) - 1) / 2, -1, 1))); ax = np.array([r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1]]); R[b] = B.rot(ax, a * t) if a > 0.01 and np.linalg.norm(ax) > 1e-9 else np.eye(3)
    return B.pose(J, R)
KEYS = [at(i / STEPS) for i in range(STEPS + 1)]
faces = lambda g: [a for a, q in zip(F, G) if q == g]
tf = faces('helper-tights'); AW = w[:, [B.BONES.index(f'{b}.{q}') for q in 'lr' for b in ('arm', 'fore', 'hand', 'fing', 'tips')]].sum(1)
isarm = lambda a: AW[a].mean() > 0.5
def armpart(c): a, b = J['fore.l'], J['hand.l']; p = np.array([abs(c[0]), c[1], c[2]]); return (p - a) @ (b - a) / ((b - a) @ (b - a))
def upper(c): a, b = J['arm.l'], J['fore.l']; p = np.array([abs(c[0]), c[1], c[2]]); return (p - a) @ (b - a) / ((b - a) @ (b - a))
def extrude(u, f, ww, pick, move, rows):
    from collections import Counter
    C = Counter(tuple(sorted((a[i], a[(i + 1) % len(a)]))) for a in f for i in range(len(a))); E = [(a[i], a[(i + 1) % len(a)]) for a in f for i in range(len(a)) if C[tuple(sorted((a[i], a[(i + 1) % len(a)])))] == 1]; E = [e for e in E if pick(u[e[0]]) and pick(u[e[1]])]
    ids = sorted({v for e in E for v in e}); u, ww, f = list(u), list(ww), list(f); prev = {i: i for i in ids}
    for r in range(1, rows + 1):
        cur = {}
        for i in ids: cur[i] = len(u); u.append(move(np.array(u[i]), r)); ww.append(ww[i])
        for a, b in E: f.append([prev[b], prev[a], cur[a], cur[b]])
        prev = cur
    return np.array(u), f, np.array(ww)
def cut(src, keep, hem=None):
    f = [a for a in src if keep(V[a].mean(0), a)]; u, ff, ww = compact(V, f, w)
    if hem is not None:
        for i in rim(ff):
            if u[i, 1] < hem + 0.11 and ww[i][[B.BONES.index(f'{b}.{q}') for q in 'lr' for b in ('fore', 'hand')]].sum() < 0.3: u[i, 1] = hem
    return u, ff, ww
def finish_cut(u, ff, ww, ease, sub=1, smooth=3):
    R = np.isin(np.arange(len(u)), list(rim(ff))); u = relax(u, ff, smooth, 0.5, R)
    for _ in range(sub): u, ff, ww = subdivide(u, ff, ww); u = relax(u, ff, 2, 0.5, np.isin(np.arange(len(u)), list(rim(ff))))
    e = ease(u) if callable(ease) else ease; return u + normals(u, ff) * (np.reshape(e, (-1, 1)) if np.ndim(e) else e), ff, ww
low = lambda y0: (lambda p: p[1] < y0 + 0.004 and abs(p[0]) < 0.3)
fdir = (J['hand.l'] - J['fore.l']) / np.linalg.norm(J['hand.l'] - J['fore.l'])
def sleeve_out(p, r): d = fdir * [np.sign(p[0]), 1, 1]; return p + d * 0.018 * r
def neckline(c, deep): return abs(c[0]) < 0.13 * k and c[1] > neck + deep + 0.32 * (0.0 - c[2])
def round_neck(rx, back, front, drop, high): # metres from the edge of an oval hole round the neck, open above `drop` under its joint
    def f(u):
        x, z = u[:, 0], u[:, 2] - J['neck'][2] - 0.012; q = np.hypot(x / rx, z / np.where(z > 0, front, back)); return np.minimum(np.maximum((q - 1) * rx, neck - np.where(z > 0, drop, drop * 0.2) - u[:, 1]), neck + high - 0.5 * z - u[:, 1])
    return f
cuff = lambda u: np.array([abs(p[0]) > J['fore.l'][0] and armpart(p) > 0.94 for p in u]) # cuffs stay on the wrist
garments = {}
ankle = J['foot.l'][1]; top, lower = P_['top'], P_['low']; man = P_['sex'] == 'man'
body_v = V[np.unique(np.concatenate(faces('body')))]; ring = body_v[np.abs(body_v[:, 1] - neck - 0.035 * k) < 0.012 * k]; nk = max(1.0, np.abs(ring[np.abs(ring[:, 0]) < 0.11 * k, 0]).max() / (0.060 if man else 0.052)); print('neck', round(nk, 2))
def legs(): # trousers
    u, f, ww = cut(tf, lambda c, a: not isarm(a) and hip + 0.075 > c[1] > ankle)
    u, f, ww = extrude(u, f, ww, lambda p: p[1] < ankle + 0.05, lambda p, r: p + [0, -0.03 * r, -0.006 * r], 1)
    garments['trousers'] = (*finish_cut(u, f, ww, lambda u: 0.006 + (0.018 if man else 0.010) * np.clip((hip - 0.12 - u[:, 1]) / 0.3, 0, 1)), lambda u: u[:, 1] > hip + 0.03, dict(bend=1.2, mass=0.35, shrink=-0.04, stiff=25))
if top == 'shirt':
    hem = hip - 0.02; u, f, ww = cut(tf, lambda c, a: (isarm(a) or c[1] > hem) and c[1] < neck + 0.09, hem)
    u, f, ww = extrude(u, f, ww, low(hem), lambda p, r: p + [0, -0.028 * r, 0], 3); u, f, ww = extrude(u, f, ww, lambda p: armpart(p) > 0.9, sleeve_out, 2); collar = round_neck(0.068 * nk, 0.062 * nk, 0.075 * nk, 0.045, 0.02)
    g = finish_cut(u, f, ww, lambda u: 0.012 + 0.014 * np.clip((neck - 0.1 - u[:, 1]) / 0.3, 0, 1), smooth=9); garments['shirt'] = (*clip(*g, collar), lambda u: (collar(u) < 0.03) | cuff(u), dict(bend=0.25, mass=0.2, shrink=-0.03, stiff=15))
else: # tee: over the trousers, sleeves to the middle of the upper arm; long: the same with sleeves to the wrist; blouse: into the skirt
    tuck = lower != 'trousers'; hem = hip + 0.04 if tuck else hip - 0.01; long = top == 'long'
    u, f, ww = cut(tf, lambda c, a: ((isarm(a) and (long or upper(c) < 0.95)) or (not isarm(a) and c[1] > hem)) and c[1] < neck + 0.09, hem); collar = round_neck(0.09 * nk, 0.07 * nk, 0.115 * nk, 0.07, 0.0) if top == 'blouse' else round_neck(0.076 * nk, 0.066 * nk, 0.085 * nk, 0.035, 0.0); sl = 0.56 if top == 'blouse' else 0.66
    cap = lambda u: np.array([sl - upper(p) if abs(p[0]) > J['arm.l'][0] * 0.9 else 1.0 for p in u])
    u, f, ww = extrude(u, f, ww, low(hem), lambda p, r: p + [0, -0.03 * r, 0], 2 if tuck else 3)
    if long: u, f, ww = extrude(u, f, ww, lambda p: armpart(p) > 0.9, sleeve_out, 1)
    ease = (lambda u: 0.004 + 0.016 * np.clip((neck - 0.22 - u[:, 1]) / 0.2, 0, 1) * np.clip((u[:, 1] - hip - 0.08) / 0.1, 0, 1)) if tuck else (lambda u: (0.010 if man else 0.006) + (0.014 if man else 0.010) * np.clip((neck - 0.1 - u[:, 1]) / 0.3, 0, 1))
    g = clip(*finish_cut(u, f, ww, ease, smooth=3 if tuck else 7), collar); g = g if long else clip(*g, cap)
    garments['blouse'] = (*g, (lambda u: (collar(u) < 0.03) | ((u[:, 1] < hip + 0.12) & (np.abs(u[:, 0]) < 0.3)) | cuff(u)) if tuck else (lambda u: (collar(u) < 0.03) | cuff(u)), dict(bend=0.12, mass=0.15, shrink=-0.04 if tuck else -0.03, stiff=10))
if lower == 'trousers': legs()
else:
    sf = faces('helper-skirt'); knee = J['shin.l'][1]; hem = knee - 0.14 * k if lower == 'skirt' else ankle + 0.09
    u, f, ww = cut(sf, lambda c, a: c[1] > hem)
    # hangs with the hips above, half with each thigh below
    a = np.clip((hip - u[:, 1]) / 0.35, 0, 1)[:, None] * 0.75; a = np.where(u[:, 1:2] < knee, a * (1 - 0.35 * np.clip((knee - u[:, 1:2]) / (knee - ankle), 0, 1)), a); L = 1 / (1 + np.exp(-u[:, :1] / 0.035)); ww = np.zeros_like(ww); ix = B.BONES.index; ww[:, ix('hips')] = 1 - a[:, 0]; ww[:, ix('thigh.l')] = (a * L)[:, 0]; ww[:, ix('thigh.r')] = (a * (1 - L))[:, 0]
    g = finish_cut(u, f, ww, lambda u: 0.017 + 0 * u[:, 0], 2, 1); wt = min(hip + 0.135, g[0][:, 1].max() - 0.003); garments['skirt'] = (*clip(*clip(*g, lambda u: wt - u[:, 1]), lambda u: u[:, 1] - hem - 0.012), lambda u: u[:, 1] > wt - 0.035, dict(bend=0.35, mass=0.25, shrink=0.0, stiff=14))
print({n: len(g[0]) for n, g in garments.items()})
cu, cff, cw = compact(V, tf, w); cu = relax(cu, cff, 1, 0.3) - normals(cu, cff) * 0.002; c = mesh('collider', cu, cff); keyed(c, [B.skin(cu, cw, M) for M in KEYS], 3); collider(c); c.hide_render = True
N = 21 + 15; O = {}
order = ['trousers', *[n for n in garments if n != 'trousers']] if 'trousers' in garments else ['blouse', 'skirt']
for n in order:
    u, f, ww, pin, kw = garments[n]; o = mesh(n, u, f, rough=0.85); g = o.vertex_groups.new(name='pin')
    for i in np.where(pin(u))[0]: g.add([int(i)], 1.0, 'REPLACE')
    keyed(o, [B.skin(u, ww, M) for M in KEYS], 3); drape(o, N, quality=6, **kw); print(n, len(u), 'pinned', int(pin(u).sum())); O[n] = o
    if n == order[0]: collider(o, 0.003)
dg = run(N); save = {}
for n, o in O.items(): save[n + '_P'] = result(o, dg); save[n + '_F'] = np.array([q if len(q) == 4 else [*q, -1] for q in garments[n][1]]); save[n + '_w'] = garments[n][2]; save[n + '_R'] = garments[n][0]
VS = B.skin(V, w, KEYS[-1]); np.savez(f'{OUT}/{who}.npz', V=VS, R=V, w=w, J=np.stack([(KEYS[-1][b] @ np.r_[J[b], 1])[:3] for b in B.BONES]), names=list(O), **save)
for o in O.values(): m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
cols = dict(shirt=(0.72, 0.76, 0.82), trousers=(0.08, 0.11, 0.2), blouse=(0.75, 0.62, 0.45), skirt=(0.16, 0.08, 0.07))
for n, o in O.items(): o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*cols[n], 1)
for g, col in (('body', (0.62, 0.4, 0.29)), ('helper-l-eye', (0.8,) * 3), ('helper-r-eye', (0.8,) * 3)): mesh(g, VS, faces(g), col)
L = bpy.data.lights.new('fill', 'SUN'); L.energy = 1.6; q = bpy.data.objects.new('fill', L); q.rotation_euler = (math.radians(-55), 0, math.radians(-25)); bpy.context.scene.collection.objects.link(q)
shoot(f'{OUT}/{who}_a.png', (0.9, 1.35, 3.9), (0, 0.9, 0), 34); shoot(f'{OUT}/{who}_b.png', (-1.2, 1.35, -3.7), (0, 0.9, 0), 34)

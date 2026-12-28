# blender -b -P pack.py -- man|woman : <who>.npz -> <who>.person (mesh in three detail levels), <who>.png (face)
import os, sys, json, struct; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hairs import *
OUT = os.environ['PEOPLE']; who = sys.argv[-1]; s = scene(1200, 900); t0 = time.time()
_, F, UV, FT, G = B.load_base(); D = np.load(f'{OUT}/{who}.npz'); V, W, J = D['V'], D['w'], D['J']; L = landmarks(V, F, G); ix = B.BONES.index; k = V[:, 1].max() / 1.77
opt = dict(man=dict(skin=(0.74, 0.55, 0.44), lips=(0.60, 0.38, 0.33), hair=(0.10, 0.07, 0.055), stubble=0.3, brow=1.0, iris=(0.24, 0.13, 0.07)), woman=dict(skin=(0.80, 0.62, 0.52), lips=(0.66, 0.33, 0.32), hair=(0.17, 0.10, 0.07), brow=0.7, iris=(0.2, 0.12, 0.06)))[who]
SKIN, TOP, LOW, SHOE, HAIR, FACE = range(6); SIZE = 1024; EYE = (0.0, 0.94, 0.06) # the eye's square in the texture: left, bottom, side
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
img = np.tile(np.array(opt['skin']), (SIZE, SIZE, 1)); pts = P3[hit]; img[hit] = paint(pts, L, opt, hairline(pts, L, who))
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
hf = [F[i] for i in hi]; u, f, w = compact(V, hf, W); u, f, w = subdivide(u, f, w); u = relax(u, f, 1, 0.4, np.isin(np.arange(len(u)), list(rim(f)))); v, f, w, tone = cap(u, f, w, L, who); add(v, f, w, HAIR, np.repeat(tone[:, None], 3, 1) / 1.4, (2000, 320, 70))
if who == 'woman': v, f, w, tone = tail(L, np.eye(len(B.BONES))[ix('head')]); add(v, f, w, HAIR, np.repeat(tone[:, None], 3, 1) / 1.4, (700, 120, 24))
def arm_share(i): # 0 at the elbow, 1 at the wrist
    p = Y(i); q = 'l' if (p[0] > 0) == (J[ix('hand.l')][0] > 0) else 'r'; a, b = J[ix('fore.' + q)], J[ix('hand.' + q)]; return (p - a) @ (b - a) / ((b - a) @ (b - a))
if who == 'woman': bw = D['blouse_w'][:, [ix(f'{b}.{q}') for q in 'lr' for b in ('arm', 'fore')]].sum(1); sleeve = D['blouse_P'][bw > 0.7, 1].min() + 0.012
hands = [F[i] for i in bi if (HW[F[i]].mean() > 0.3 or (AW[F[i]].mean() > 0.5 and (arm_share(i) > 0.7 if who == 'man' else Y(i)[1] < sleeve)))]; v, f, w = compact(V, [a for a in hands if not all(map(hidden, a))], W); add(v, f, w, SKIN, (1, 1, 1), (1500 if who == 'man' else 2000, 240, 40))
if who == 'woman': v, f, w = compact(V, [F[i] for i in bi if FW[F[i]].mean() < 0.6 and Y(i)[1] < D['skirt_P'][:, 1].min() + 0.05 and AW[F[i]].mean() < 0.1], W); add(v, f, w, SKIN, (1, 1, 1), (500, 90, 24))
# shoes: the foot without its toes, rounder, on a sole
v, f, w = compact(V, [F[i] for i in bi if Y(i)[1] < J[ix('foot.l')][1] + (0.03 if who == 'man' else -0.005) and FW[F[i]].mean() > 0.3], W); v, f, w = subdivide(v, f, w) if False else (v, f, w); R = np.isin(np.arange(len(v)), list(rim(f))); v = relax(v, f, 14, 0.6, R); v = v + normals(v, f) * 0.011; g = v[:, 1].min(); v[:, 1] -= g * 0; sole = v[:, 1] < 0.016; v[sole, 1] = 0.0; v[:, 1] = np.maximum(v[:, 1], 0); c = np.where((v[:, 1] < 0.02)[:, None], 0.35 if who == 'man' else 1.0, 1.0 if who == 'man' else 0.8); add(v, f, w, SHOE, c * np.ones((len(v), 3)), (900, 160, 36))
def smooth_cloth(v, f): # the simulation's crumples out, the folds kept; hems run clean
    from collections import Counter
    C = Counter(tuple(sorted((a[i], a[(i + 1) % len(a)]))) for a in f for i in range(len(a))); ed = np.array([e for e, q in C.items() if q == 1]); R = np.isin(np.arange(len(v)), ed); v = v.copy()
    for _ in range(12): s = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(s, ed[:, 0], v[ed[:, 1]]); np.add.at(s, ed[:, 1], v[ed[:, 0]]); np.add.at(c, ed.ravel(), 1); v[R] = v[R] * 0.5 + (s[R] / c[R][:, None]) * 0.5
    r = v.copy()
    for _ in range(14): r = relax(r, f, 1, 0.6, R)
    away = np.linalg.norm(v - r, axis=1); k = st(0.0035, 0.009, away)[:, None]
    for _ in range(5): v = relax(v, f, 1, 0.45, R)
    return v * (1 - k) + r * k
seam = lambda x, a, r: 1 - 0.35 * np.exp(-((x - a) / r) ** 2)
for name in map(str, D['names']):
    v = D[name + '_P']; f = [[int(i) for i in q if i >= 0] for q in D[name + '_F']]; w = D[name + '_w']; v = smooth_cloth(v, f); add(v, f, w, LOW if name in ('trousers', 'skirt') else TOP, (1, 1, 1), dict(shirt=(4200, 520, 90), trousers=(2400, 360, 70), blouse=(2600, 360, 70), skirt=(2600, 320, 60))[name])
    if name == 'shirt': # a collar folded over, a placket with buttons
        import bmesh
        E = {}; 
        from collections import Counter
        C = Counter(tuple(sorted((a[i], a[(i + 1) % len(a)]))) for a in f for i in range(len(a))); ed = [e for e, q in C.items() if q == 1 and np.linalg.norm(v[e[0]] - [0, neck, J[ix('neck')][2]]) < 0.14 * k]; adj = {}
        for a, b in ed: adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
        start = max(adj, key=lambda a: v[a][2]); loop = [start]; prev = None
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
        kd = KDTree(len(v)); [kd.insert(a, i) for i, a in enumerate(v.tolist())]; kd.balance(); src = np.array([kd.find(a)[1] for a in P.tolist()]); hn = normals(v, f); N = hn[src]; own = normals(P, q.reshape(-1, 3).tolist()); N = np.where((N * own).sum(1, keepdims=True) < 0.2, own, N); O = ao(P, N) if lv < 2 else np.full(nv, 0.8)
        if uv: U = np.zeros(len(e.loops) * 2, 'f'); e.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2)[ll]; key = np.c_[q, np.round(U * 4096).astype(int)]; un, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); ref = q[first]; uo = U[first]; q = inv.ravel()
        else: ref = np.arange(nv); uo = np.zeros((nv, 2))
        w4 = np.argsort(-w[src], 1)[:, :4]; ww = np.take_along_axis(w[src], w4, 1); ww /= ww.sum(1, keepdims=True); qv = np.round(ww * 255); qv[:, 0] += 255 - qv.sum(1); cc = np.clip(c[src] * O[:, None] / 1.6, 0, 1)
        pos.append(P[ref]); nor.append(N[ref]); uvo.append(uo); bi4.append(w4[ref]); bw4.append(qv[ref]); col.append(np.c_[np.round(cc * 255), np.full(nv, slot)][ref]); idx.append(q + base); base += len(ref)
    levels.append([np.concatenate(a) for a in (pos, nor, uvo, bi4, bw4, col, idx)]); print('level', lv, 'triangles', len(levels[-1][6]) // 3, 'points', base, round(time.time() - t0, 1))
pmin, pmax = levels[0][0].min(0) - 0.01, levels[0][0].max(0) + 0.01; blob, head = b'', dict(bones=B.BONES, parent=[-1 if B.PARENT[b] is None else ix(B.PARENT[b]) for b in B.BONES], joints=np.round(J, 4).tolist(), min=pmin.tolist(), size=(pmax - pmin).tolist(), height=float(V[[a for i in bi for a in F[i]], 1].max()), levels=[])
for P, N, U, bi_, bw_, C, I in levels:
    h = {'points': len(P), 'at': {}}
    for n, a in (('position', np.c_[np.round((P - pmin) / (pmax - pmin) * 65535), np.zeros(len(P))].astype('<u2')), ('uv', np.round(np.clip(U, 0, 1) * 65535).astype('<u2')), ('normal', np.c_[np.round(N * 127), np.zeros(len(N))].astype('i1')), ('bone', bi_.astype('u1')), ('weight', bw_.astype('u1')), ('color', C.astype('u1')), ('index', I.astype('<u2'))): h['at'][n] = [len(blob), int(a.size)]; blob += a.tobytes(); blob += b'\0' * (-len(blob) % 4)
    head['levels'].append(h)
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{OUT}/{who}.person', 'wb').write(struct.pack('<I', len(j)) + j + blob); print('bytes', len(blob), 'total', round(time.time() - t0, 1), 's')

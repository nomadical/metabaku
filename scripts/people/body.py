# Bodies from MakeHuman's base mesh and shape targets (CC0): numpy only. Metres, y up, facing +z, feet at 0.
import json, os, numpy as np
MH = os.environ.get('MH', 'makehuman/data')
def load_base():
    V, F, UV, FT, G, g = [], [], [], [], [], ''
    for l in open(MH + '/3dobjs/base.obj'):
        a = l.split()
        if not a: continue
        if a[0] == 'v': V.append([float(x) for x in a[1:4]])
        elif a[0] == 'vt': UV.append([float(x) for x in a[1:3]])
        elif a[0] in 'go': g = a[1]
        elif a[0] == 'f':
            c = [p.split('/') for p in a[1:]]; F.append([int(p[0]) - 1 for p in c]); FT.append([int(p[1]) - 1 if len(p) > 1 and p[1] else 0 for p in c]); G.append(g)
    return np.array(V), F, np.array(UV), FT, np.array(G)
_t = {}
def target(name):
    if name not in _t:
        I, D = [], []
        for l in open(MH + '/targets/' + name + '.target'):
            a = l.split()
            if len(a) == 4 and a[0][0] != '#': I.append(int(a[0])); D.append([float(x) for x in a[1:]])
        _t[name] = (np.array(I, int), np.array(D).reshape(-1, 3))
    return _t[name]
# the few bones the game moves, and which of MakeHuman's each takes in
def bone_map(bones):
    keep = {'root': 'hips', 'spine05': 'hips', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest', 'neck01': 'neck', 'head': 'head'}
    for s in 'LR':
        k = s.lower()
        keep.update({f'pelvis.{s}': 'hips', f'upperleg01.{s}': 'thigh.' + k, f'lowerleg01.{s}': 'shin.' + k, f'foot.{s}': 'foot.' + k, f'toe1-1.{s}': 'toes.' + k, f'toe2-1.{s}': 'toes.' + k, f'toe3-1.{s}': 'toes.' + k, f'toe4-1.{s}': 'toes.' + k, f'toe5-1.{s}': 'toes.' + k,
            f'clavicle.{s}': 'clav.' + k, f'shoulder01.{s}': 'clav.' + k, f'upperarm01.{s}': 'arm.' + k, f'lowerarm01.{s}': 'fore.' + k, f'wrist.{s}': 'hand.' + k})
        for f in range(2, 6): keep[f'finger{f}-1.{s}'] = 'fing.' + k
        for f in range(2, 6): keep[f'finger{f}-2.{s}'] = 'tips.' + k
    out = {}
    for b in bones:
        c = b
        while c not in keep: c = bones[c]['parent']
        out[b] = keep[c]
    return out
BONES = ['hips', 'spine', 'chest', 'neck', 'head'] + [f'{b}.{s}' for s in 'lr' for b in ('clav', 'arm', 'fore', 'hand', 'fing', 'tips', 'thigh', 'shin', 'foot', 'toes')]
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in 'lr': PARENT.update({f'clav.{s}': 'chest', f'arm.{s}': f'clav.{s}', f'fore.{s}': f'arm.{s}', f'hand.{s}': f'fore.{s}', f'fing.{s}': f'hand.{s}', f'tips.{s}': f'fing.{s}', f'thigh.{s}': 'hips', f'shin.{s}': f'thigh.{s}', f'foot.{s}': f'shin.{s}', f'toes.{s}': f'foot.{s}'})
FIRST = {'hips': 'spine05', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head'}
for s in 'lr':
    S = s.upper(); FIRST.update({f'clav.{s}': f'clavicle.{S}', f'arm.{s}': f'upperarm01.{S}', f'fore.{s}': f'lowerarm01.{S}', f'hand.{s}': f'wrist.{S}', f'fing.{s}': f'finger3-1.{S}', f'tips.{s}': f'finger3-2.{S}', f'thigh.{s}': f'upperleg01.{S}', f'shin.{s}': f'lowerleg01.{S}', f'foot.{s}': f'foot.{S}', f'toes.{s}': f'toe2-1.{S}'})
def rig(V):
    sk = json.load(open(MH + '/rigs/default.mhskel')); W = json.load(open(MH + '/rigs/default_weights.mhw'))['weights']; m = bone_map(sk['bones'])
    w = np.zeros((len(V), len(BONES)))
    for b, L in W.items():
        if L: A = np.array(L); np.add.at(w, (A[:, 0].astype(int), BONES.index(m[b])), A[:, 1])
    J = {b: V[sk['joints'][sk['bones'][FIRST[b]]['head']]].mean(0) for b in BONES}
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9), J
def person(spec):
    """spec: {target name: weight}, 'height': m -> V, weights, joints"""
    V, F, UV, FT, G = load_base(); V = V.copy()
    for k, a in spec['targets'].items(): I, D = target(k); V[I] += D * a if len(I) else 0
    body = np.unique(np.concatenate([f for f, g in zip(F, G) if g == 'body'])); y0, y1 = V[body, 1].min(), V[body, 1].max()
    V = (V - [0, y0, 0]) * (spec['height'] / (y1 - y0)); w, J = rig(V)
    return V, F, UV, FT, G, w, J
def rot(axis, deg):
    a = np.radians(deg); x, y, z = np.array(axis, float) / np.linalg.norm(axis); c, s = np.cos(a), np.sin(a); C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
def pose(J, R, shift=(0, 0, 0)):
    """R: {bone: 3x3 in the figure's axes, applied about the bone's joint after its parent} -> {bone: 3x4}"""
    M = {}
    for b in BONES:
        r = R.get(b, np.eye(3)); m = np.eye(4); m[:3, :3] = r; m[:3, 3] = J[b] - r @ J[b]
        if PARENT[b] is None: m[:3, 3] += shift
        M[b] = m if PARENT[b] is None else M[PARENT[b]] @ m
    return M
def skin(V, w, M):
    A = np.stack([M[b][:3] for b in BONES]); H = np.c_[V, np.ones(len(V))]
    return np.einsum('vb,bij,vj->vi', w, A, H)
def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); ax = np.cross(a, b); s = np.linalg.norm(ax)
    return rot(ax / s, np.degrees(np.arctan2(s, a @ b))) if s > 1e-6 else np.eye(3)
def stand(J, out=7, bend=14):
    """arms hanging, elbows a little bent, legs under the hips"""
    R = {}
    for s, k in (('l', 1), ('r', -1)):
        k = np.sign(J['arm.' + s][0]); up = rot([0, 0, 1], k * -4); R['clav.' + s] = up
        a = J['fore.' + s] - J['arm.' + s]; r = between(up @ a, np.array([k * np.sin(np.radians(out)), -1, -0.05])); twist = rot([0, 1, 0], 0); R['arm.' + s] = up.T @ (twist @ r) @ up
        now = r @ up @ (J['hand.' + s] - J['fore.' + s]); want = np.array([k * 0.03, -np.cos(np.radians(bend)), np.sin(np.radians(bend))]); f = between(now, want); U = r @ up; R['fore.' + s] = U.T @ f @ U
        d = J['foot.' + s] - J['thigh.' + s]; R['thigh.' + s] = between(d, np.array([k * 0.035, -1, d[2] / -d[1]]))
        R['foot.' + s] = R['thigh.' + s].T
        U2 = f @ U; R['fing.' + s] = np.eye(3)
    return R
MAN = {'height': 1.77, 'targets': {'macrodetails/caucasian-male-young': 0.75, 'macrodetails/caucasian-male-old': 0.25, 'macrodetails/universal-male-young-averagemuscle-averageweight': 0.7, 'macrodetails/universal-male-young-averagemuscle-maxweight': 0.2}}
WOMAN = {'height': 1.65, 'targets': {'macrodetails/caucasian-female-young': 1.0, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1.0}}

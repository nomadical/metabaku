# Garments: cut from the base mesh's own tights and skirt shapes, made roomier, then draped by Blender's cloth solver
# while the arms come down. -> <name>.npz per garment (positions in the standing pose, faces, bone weights)
import os, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from look import *
def compact(V, F, *more):
    used = np.unique(np.concatenate([np.array(f) for f in F])); m = -np.ones(len(V), int); m[used] = np.arange(len(used)); return (V[used], [[int(m[i]) for i in f] for f in F]) + tuple(a[used] for a in more)
def normals(V, F):
    N = np.zeros_like(V)
    for f in F:
        p = V[f]; n = np.cross(p[2] - p[0], p[3 % len(f)] - p[1]) if len(f) == 4 else np.cross(p[1] - p[0], p[2] - p[0])
        for i in f: N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def relax(V, F, n, k=0.5, keep=None):
    E = np.array(list({tuple(sorted((f[i], f[(i + 1) % len(f)]))) for f in F for i in range(len(f))})); d = np.bincount(E.ravel(), minlength=len(V))[:, None]
    for _ in range(n):
        S = np.zeros_like(V); np.add.at(S, E[:, 0], V[E[:, 1]]); np.add.at(S, E[:, 1], V[E[:, 0]]); W = V + (S / np.maximum(d, 1) - V) * k; V = W if keep is None else np.where(keep[:, None], V, W)
    return V
def subdivide(V, F, w):  # one Catmull-Clark-like split with smoothing left to relax()
    mid, NV, NW, NF = {}, list(V), list(w), []
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid: mid[k] = len(NV); NV.append((V[a] + V[b]) / 2); NW.append((w[a] + w[b]) / 2)
        return mid[k]
    for f in F:
        c = len(NV); NV.append(V[f].mean(0)); NW.append(w[f].mean(0)); n = len(f)
        for i in range(n): NF.append([f[i], m(f[i], f[(i + 1) % n]), c, m(f[i - 1], f[i])])
    return np.array(NV), NF, np.array(NW)
def rim(F):  # the vertices on an open edge
    from collections import Counter
    C = Counter(tuple(sorted((f[i], f[(i + 1) % len(f)]))) for f in F for i in range(len(f))); return {v for e, n in C.items() if n == 1 for v in e}
def cloth(name, V, F, pin, body_keys, under=(), frames=60, bend=0.4, mass=0.3, shrink=0.0, quality=8, stiff=15):
    """V: the garment in the rest pose. body_keys: the body's positions, one per 4 frames. pin: {vertex: how firmly}; pinned ones follow pinpath"""
    s = bpy.context.scene; s.frame_start, s.frame_end = 1, frames
    o = mesh(name, V, F); g = o.vertex_groups.new(name='pin')
    for v, a in pin.items(): g.add([int(v)], a, 'REPLACE')
    o.shape_key_add(name='Basis'); return o
def keyed(o, paths, step):
    """shape keys through positions `paths`, one every `step` frames"""
    if not o.data.shape_keys: o.shape_key_add(name='Basis')
    for i, P in enumerate(paths[1:], 1):
        k = o.shape_key_add(name=str(i)); k.data.foreach_set('co', Z(P).astype('f').ravel())
        for f, v in ((1 + (i - 1) * step, 0), (1 + i * step, 1), (1 + (i + 1) * step, 0 if i < len(paths) - 1 else 1)): k.value = v; k.keyframe_insert('value', frame=f)
    from bpy_extras import anim_utils
    a = o.data.shape_keys.animation_data
    try: curves = a.action.fcurves
    except AttributeError: curves = anim_utils.action_get_channelbag_for_slot(a.action, a.action_slot).fcurves
    for c in curves:
        for p in c.keyframe_points: p.interpolation = 'LINEAR'
def drape(o, frames, bend, mass, shrink, stiff, quality=7, dist=0.004, air=1.0, selfc=False):
    m = o.modifiers.new('c', 'CLOTH'); c = m.settings; c.quality = quality; c.mass = mass; c.tension_stiffness = c.compression_stiffness = stiff; c.shear_stiffness = stiff / 2; c.bending_stiffness = bend; c.air_damping = air; c.tension_damping = c.compression_damping = 10; c.shrink_min = shrink; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1
    q = m.collision_settings; q.distance_min = dist; q.collision_quality = 4; q.use_self_collision = selfc; q.self_distance_min = 0.003; m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
def collider(o, thick=0.004):
    m = o.modifiers.new('k', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.thickness_inner = 0.02; o.collision.cloth_friction = 8
def run(frames):
    s = bpy.context.scene; t = time.time()
    for f in range(1, frames + 1): s.frame_set(f)
    print('sim', round(time.time() - t, 1), 's'); return bpy.context.evaluated_depsgraph_get()
def result(o, dg): e = o.evaluated_get(dg).data; P = np.zeros(len(e.vertices) * 3, 'f'); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); return np.c_[P[:, 0], P[:, 2], -P[:, 1]].astype(float)
def clip(u, f, w, field):
    """keeps the part where field(points) > 0, cut along a clean line; points close to the line are moved onto it"""
    d = field(u); u, w = u.copy(), w.copy()
    E = {tuple(sorted((a[i], a[(i + 1) % len(a)]))) for a in f for i in range(len(a))}
    for a, b in E:
        if d[a] * d[b] < 0:
            t = d[a] / (d[a] - d[b])
            for v, o, s in ((a, b, t), (b, a, 1 - t)):
                if s < 0.3 and d[v] * d[o] < 0: u[v] = u[v] + (u[o] - u[v]) * s; d[v] = 0
    U, W, new, out = list(u), list(w), {}, []
    for a in f:
        p = []
        for i in range(len(a)):
            x, y = a[i], a[(i + 1) % len(a)]
            if d[x] >= 0: p.append(x)
            if d[x] * d[y] < 0:
                e = (min(x, y), max(x, y))
                if e not in new: t = d[x] / (d[x] - d[y]); new[e] = len(U); U.append(u[x] + (u[y] - u[x]) * t); W.append(w[x] + (w[y] - w[x]) * t)
                p.append(new[e])
        if len(p) >= 3 and any(d[q] > 0 for q in p if q < len(d)): out += [p] if len(p) <= 4 else [p[:4], [p[0], *p[3:]]]
    return compact(np.array(U), out, np.array(W))

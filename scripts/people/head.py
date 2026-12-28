# Face and hair: colours painted by place on the head, hair as locks that follow it. Shared by the look and the export.
from dress import *
from mathutils.bvhtree import BVHTree
def noise(p, f, s=0):
    q = p * f + s * 17.3; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); out = 0
    for a in range(8):
        o = np.array([a & 1, a >> 1 & 1, a >> 2 & 1]); h = np.sin((i + o) @ [127.1, 311.7, 74.7]) * 43758.5453; out = out + (h - np.floor(h)) * np.prod(np.where(o, t, 1 - t), -1)
    return out
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def landmarks(V, F, G):
    c = lambda g: V[np.unique(np.concatenate([a for a, q in zip(F, G) if q == g]))].mean(0); body = np.unique(np.concatenate([a for a, q in zip(F, G) if q == 'body'])); H = V[body]; e = c('joint-l-eye')
    eb = V[np.unique(np.concatenate([a for a, q in zip(F, G) if q == 'helper-l-eye']))]; g = lambda n: V[np.unique(np.concatenate([a for a, q in zip(F, G) if q == n]))][:, 1]; m = np.array([0, (g('helper-upper-teeth').min() + g('helper-lower-teeth').max()) / 2, 0]); f = H[(np.abs(H[:, 0]) < 0.012)]; near = f[(f[:, 1] < e[1] - 0.01) & (f[:, 1] > m[1] + 0.012)]; tip = near[near[:, 2].argmax()]
    lip = f[np.abs(f[:, 1] - m[1]) < 0.02]; return dict(eye=e, ball=np.ptp(eb[:, 0]) / 2, tip=tip, mouth=np.array([0, m[1], lip[:, 2].max()]), top=H[:, 1].max(), crown=c('joint-head-2'), chin=None)
def paint(P, L, o, inside=None):
    """P: points of the skin, L: landmarks, o: dict(skin, lips, hair, stubble, age) in sRGB -> colours, sRGB"""
    skin = np.array(o['skin']); x = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]; e, m, t = L['eye'], L['mouth'], L['tip']; C = np.tile(skin, (len(P), 1)); front = st(m[2] - 0.06, m[2] - 0.02, z) * (y > m[1] - 0.08)
    def mix(c, a): nonlocal C; a = np.clip(a, 0, 1)[:, None]; C = C * (1 - a) + np.array(c) * a
    C *= (0.93 + 0.1 * noise(P, 60) + 0.05 * noise(P, 300, 3))[:, None]
    red = skin * [1.08, 0.74, 0.68]; g = lambda cx, cy, r: np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / r ** 2))
    mix(red, front * (0.2 * g(0.036, (t[1] + m[1]) / 2 + 0.012, 0.02) + 0.25 * g(0, t[1], 0.013))); mix(skin * [0.72, 0.62, 0.62], front * 0.42 * g(e[0], e[1] - 0.004, 0.017))
    # brows: short strokes along an arch
    u = (x - e[0] - 0.003) / 0.0185; arch = e[1] + 0.0215 - 0.0022 * (u - 0.3) ** 2 + 0.0007 * u; th = 0.0042 * o.get('brow', 1) * np.clip(1.0 - 0.5 * np.maximum(u, -0.4), 0.22, 1.1) * st(1.15, 0.85, np.abs(u)); h = noise(np.c_[P[:, 0] * 1.0, (y - 0.7 * x * np.sign(1)) * 0.35, z * 0], 900, 5); mix(o['hair'], front * (1 - st(0.55, 1.15, np.abs(y - arch) / np.maximum(th, 1e-5))) * (0.4 + 0.45 * h) * (th > 0))
    if inside is not None: mix(np.array(o['hair']) * 0.8, st(-0.004, 0.005, inside + 0.010 * (noise(P * [1, 0.4, 0.6], 900, 4) - 0.5)) * 0.96)
    # lips
    v = y - m[1] + 0.0022 - 3.2 * x ** 2; k = np.clip(1 - (x / 0.0265) ** 2, 0, 1) ** 0.6; up = 0.0072 * k * (1 - 0.18 * np.exp(-(x / 0.004) ** 2)); lo = 0.0098 * k; a = np.where(v > 0, 1 - st(0.75, 1.1, v / np.maximum(up, 1e-5)), 1 - st(0.75, 1.1, -v / np.maximum(lo, 1e-5))) * (x < 0.0265) * (z > m[2] - 0.022); mix(o['lips'], 0.62 * a); mix(np.array(o['lips']) * 0.35, (np.abs(v) < 0.0009) * (x < 0.024) * (z > m[2] - 0.022) * 0.4)
    if o.get('moustache'): mw = (0.030 - x) / 0.030; b = st(0.0, 0.25, mw) * st(m[1] + 0.0035 - 5 * x ** 2, m[1] + 0.008 - 5 * x ** 2, y) * st(m[1] + 0.0205 - 7 * x ** 2, m[1] + 0.0155 - 7 * x ** 2, y) * (z > m[2] - 0.03); mix(np.array(o['hair']) * (0.75 + 0.5 * noise(P * [1, 0.35, 1], 1300, 8))[:, None] if False else o['hair'], b * o['moustache'] * (0.65 + 0.45 * noise(P * [1, 0.35, 1], 1300, 8)))
    if o.get('stubble'): b = st(t[1] + 0.012 - 0.35 * np.clip(0.055 - x, 0, 0.055), t[1] - 0.026 - 0.1 * np.clip(0.055 - x, 0, 0.055), y) * st(m[1] - 0.085, m[1] - 0.05, y) * st(m[2] - 0.115, m[2] - 0.075, z) * (1 - a) * np.where((x > 0.032) & (y > m[1] + 0.012), st(0.075, 0.055, z * 0 + x), 1); mix(np.array(o['hair']) * 0.8 + 0.06, b * o['stubble'] * (0.5 + 0.6 * noise(P, 1100, 9)))
    q = np.linalg.norm(np.c_[x, y, z] - e, axis=1); lid = (1 - st(L['ball'] + 0.0002, L['ball'] + 0.0016, q)) * front; mix(np.array(o['hair']) * 0.4, lid * np.where(y > e[1], 0.95, 0.45)); return np.clip(C, 0, 1)
def eyecolor(P, c, r, iris): # c: the ball's middle, r: its radius
    d = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1] ) / r; f = P[:, 2] > c[2]; C = np.tile([0.80, 0.77, 0.74], (len(P), 1)) * (1 - 0.25 * st(0.5, 1, d))[:, None]
    C = np.where((f & (d < 0.50))[:, None], np.array(iris) * (0.65 + 0.7 * noise(P, 1500, 2))[:, None], C); C = np.where((f & (d < 0.53) & (d > 0.45))[:, None], np.array(iris) * 0.35, C); C = np.where((f & (d < 0.21))[:, None], 0.015, C); g = np.hypot(P[:, 0] - c[0] + 0.0022, P[:, 1] - c[1] - 0.0028) / r; return np.where((f & (g < 0.10))[:, None], 1.0, C)
def ribbon(path, N, width, cup=0.25):
    """a lock: a strip along path, N its outward side, cupped in cross-section -> V, F"""
    n = len(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; S = np.cross(T, N); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-12; t = np.linspace(0, 1, n); w = width * np.clip(np.minimum(0.55 + 3 * t, 1.0) * (1 - t ** 5 * 0.85), 0.05, 1)
    V = np.concatenate([path + S * (w * s)[:, None] - N * (abs(s) * w * cup)[:, None] for s in (-1, 0, 1)]); F = []
    for i in range(n - 1):
        for c in (0, 1): F.append([c * n + i, (c + 1) * n + i, (c + 1) * n + i + 1, c * n + i + 1])
    return V, F

from head import *
def hairline(P, L, who):
    """how far inside the hairline a point of the skull is, m (negative outside)"""
    e = L['eye']; x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2] - e[2]; man = who == 'man'
    face = (y - e[1] - (0.064 if man else 0.058)) + 0.10 * st(0.03, 0.055, x) * 0.15 - z * 0 # above the forehead
    temple = -z - 0.062 + 0.35 * np.clip(y - e[1], -0.03, 0.06) # behind the temples
    if man: temple = np.where((z < -0.066) & (z > -0.083) & (y > e[1] - 0.03), 0.004, temple) # sideburns
    ear = np.maximum(0.021 - np.hypot((z + 0.103) / 1.0, (y - e[1] + 0.020) / 1.7), 0) # no hair on the ear
    nape = y - (e[1] - (0.082 if man else 0.095)) + 0.25 * (z + 0.16)
    low = np.where(y < e[1] + 0.012, -z - 0.126 - 0.3 * np.clip(e[1] - y, 0, 0.1), 1.0); low = np.where(man & (z > -0.077) & (y > e[1] - 0.028), 1.0, low) # behind the ears, no strips down the neck
    return np.minimum(np.minimum(np.maximum(face, temple), nape), low) - ear * 3 - np.where((x > 0.071) & (np.abs(z + 0.105) < 0.03) & (y < e[1] + 0.02) & (y > e[1] - 0.065), 0.05, 0)
def cap(u, f, w, L, who, seed=0):
    """the hair as one mass over the skull: thicker on top, combed ridges -> V, F, w, tone"""
    ins = hairline(u, L, who); v, ff, ww = clip(u, f, w, lambda p: hairline(p, L, who) - 0.001); n = normals(v, ff); ins = hairline(v, L, who); e = L['eye']; top = st(e[1] + 0.03, e[1] + 0.105, v[:, 1]); edge = st(0, 0.022, ins)
    if who == 'man': q = np.c_[v[:, 0] * 260 + 25 * v[:, 2], v[:, 1] * 60 * (1 - top), v[:, 2] * 38]; h = edge * (0.0025 + 0.019 * top + 0.007 * top * st(-0.10, 0.02, v[:, 2] - e[2]))
    else: part = st(0.0, 0.016, np.abs(v[:, 0] - 0.012)); q = np.c_[v[:, 2] * 250, v[:, 1] * 45, v[:, 0] * 45]; h = edge * (0.011 + 0.011 * top) * (0.35 + 0.65 * part)
    r = noise(q, 1, seed) * 0.6 + noise(q * [2.3, 1.4, 1.4], 1, seed + 3) * 0.4; return v + n * (h * (0.72 + 0.5 * r) + 0.0004)[:, None], ff, ww, 0.55 + 0.85 * r

def tail(L, w_head, seed=3):
    """a ponytail from the back of the head, ridged like combed hair -> V, F, w, tone"""
    e = L['eye']; n, m = 26, 22; V, F, T = [], [], []
    for i in range(n):
        t = i / (n - 1); c = np.array([0.004 * np.sin(5 * t), e[1] + 0.012 - 0.27 * t ** 1.1, e[2] - 0.198 - 0.052 * np.sin(np.pi * min(1, t * 1.35)) ** 0.8 + 0.022 * t]); r = 0.010 + 0.024 * np.sin(np.pi * min(1, 0.08 + t * 0.92)) ** 0.7; r *= 1 if i else 0.4; r = max(r, 0.002)
        for j in range(m): a = 2 * np.pi * j / m; k = noise(np.array([[j * 1.7 % (m * 1.7), t * 2.0, 0]]), 1, seed)[0]; V.append(c + np.array([np.cos(a) * r, 0, np.sin(a) * r * 0.75]) * (0.8 + 0.4 * k)); T.append(0.6 + 0.75 * k)
    for i in range(n - 1):
        for j in range(m): F.append([i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j])
    return np.array(V), F, np.tile(w_head, (len(V), 1)), np.array(T)

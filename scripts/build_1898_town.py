# What stands and goes about in the town of 1898 beyond its houses -> data/baku1898_town.json. Places come out of the plan's
# plots and streets (data/baku1898.json, baku1898_ground.png), so nothing is in a wall, the sea, the Old City or the
# embankment's own traffic; what and how many there are is ours, after photographs of the 1890s. Run after mend_1898_shore.py:
#   uv run --with pillow --with numpy --with scipy --with opencv-python-headless python scripts/build_1898_town.py
import json, re
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = Path(__file__).resolve().parents[1]
doc = json.loads((ROOT / 'data/baku1898.json').read_text())
X0, Z0, X1, Z1 = -2300, -1800, 3950, 2600 # a metre a cell
W, H = X1 - X0, Z1 - Z0
rng = np.random.default_rng(1898)
pts = lambda q: np.round((np.array(q, float).reshape(-1, 2) - [X0, Z0]) * 16).astype(np.int32)
def fill(polys, wide=0):
    m = np.zeros((H, W), np.uint8)
    for q in polys: cv2.fillPoly(m, [pts(q)], 1, shift=4)
    return m > 0
def lines(L, w):
    m = np.zeros((H, W), np.uint8)
    for q in L: cv2.polylines(m, [pts(q)], False, 1, w, shift=4)
    return m > 0
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
grow = lambda m, r: cv2.dilate(m.astype(np.uint8), disc(r)) > 0
house = fill([h[1] for h in doc['houses']]); wall = lines(doc['walls'], 1); solid = house | wall
g = np.asarray(Image.open(ROOT / 'data/baku1898_ground.png').convert('RGB')); bx = doc['box']
jj, ii = np.mgrid[0:H, 0:W]
px = np.clip(((ii + .5 + X0 - bx[0]) / (bx[2] - bx[0]) * g.shape[1]).astype(int), 0, g.shape[1] - 1); py = np.clip(((jj + .5 + Z0 - bx[1]) / (bx[3] - bx[1]) * g.shape[0]).astype(int), 0, g.shape[0] - 1)
sea = (g[py, px, 0] > 100) | fill([doc['coast']]); green = g[py, px, 1] > 127
ring = json.loads('[' + re.search(r'const OLD_CITY = \[(.*?)\]\n', (ROOT / 'src/gbaCore.mjs').read_text(), re.S).group(1) + ']')
way = json.loads(re.search(r'export const WAY = (\[\[.*?\]\])', (ROOT / 'src/embankment1898Core.mjs').read_text(), re.S).group(1))
old = grow(fill([np.ravel(ring)]), 6); quay = lines([np.ravel(way)], 37)
KX = np.cos(np.radians(40.375)) * 111320
church = np.hypot(ii + X0 - (49.83198 - 49.85) * KX, jj + Z0 + (40.36959 - 40.375) * 110540) < 34
closed = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_CLOSE, disc(2))
block = ndi.binary_fill_holes(closed) # a plot with its yard; gaps wider than 4 m keep it open
yard = block & ~grow(solid, 1)
town = grow(block, 16) & ~block
no = grow(sea, 3) | old | quay | church
place = lambda i, j: (round(float(i) + X0 + .5, 1), round(float(j) + Z0 + .5, 1))

hard = ndi.binary_dilation(house | wall)
def tidy(c, closed): # corners are cut a little and the pixels' stairs go, but never into a wall
    for width, eps in ((5, .5), (3, .3), (1, .1)):
        d = ndi.uniform_filter1d(c, width, axis=0, mode='wrap' if closed else 'nearest')
        q = cv2.approxPolyDP(d.astype(np.float32)[:, None], eps, closed)[:, 0]
        r = np.vstack([q, q[:1]]) if closed else q
        if len(r) < 2: continue
        t = np.vstack([np.linspace(a, b, max(2, int(np.hypot(*(b - a)) * 2))) for a, b in zip(r, r[1:])])
        if not (hard | sea | old)[np.clip(t[:, 1].round().astype(int), 0, H - 1), np.clip(t[:, 0].round().astype(int), 0, W - 1)].any(): return q, np.hypot(*np.diff(r, axis=0).T).sum()
    return None, 0
def loops(r, least, most): # rings round the blocks, r metres off: whoever goes along one meets no wall. Where the
    # outline runs out of town it is cut into stretches, gone along there and back
    m = (grow(block | solid, r) | no).astype(np.uint8)
    m[[0, -1]] = m[:, [0, -1]] = 1
    cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); rings, ways = [], []
    def flat(q): # in decimetres, each point from the one before
        d = np.round((q + [X0 + .5, Z0 + .5]) * 10).astype(int); return np.diff(d, axis=0, prepend=[[0, 0]]).ravel().tolist()
    for c in cs:
        c = c[:, 0, :].astype(float)
        if len(c) < least: continue
        good = town[c[:, 1].astype(int), c[:, 0].astype(int)] & (c[:, 0] > 3) & (c[:, 1] > 3) & (c[:, 0] < W - 4) & (c[:, 1] < H - 4)
        if good.all() and len(c) < 3 * most:
            q, l = tidy(c, True)
            if q is not None and l >= least: rings.append(flat(q)); continue
        if good.all(): runs = [(0, len(c))]
        else:
            k = int(np.argmin(good)); c, good = np.roll(c, -k, 0), np.roll(good, -k); e = np.flatnonzero(np.diff(np.r_[0, good.astype(int), 0])); runs = list(zip(e[::2], e[1::2]))
        for a, b in runs:
            n = max(1, round((b - a) / most))
            for t in range(n):
                q, l = tidy(c[a + (b - a) * t // n:a + (b - a) * (t + 1) // n], False)
                if q is not None and l >= least: ways.append(flat(q))
    return rings, ways
(walks, strolls), (drives, there) = loops(2, 45, 220), loops(3, 90, 330)

def pick(mask, gap, n=10 ** 9): # points of a mask at least gap apart, in a random order
    j, i = np.nonzero(mask); o = rng.permutation(len(i)); taken = np.zeros((H, W), bool); out = []; r = int(gap)
    for k in o:
        if taken[j[k], i[k]]: continue
        out.append((i[k], j[k])); taken[max(0, j[k] - r):j[k] + r + 1, max(0, i[k] - r):i[k] + r + 1] = True
        if len(out) >= n: break
    return out
room = cv2.distanceTransform((~solid & ~no).astype(np.uint8), cv2.DIST_L2, 5)
# street lamps along the pavements of the town proper, west of the railway
street = town & ~no & (room > 1) & (room < 2.2) & (ii + X0 < 700)
lamps = [place(*p) for p in pick(street, 27)]
# the refineries' quarter, laid out in squares north-east of the bay: iron tanks and stills in the yards, brick chimneys
black = (ii + X0 > 1150) & (jj + Z0 < 0)
tanks, stacks, used = [], [], np.zeros((H, W), bool)
for r in (9, 7, 5):
    for i, j in pick(yard & black & (room > r + 1.5), 2 * r + 5, {9: 60, 7: 130, 5: 260}[r]):
        if used[max(0, j - r - 2):j + r + 3, max(0, i - r - 2):i + r + 3].any(): continue
        used[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1] = True; tanks.append([*place(i, j), r])
for i, j in pick(yard & black & (room > 2.5) & ~grow(used, 3), 55, 150): stacks.append([*place(i, j), int(rng.integers(17, 34))]); used[j - 3:j + 4, i - 3:i + 4] = True
free = yard & ~no & ~grow(used, 2)
trees = [[*place(*p), 0] for p in pick(free & ~black & (room > 2.6), 13, 2600)] + [[*place(*p), 0] for p in pick(free & black & (room > 2.6), 45, 160)]
# gardens: only the small ones near the houses; the wide green on the sheet's edges was planned, or burial ground
lab, n = ndi.label(ndi.binary_closing(green, iterations=6)); area = ndi.sum(green, lab, range(1, n + 1)); near = ndi.minimum(cv2.distanceTransform((~house).astype(np.uint8), cv2.DIST_L2, 5), lab, range(1, n + 1))
park = green & np.isin(lab, [k + 1 for k in range(n) if 300 < area[k] < 130000 and near[k] < 40]) & ~grow(solid, 3) & ~no
trees += [[*place(*p), 1] for p in pick(park, 6, 1700)]
stands = np.zeros((H, W), bool)
for x, z, _ in trees: stands[int(z - Z0), int(x - X0)] = True
free &= ~grow(stands, 2)
# in the yards: 0 a well, 1 a woodpile, 2 an oven, 3 washing on a line, 4 a cart with its shafts down, 5 barrels, 6 a vine on posts
props = [[*place(*p), int(rng.choice(7, p=[.12, .15, .13, .2, .12, .16, .12])), int(rng.integers(0, 360))] for p in pick(free & (room > 2.4), 16, 2400)]

# on the houses: enclosed timber balconies over the street, awnings over shops, chimneys on the roofs. [house, x, z, angle out, (width)]
balconies, awnings, chimneys = [], [], []; L = np.array(lamps)
at = lambda m, x, z: bool(m[min(H - 1, max(0, int(z - Z0))), min(W - 1, max(0, int(x - X0)))])
for k, (st, q) in enumerate(doc['houses']):
    P = np.array(q).reshape(-1, 2); n = len(P); c = P.mean(0)
    if at(church, *c): continue
    s = np.sign(sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(n)))
    done = False
    for i in np.argsort([-np.hypot(*(P[(i + 1) % n] - P[i])) for i in range(n)]):
        a, b = P[i], P[(i + 1) % n]; l = np.hypot(*(b - a))
        if l < 5: break
        o = np.array([b[1] - a[1], a[0] - b[0]]) / l * s; m = (a + b) / 2
        if not all(at(town, *(m + o * d)) and not at(solid, *(m + o * d)) for d in (2, 4)) or at(no, *(m + o * 2)) or np.hypot(*(L - m - o).T).min() < 4: continue
        turn = int(round(np.degrees(np.arctan2(o[0], o[1])))) % 360
        if st >= 2 and not done and rng.random() < .42: balconies.append([k, round(float(m[0]), 1), round(float(m[1]), 1), turn, round(min(float(l) * .5, float(rng.uniform(2.6, 5.5))), 1)]); done = True
        elif st >= 1 and m[0] < 500 and rng.random() < .16: awnings.append([k, round(float(m[0]), 1), round(float(m[1]), 1), turn, round(min(float(l) - 1, float(rng.uniform(2.6, 4.2))), 1)])
    if st and rng.random() < .75:
        e = P[int(rng.integers(n))]; v = c - e; p = e + v * min(.5, 1.3 / max(np.hypot(*v), .1))
        if at(house, *p): chimneys.append([k, round(float(p[0]), 1), round(float(p[1]), 1)])

out = dict(walks=walks, strolls=strolls, drives=drives, there=there, lamps=lamps, trees=trees, tanks=tanks, stacks=stacks, props=props, balconies=balconies, awnings=awnings, chimneys=chimneys)
(ROOT / 'data/baku1898_town.json').write_text(json.dumps(out, separators=(',', ':')))
# the streets for the ground's colour: wherever people go between the plots (blue, half; the tram's line stays full)
s = np.zeros((g.shape[0], g.shape[1])); sx, sz = (bx[2] - bx[0]) / g.shape[1], (bx[3] - bx[1]) / g.shape[0]
way_ = ndi.gaussian_filter((town & ~sea).astype(np.float32), 1.2)
gj, gi = np.mgrid[0:g.shape[0], 0:g.shape[1]]
s = ndi.map_coordinates(way_, [bx[1] + (gj + .5) * sz - Z0, bx[0] + (gi + .5) * sx - X0], order=1, cval=0)
new = g.copy(); new[:, :, 2] = np.maximum(g[:, :, 2], (s * 127).astype(np.uint8)); Image.fromarray(new).save(ROOT / 'data/baku1898_ground.png', optimize=True)
print({k: len(v) for k, v in out.items()}, (ROOT / 'data/baku1898_town.json').stat().st_size // 1024, 'KB; ground', (ROOT / 'data/baku1898_ground.png').stat().st_size // 1024, 'KB')

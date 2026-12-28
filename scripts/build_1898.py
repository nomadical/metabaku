# Baku in 1898, read off a printed plan: data/baku1898.json and data/baku1898_ground.png.
#   uv run --with pillow --with numpy --with scipy --with opencv-python-headless --with shapely \
#     python scripts/build_1898.py <plan-1898 warped to EPSG:3857 over BBOX, webp/png/jpg>
# Source: "План существующего и проектированного расположения губернского города Баку", 1898-1900, Col. N. von der
# Nonne, https://commons.wikimedia.org/wiki/File:Map_of_Baku_in_1898.jpg (public domain), laid on today's streets by
# matching them (good to about 30 m). Its legend: pink = built-up plot, pale orange = empty plot, strong orange = plot
# set aside for a public building, grey = parts of buildings to be cut back for new street lines (so standing), yellow =
# jetties and timber buildings, green = gardens and burial grounds, existing AND planned, pale blue = sea.
# Only pink and grey are drawn as houses. What the plan does not say, and is ours: how a plot is divided into houses,
# how deep they are, and how many storeys they have.
import json, math, sys
from pathlib import Path
import cv2
import numpy as np
from scipy import ndimage as ndi
from shapely import voronoi_polygons
from shapely.geometry import LineString, MultiPoint, Polygon
from shapely.ops import unary_union
from shapely.prepared import prep
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parents[1]
W, E, S, N = 49.79, 49.93, 40.335, 40.41 # the warped sheet's corners
LON0, LAT0 = 49.85, 40.375                # the page's own projection (index.html)
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110540
merc = lambda la: math.log(math.tan(math.pi / 4 + math.radians(la) / 2))

im = Image.open(sys.argv[1]).convert('RGBA')
A = np.asarray(im); H_, W_ = A.shape[:2]
rgb, sheet = A[..., :3].copy(), A[..., 3] > 128
rgb[~sheet] = 255
def to_xz(px, py): # pixel -> metres on the page
    lon = W + px / W_ * (E - W); m = merc(N) - py / H_ * (merc(N) - merc(S))
    lat = np.degrees(2 * np.arctan(np.exp(m)) - math.pi / 2)
    return (lon - LON0) * KX, -(lat - LAT0) * KY
MPP = (E - W) * KX / W_
print('metres a pixel', round(MPP, 2))

# colours to classes; ink (labels, contours, plot lines) takes the class of the nearest paper
hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV).astype(int); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
r, g, b = (rgb[..., i].astype(int) for i in range(3))
STREET, BUILT, EMPTY, SET, GREY, JETTY, GREEN, SEA = range(8)
cls = np.full(h.shape, -1, np.int8)
pale = v > 170
cls[pale & (s < 22)] = STREET
cls[pale & (s >= 28) & ((h < 12) | (h > 170))] = BUILT # the south's pink is browner
cls[pale & (s >= 28) & (h >= 12) & (h < 21)] = EMPTY
cls[pale & (s >= 170) & (h >= 9) & (h < 21)] = SET
cls[pale & (s >= 28) & (h >= 22) & (h < 32)] = JETTY
cls[pale & (s >= 28) & (h >= 34) & (h < 78)] = GREEN
cls[pale & (s >= 20) & (h >= 78) & (h < 110)] = SEA
cls[(v > 140) & (v <= 205) & (s < 40) & (abs(r - b) < 32)] = GREY
# lone specks are ink edges: a pixel must agree with most of its 3x3
keep = np.zeros_like(cls, bool)
for k in range(8): keep |= (cls == k) & (ndi.uniform_filter((cls == k).astype(np.float32), 3) > 0.6)
cls[~keep] = -1
idx = ndi.distance_transform_edt(cls < 0, return_distances=False, return_indices=True)
cls = cls[tuple(idx)]
def clean(m, r=2, small=120):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
    m = cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, k), cv2.MORPH_OPEN, k)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4)
    return np.isin(lab, [i for i in range(1, n) if st[i, 4] * MPP * MPP >= small])

def polys(m, eps=1.3, small=120, x0=0, y0=0):
    out = []
    cs, hier = cv2.findContours(m.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    if hier is None: return out
    ring = lambda c: np.stack(to_xz(*cv2.approxPolyDP(c, eps, True)[:, 0].T.astype(float) + np.array([[x0], [y0]])), 1)
    for i, c in enumerate(cs):
        if hier[0][i][3] >= 0 or len(c) < 8: continue
        R = ring(c)
        if len(R) < 3: continue
        holes, j = [], hier[0][i][2]
        while j >= 0:
            if cv2.contourArea(cs[j]) * MPP * MPP > small and len(q := ring(cs[j])) >= 3: holes.append(q)
            j = hier[0][j][0]
        p = Polygon(R, holes).buffer(0)
        for q in getattr(p, 'geoms', [p]):
            if q.area >= small: out.append(q)
    return out

# the sea: the plan's blue, joined to everything seaward of it (the sheet stops a few hundred metres out)
sea = clean(cls == SEA, 4, 40000)
# jetties cut the shallows into strips and stand over water: they count as sea for the shoreline
# (their yellow is faint: whatever light paper stands in the blue; ink there is only depth lines and lettering)
gulf = cv2.morphologyEx(sea.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
light = (v > 165) & ~((h >= 70) & (h < 115) & (s >= 14))
jetty = clean(((v > 170) & (s >= 24) & (h >= 20) & (h < 40)) | (light & gulf), 1, 90)
near_sea = ndi.binary_dilation(sea, iterations=12)
lab, n = ndi.label(jetty); touch = np.unique(lab[near_sea & jetty]); jetty = np.isin(lab, touch[touch > 0])
shore = ndi.binary_closing(sea | jetty, iterations=5)
# the horse tram, printed as a thin red line down the middle of the streets
red = (r > 185) & (g < 120) & (b < 120) & (s > 110)
lab, n = ndi.label(ndi.binary_dilation(red, iterations=3)); size = ndi.sum(red, lab, range(1, n + 1))
red &= np.isin(lab, [i + 1 for i, z in enumerate(size) if z > 400])
# The blocks: cut out by the streets, not by their own tint, which has pale patches and runs into the street names and
# the tram's red. Every pixel is street paper, tinted paper or ink; ink goes to the nearer of the two
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
grey = cv2.morphologyEx((cls == GREY).astype(np.uint8), cv2.MORPH_OPEN, disc(3)) > 0
tram = ndi.binary_dilation(red, iterations=2)
white, tint = (v > 185) & (s < 30) & ~grey, ((v > 150) & (s >= 36) & ~tram) | grey
white |= tram
paper = white.copy()
white = cv2.morphologyEx(white.astype(np.uint8), cv2.MORPH_CLOSE, disc(3)) > 0 # over the letters of a street's name
tint &= ~white
idx = ndi.distance_transform_edt(~(white | tint), return_distances=False, return_indices=True)
land = tint[tuple(idx)] & sheet & ~ndi.binary_dilation(shore, iterations=2)
# where lettering or a contour line crosses a street a thin bridge joins two blocks: shrink every block to its core,
# tell the cores apart, and let each grow back over its own paper
core, n = ndi.label(cv2.erode(land.astype(np.uint8), disc(6)))
far, idx = ndi.distance_transform_edt(core == 0, return_indices=True)
lab = np.where(land & (far <= 12), core[tuple(idx)], 0)
is_built = ((cls == BUILT) | grey).astype(np.float32)
tone = ndi.uniform_filter(is_built, 21) > 0.5 # a block built on in part is split where its tint changes
share = ndi.mean(is_built, lab, range(1, n + 1))
masks, built = [], np.zeros(land.shape, bool)
for i, sl in enumerate(ndi.find_objects(lab, n)):
    if sl is None or share[i] < 0.12: continue
    y0, x0 = max(0, sl[0].start - 4), max(0, sl[1].start - 4); win = (slice(y0, sl[0].stop + 4), slice(x0, sl[1].stop + 4))
    m = ndi.binary_fill_holes(lab[win] == i + 1)
    if share[i] < 0.6: m &= tone[win]
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, disc(3))
    if m.sum() * MPP * MPP < 150: continue
    masks.append((m, x0, y0)); built[win] |= m > 0

# plots were laid out with a ruler: straight sides, and those near the block's own two directions brought onto them
def ruled(p):
    p = p.buffer(2, join_style=2).buffer(-5, join_style=2).buffer(3, join_style=2)
    out = []
    for q in getattr(p, 'geoms', [p]):
        if q.is_empty: continue
        box = q.minimum_rotated_rectangle
        if q.area > 0.84 * box.area: out.append(box); continue
        R = np.array(Polygon(q.exterior).simplify(5).exterior.coords)[:-1]
        if len(R) < 4: out.append(Polygon(R)); continue
        d = np.roll(R, -1, 0) - R; l = np.hypot(*d.T); t = np.arctan2(d[:, 1], d[:, 0])
        axis = np.angle(np.sum(l ** 2 * np.exp(4j * t))) / 4 # the direction most of its outline keeps, modulo 90 degrees
        k = np.round((t - axis) / (math.pi / 2)); near = np.abs(t - axis - k * math.pi / 2) < math.radians(20)
        t = np.where(near, axis + k * math.pi / 2, t); m = R + d / 2; V = []
        for i in range(len(R)): # each corner where its two straightened sides meet
            j = i - 1; u, w = (np.array([math.cos(t[z]), math.sin(t[z])]) for z in (j, i)); c = u[0] * w[1] - u[1] * w[0]
            if abs(c) < 0.3: V.append(R[i]); continue
            e = m[i] - m[j]; x = m[j] + u * (e[0] * w[1] - e[1] * w[0]) / c
            V.append(x if np.hypot(*(x - R[i])) < 14 else R[i])
        g = Polygon(V)
        out.append(g if g.is_valid and abs(g.area / q.area - 1) < 0.2 else Polygon(q.exterior).simplify(3))
    return unary_union(out) if out else p
green = clean(cls == GREEN, 2, 400) & ~shore

old = json.load(open(ROOT / 'data/city_detail.json'))['oldCity']
OLD = Polygon([((lo - LON0) * KX, -(la - LAT0) * KY) for lo, la in old]).buffer(6)
blocks = [q for m, x0, y0 in masks for p in polys(m, 1.3, 120, x0, y0) for q in (lambda d: getattr(d, 'geoms', [d]))(ruled(p).difference(OLD)) if q.area > 120]
rng = np.random.default_rng(1898)
CENTRE = ((49.8367 - LON0) * KX, -(40.3708 - LAT0) * KY) # the Parapet

houses, walls, yards = [], [], 0
for B in blocks:
    B = B.buffer(-0.4)
    for P in getattr(B, 'geoms', [B]):
        if P.is_empty or P.area < 60 or P.buffer(-3.5).is_empty: continue # nothing under 7 m deep: ink
        d = math.hypot(P.centroid.x - CENTRE[0], P.centroid.y - CENTRE[1])
        yard = P.buffer(-11, join_style=2)
        yard = unary_union([y for y in getattr(yard, 'geoms', [yard]) if y.area > 90]) if not yard.is_empty else yard
        body = P.difference(yard) if not yard.is_empty else P
        yards += not yard.is_empty
        # photographs show the yards crowded: low sheds along the back walls, and walls between neighbours. Ours, all of it
        for y in ([] if yard.is_empty else getattr(yard, 'geoms', [yard])):
            strip, ln, at, pts = y.difference(y.buffer(-4.5, join_style=2)), y.buffer(-2, join_style=2), 0, []
            if ln.is_empty: continue
            ln = max(getattr(ln, 'geoms', [ln]), key=lambda q: q.area).exterior
            while at < ln.length: pts.append(ln.interpolate(at)); at += rng.uniform(8, 15)
            for c in (voronoi_polygons(MultiPoint(pts), extend_to=y).geoms if len(pts) > 2 else []):
                if rng.random() < 0.5: continue
                q = c.intersection(strip)
                for h_ in getattr(q, 'geoms', [q]):
                    if h_.geom_type == 'Polygon' and h_.area > 18 and not h_.interiors: houses.append([0, [round(c_, 1) for xy in list(h_.simplify(0.5).exterior.coords)[:-1] for c_ in xy]])
            box = np.array(y.minimum_rotated_rectangle.exterior.coords)[:4]
            if np.hypot(*(box[1] - box[0])) < np.hypot(*(box[2] - box[1])): box = np.roll(box, -1, 0)
            a, b, c, e = box; along = np.hypot(*(b - a)); cuts = [(a + (b - a) * t / along, e + (c - e) * t / along) for t in np.arange(rng.uniform(14, 22), along - 8, rng.uniform(17, 25))]
            if np.hypot(*(c - b)) > 34: cuts.append(((a + e) / 2, (b + c) / 2))
            for u, w in cuts:
                g = LineString([u, w]).intersection(y)
                walls += [[round(k, 1) for xy in q.coords for k in xy] for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > 5]
        # fronts of 11 to 22 m along the street, each house reaching back to the yard
        L, at, pts = P.exterior.length, rng.uniform(0, 8), []
        mid = P.buffer(-4, join_style=2)
        line = (max(getattr(mid, 'geoms', [mid]), key=lambda q: q.area) if not mid.is_empty else P).exterior
        for ln in [line, *P.interiors]:
            at = rng.uniform(0, 8)
            while at < ln.length: pts.append(ln.interpolate(at)); at += rng.uniform(11, 22)
        cells = voronoi_polygons(MultiPoint(pts), extend_to=P).geoms if len(pts) > 2 else [P]
        pb = prep(body)
        for c in cells:
            if not pb.intersects(c): continue
            q = c.intersection(body)
            for h_ in getattr(q, 'geoms', [q]):
                if h_.geom_type != 'Polygon' or h_.area < 25: continue
                h_ = h_.simplify(0.5)
                if h_.interiors: h_ = Polygon(h_.exterior)
                # a guess after photographs of the 1890s: one storey and two, a few of three about the Parapet
                p3, p2 = max(0, 0.12 - d / 7000), max(0.1, 0.55 - d / 3500)
                u = rng.random(); st = 3 if u < p3 else 2 if u < p3 + p2 else 1
                houses.append([st, [round(c_, 1) for xy in list(h_.exterior.coords)[:-1] for c_ in xy]])

flat = lambda R: [round(c, 1) for xy in list(R.coords)[:-1] for c in xy]
coast = max(polys(shore, 1.6), key=lambda p: p.area).simplify(4)
jetties = []
for p in polys(jetty, 1.0, 60):
    box = p.minimum_rotated_rectangle # a plain pier is one straight deck; those with heads and arms keep their outline
    jetties.append(box if p.area > 0.55 * box.area else p.simplify(2))

# what the ground is, for the shader: R sea, G garden, B street or square (half: white paper inside the town) and the horse tram (full), 3 m a texel
X0, Z0, X1, Z1 = -4300, -1800, 4400, 3500
step = 3.0; gw, gh = int((X1 - X0) / step), int((Z1 - Z0) / step)
gx, gz = np.meshgrid(X0 + (np.arange(gw) + .5) * step, Z0 + (np.arange(gh) + .5) * step)
lon, lat = gx / KX + LON0, -gz / KY + LAT0
px = (lon - W) / (E - W) * W_; py = (merc(N) - np.log(np.tan(np.pi / 4 + np.radians(lat) / 2))) / (merc(N) - merc(S)) * H_
take = lambda m: ndi.map_coordinates(ndi.gaussian_filter(m.astype(np.float32), .8), [py, px], order=1, cval=0)
town = ndi.binary_dilation(built, iterations=14)
# seaward of the sheet is sea too: every texel south or east of the coast that the sheet doesn't show as land
seaT = take(shore)
rail = np.clip(take(red) * 3, 0, 1)
png = np.stack([seaT, take(green), np.maximum(take((cls == STREET) & sheet & town) * .5, rail)], -1)
Image.fromarray((np.clip(png, 0, 1) * 255).astype(np.uint8), 'RGB').save(ROOT / 'data/baku1898_ground.png', optimize=True)

# on the embankment, Michon's photograph of 1898 (src/photo1898.mjs) shows two storeys, then low houses under the Maiden Tower
for h_ in houses:
    if h_[0]:
        dx, dz = np.mean(h_[1][::2]) + 1222, np.mean(h_[1][1::2]) - 1223
        along = 0.52 * dx - 0.85 * dz
        if -30 < along < 190 and -24 < 0.85 * dx + 0.52 * dz < 12: h_[0] = 2 if along < 85 else 1
json.dump({'source': 'https://commons.wikimedia.org/wiki/File:Map_of_Baku_in_1898.jpg', 'box': [X0, Z0, X1, Z1],
           'houses': houses, 'walls': walls, 'coast': flat(coast.exterior), 'jetties': [flat(j.exterior) for j in jetties]},
          open(ROOT / 'data/baku1898.json', 'w'), separators=(',', ':'))
print(len(blocks), 'built plots', yards, 'with yards', len(houses), 'houses and sheds', len(walls), 'yard walls', len(jetties), 'jetties')
print({p.name: p.stat().st_size // 1024 for p in (ROOT / 'data').glob('baku1898*')}, 'KB')
if len(sys.argv) > 2: # a picture to check by eye
    pal = np.array([[255] * 3, [240, 130, 130], [250, 215, 150], [250, 130, 0], [130] * 3, [230, 210, 0], [120, 200, 100], [120, 200, 240]], np.uint8)
    o = pal[cls]; o[built] = (200, 60, 60); o[jetty] = (120, 80, 0); o[red] = (0, 0, 255); o[shore & ~jetty] = (80, 150, 220)
    Image.fromarray(o).save(sys.argv[2])

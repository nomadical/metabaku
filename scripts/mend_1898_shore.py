# Two repairs to what build_1898.py reads off the plan. Run after it:
#   uv run --with pillow --with numpy --with shapely python scripts/mend_1898_shore.py
# 1. East of the big wharf, between A and B, the sheet's pale paper was taken for timber decks and shallows: ragged decks
#    and pools within the land. There the shore is the line their seaward edges stand on, and all behind it is land.
# 2. A straight deck is drawn as its whole rectangle, also where the plan has a notch or a letter in it: the ground came up
#    through the planks. Under a deck it is water.
# 3. The sheet's eastern edge is a second piece of sea, a strip of blank paper from the first: the water ended there and one saw
#    through the ground. From EAST on all is sea below its shore line, straight across the blank strips.
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[1] / 'data'
A, B, BACK = (-140, 431), (324, 240), 170
EAST, END, SOUTH = 2200, 3880, 640 # scene metres; how far behind the line the land is mended
doc = json.loads((ROOT / 'baku1898.json').read_text())
ring = lambda q: Polygon(list(zip(q[::2], q[1::2]))).buffer(0)
flat = lambda p: [round(float(c), 1) for xy in list(p.exterior.coords)[:-1] for c in xy]
n = np.array([B[1] - A[1], -(B[0] - A[0])], float); n *= BACK / np.hypot(*n) # landward: north, up the sheet
land = Polygon([A, B, (B[0] + n[0], B[1] + n[1]), (A[0] + n[0], A[1] + n[1])])
decks = [ring(q) for q in doc['jetties']]
kept = [d for d in decks if d.intersection(land).area < 0.5 * d.area]
wharves = [d for d in kept if d.area > 1000]
coast = unary_union([ring(doc['coast']).difference(land), *wharves]).buffer(0)
coast = max(getattr(coast, 'geoms', [coast]), key=lambda p: p.area)
x0, z0, x1, z1 = doc['box']
im = Image.open(ROOT / 'baku1898_ground.png').convert('RGB'); a = np.array(im); W, H = im.size
x = np.arange(EAST, END, 30); top = []
for v in x:
    c = np.flatnonzero(a[:, int((v - x0) / (x1 - x0) * W), 0] > 127); z = z0 + (c[0] + .5) / H * (z1 - z0) if len(c) else np.nan; top.append(z)
top = np.array(top); fair = np.array([np.isfinite(z) and z <= np.nanmedian(top[max(0, i - 5):i + 6]) + 25 for i, z in enumerate(top)]); top = np.interp(x, x[fair], top[fair])
sea = Polygon([*zip(x, top), (END, SOUTH), (EAST, SOUTH)]).buffer(0)
coast = unary_union([coast, sea]).buffer(0); coast = max(getattr(coast, 'geoms', [coast]), key=lambda p: p.area)
def mask(p):
    m = Image.new('L', im.size); ImageDraw.Draw(m).polygon([((x - x0) / (x1 - x0) * W, (z - z0) / (z1 - z0) * H) for x, z in p.exterior.coords], fill=1); return np.array(m) > 0
a[mask(land), 0] = 0; a[mask(sea), 0] = 255
for d in kept: a[mask(d), 0] = 255
Image.fromarray(a).save(ROOT / 'baku1898_ground.png', optimize=True)
doc['coast'] = flat(coast); doc['jetties'] = [flat(d) for d in kept]
(ROOT / 'baku1898.json').write_text(json.dumps(doc, separators=(',', ':'), ensure_ascii=False))
print(len(decks) - len(kept), 'false decks gone,', len(kept), 'left')

// Checks what stands in the shop windows (src/shopWindowsCore.mjs): node scripts/test_shop_windows.mjs
import fs from 'node:fs'
import * as W from '../src/shopWindowsCore.mjs'
import { KINDS } from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const drawn = new Set([...fs.readFileSync(new URL('../src/shopWindows.mjs', import.meta.url), 'utf8').matchAll(/^\t(\w+): \(\) => /gm)].map(m => m[1])), used = new Set(), out = [], empty = [], same = [], meet = []
let most = 0
for (const kind of KINDS) for (const w of [1.05, 1.6, 2.1, 2.6, 3.4, 5.2]) for (const y0 of [0.05, 0.42, 0.7]) for (let i = 0; i < 12; i++) {
	const own = (i * 0.618 + 0.1) % 1, L = W.goods(kind, w, y0, own); if (W.isDoor(w, y0)) { if (L.length) empty.push([kind, w, 'door']); continue }
	if (L.length < 3) empty.push([kind, w, y0]); most = Math.max(most, L.length); if (JSON.stringify(L) !== JSON.stringify(W.goods(kind, w, y0, own))) same.push(kind)
	for (const g of L) { used.add(g.m); if (!(g.x > 0 && g.x < w && g.b > 0 && g.b < 4.5 && g.y >= 0 && g.y < 2.6) || [g.x, g.y, g.b, g.turn, g.a, g.c].some(v => !Number.isFinite(v))) out.push([kind, w, y0, g]) }
	const D = L.filter(g => g.m.startsWith('dummy')); D.forEach((a, k) => { if (k && Math.hypot(a.x - D[k - 1].x, a.b - D[k - 1].b) < 0.6) meet.push([w, a.x]) })
}
ok('everything stands behind its glass, in the room', !out.length, out.slice(0, 3))
ok('no window is empty, doors are', !empty.length, empty.slice(0, 3))
ok('a window looks the same every time', !same.length)
ok('dummies keep apart', !meet.length, meet.slice(0, 3))
ok('each thing has a model', [...used].every(m => drawn.has(m) || /^dummy[0-5]$/.test(m)), [...used].filter(m => !drawn.has(m)))
ok('and each model is used', [...drawn].every(m => used.has(m)), [...drawn].filter(m => !used.has(m)))
ok('a window has a sensible number of things', most < 260, most)
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0)

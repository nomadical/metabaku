// Drops the satellite-traced houses (data/buildings_gba.json) that stand on a building of data/buildings.json: drawn
// twice, the two flicker or the taller hides the other. build_detail.mjs leaves such houses out, but only against the
// buildings it is given: merge_south.mjs adds more later, over houses the first run had kept. A house goes when most
// of its area (60 %) is on buildings; one in a courtyard, or that only touches a neighbour, stays.
//   node scripts/drop_gba_twins.mjs [--check]     (--check: only count them, exit 1 if there are any)
// Then: node scripts/pack_data.mjs
import fs from 'node:fs'
const FILE = 'data/buildings_gba.json', SHARE = 0.6, CELL = 0.001, N = 12
const B = JSON.parse(fs.readFileSync('data/buildings.json', 'utf8')).buildings, X = JSON.parse(fs.readFileSync(FILE, 'utf8'))
const pointIn = (x, y, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s } return s }
const box = P => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } return [x0, x1, y0, y1] }
const cells = ([x0, x1, y0, y1]) => { const out = []; for (let i = Math.floor(x0 / CELL); i <= x1 / CELL; i++) for (let j = Math.floor(y0 / CELL); j <= y1 / CELL; j++) out.push(i * 1e6 + j); return out }
const grid = new Map()
for (const b of B) for (const k of cells(box(b.r))) { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b) }

function twin(a) { // [height dm, x0, y0, dx, dy, ...] relative to the centre
	const P = []
	for (let i = 1, x = 0, y = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; P.push([X.center[0] + x * X.q, X.center[1] + y * X.q]) }
	const bb = box(P), near = new Set(cells(bb).flatMap(k => grid.get(k) || []))
	if (!near.size) return false
	let n = 0, on = 0
	for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
		const x = bb[0] + (i + 0.5) / N * (bb[1] - bb[0]), y = bb[2] + (j + 0.5) / N * (bb[3] - bb[2])
		if (!pointIn(x, y, P)) continue
		n++
		for (const b of near) if (pointIn(x, y, b.r) && !(b.i || []).some(h => pointIn(x, y, h))) { on++; break }
	}
	return n > 0 && on / n >= SHARE
}
const kept = X.buildings.filter(a => !twin(a)), gone = X.buildings.length - kept.length
if (process.argv.includes('--check')) { console.log(gone, 'satellite houses stand on a mapped building'); process.exit(gone ? 1 : 0) }
if (gone) { X.buildings = kept; fs.writeFileSync(FILE, JSON.stringify(X)) }
console.log('dropped', gone, 'satellite houses that stand on a mapped building;', kept.length, 'left')

// A finer piece of ground for the Old City -> data/terrain_oldcity.json: a 5 m grid laid into the city's 30 m one
// (data/terrain.png), whose 150 m opening and 60 m blur round the palace hill off.
// The source is the same SRTM. It sees roofs, not streets: in a quarter built this densely the houses lift
// it by metres, so each sample is lowered by the houses round it (share of the area covered x height, over SRTM's own
// ~45 m footprint; data/buildings.json; no more than CAP a house, the tall blocks on the avenue hardly show in SRTM)
// before a light blur. It carries no detail SRTM lacks: slopes are right to a few
// metres, single steps and terraces are not in it. Outside the walls it blends into the 30 m ground over 75 m, and its
// edge is exactly that ground.
// The palace's three courts are levelled (src/shirvanshahsCore.mjs), the ground round them drawn to them over NEAR metres,
// and the market square by the Maiden Tower (src/oldMonumentsCore.mjs), over its own shorter `near`.
// Run after scripts/build_terrain.mjs (its tiles are in raw/terrain) and scripts/build_old_city.mjs.
import { COURTS } from '../src/shirvanshahsCore.mjs'
import { LEVELS } from '../src/oldMonumentsCore.mjs'
import { STEP, read, proj, base, inRing, edge, gridRound, bareGround, writePiece } from './lib/terrain_piece.mjs'

const BLEND = 75, SIGMA = 18, NEAR = 30
const ring = read('scripts/old_city_houses.json').ring.map(proj), grid = gridRound(ring, BLEND + 5), { x0, z0, w, h } = grid
const { W, pad, blur, bare: raw } = bareGround(grid), bare = blur(raw, SIGMA)

const court = (x, z) => COURTS.find(c => inRing(x, z, c.P))
function courts(x, z, v) {
	let near = Infinity, sum = 0, by = 0
	for (const { y, P } of COURTS) {
		const d = edge(x, z, P), k = 1 / (d + 1) ** 2
		near = Math.min(near, d); sum += y * k; by += k
	}
	const t = Math.min(1, near / NEAR)
	return v + (sum / by - v) * (1 - t * t * (3 - 2 * t))
}
const V = new Float64Array(w * h)
let most = 0, sum = 0, n = 0
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
	const x = x0 + i * STEP, z = z0 + j * STEP, b = base(x, z), inside = inRing(x, z, ring), t = inside ? 0 : Math.min(1, edge(x, z, ring) / BLEND), k = 1 - t * t * (3 - 2 * t)
	const v = !i || !j || i === w - 1 || j === h - 1 ? b : (court(x, z)?.y ?? courts(x, z, b + (Math.max(0.3, bare[(j + pad) * W + i + pad]) - b) * k))
	if (inside) { most = Math.max(most, Math.abs(v - b)); sum += v - b; n++ }
	V[j * w + i] = v
}
// round the courts the slopes are eased, so the lanes there lie on even ground
const soft = [], idx = (i, j) => j * w + i
for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const x = x0 + i * STEP, z = z0 + j * STEP; if (!court(x, z)) { const d = Math.min(...COURTS.map(c => edge(x, z, c.P))); if (d < NEAR + 10) soft.push([idx(i, j), 0.95 * (1 - d / (NEAR + 10))]) } }
for (let n = 0; n < 200; n++) for (const [k, t] of soft) { const m = (V[k - 1] + V[k + 1] + V[k - w] + V[k + w]) / 4; V[k] += (m - V[k]) * t }
// the small level places: flat to a grid step past their edge, then back to the slope
for (const { y, near, P } of LEVELS) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
	const x = x0 + i * STEP, z = z0 + j * STEP, d = inRing(x, z, P) ? 0 : Math.max(0, edge(x, z, P) - STEP), t = Math.min(1, d / near)
	V[idx(i, j)] += (y - V[idx(i, j)]) * (1 - t * t * (3 - 2 * t))
}
writePiece('data/terrain_oldcity.json', grid, V)
console.log(`terrain_oldcity: ${w} x ${h} at ${STEP} m; inside the walls ${(sum / n).toFixed(1)} m from the 30 m ground on average, ${most.toFixed(1)} m at most`)

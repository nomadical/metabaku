// The passage through the ground floor of the house of scrolls (scrollHouseCore.mjs): from its open corner to Rəsul Rza and the
// lane, dark glass along its back, painted panels on the ceiling between plaster beams. The photo looks in at the corner only: the
// panels, the dark fronts and the pebble-dashed side by Rəsul Rza are from it; the portal to the next house's part of the passage
// (passageHall.mjs) is from a visitor's photo of 2026, its place in the wall a guess.
import * as THREE from 'three'
import * as K from './scrollHouseCore.mjs?v=1'
import { strip } from './reliefKitCore.mjs?v=1'
import { TINT, rnd } from './grooved.mjs?v=1'
import { builder, finish, TRIMS, BASE, STONE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'

const [A, B] = K.WALLS[0], u = [(B[0] - A[0]) / K.LEN[0], (B[1] - A[1]) / K.LEN[0]], O = [A[0] - u[0] * 4, A[1] - u[1] * 4], END = [A[0] + u[0] * 16, A[1] + u[1] * 16] // laid out along the lane's wall, drawn out both ways
const h = p => { const a = p[0] - O[0], b = p[1] - O[1]; return [a * u[0] + b * u[1], a * u[1] - b * u[0]] }, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
const PROUD = 0.24, H = 4.1, inward = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * PROUD, -(b[0] - a[0]) / l * PROUD]; return [a, b].map(p => [p[0] + n[0], p[1] + n[1]]) } // clear of the house's plain walls
const [P0, P1, P2, P3] = K.PASSAGE
export const BACK = inward(P1, P2) // the dark fronts, left to right from the passage

export function buildScrollHall({ at, y, shop }) {
	const line = strip([[O, END]], 0.02), near = builder(line), far = builder(line, false); near.tint = far.tint = TINT; draw(near, shop); draw(far, () => {})
	const k = finish(line, { near, far, panes: [[2, 2.01, 0.2, 0.21, -1, 1, 2, 2.01, 0.2, 0.21]], at, y, wash: [0, 0, 0], deep: H }); k.group.name = 'scroll-hall'; return k
}
// small pebbles set in the plaster of the wall at z 0
export function pebbles(G, x0, x1, y0, y1, seed = 0, light = 1) {
	if (!G.fine || x1 - x0 < 0.1) return; const n = Math.round((x1 - x0) * (y1 - y0) * 250), r2 = (i, k) => rnd(i + seed * 5000, k)
	for (let i = 0; i < n; i++) { G.as(CARVED, STONE, light * (0.75 + 0.45 * r2(i, 3))); const x = x0 + (x1 - x0) * r2(i, 1), y = y0 + (y1 - y0) * r2(i, 2), r = 0.016 + 0.018 * r2(i, 5), q = [[x - r, y], [x, y - r * 0.8], [x + r, y], [x, y + r * 0.8]]; for (let k = 0; k < 4; k++) { const [a, b] = [q[k], q[(k + 1) % 4]]; G.tri([...a, 0], [...b, 0], [x, y, r * 0.8], [(a[0] + b[0] - 2 * x) / r * 0.4, (a[1] + b[1] - 2 * y) / r * 0.4, 0.7]) } }
}
function draw(G, shop) {
	const near = G.fine, [C0, C1] = K.WALLS[1], ring = [P0, P1, P2, P3, C1, C0].map(h), box = (kind, hex, ...b) => { G.as(kind, hex); G.box(...b) }
	const flat = (y, up) => { for (let i = 2; i < ring.length; i++) { const [a, b, c] = [ring[0], ring[i - 1], ring[i]].map(p => [p[0], y, p[1]]), turn = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; G.tri(...(turn === up > 0 ? [a, b, c] : [a, c, b]), [0, up, 0]) } }
	G.as(CARVED, BASE); flat(0.06, 1); G.as(CARVED, STONE, 0.9); flat(H, -1)
	const wall = (a, b, f, clear = true) => { const [p, q] = (clear ? inward(a, b) : [a, b]).map(h), L = Math.hypot(q[0] - p[0], q[1] - p[1]); G.at(T(p[0], 0, p[1]).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(p[1] - q[1], q[0] - p[0]))), () => f(L)) }
	const skirt = L => { box(CARVED, BASE, 0, L, 0, 0.4, 0, 0.06); box(CARVED, TRIMS, 0, L, H - 0.28, H - 0.16, 0, 0.08); box(CARVED, TRIMS, 0, L, H - 0.16, H, 0, 0.16) }
	wall(P0, P1, L => { // towards the next house down the lane: a wide stone portal in a wall of pebbles, seen from both sides
		const [a, b] = K.PORTAL, top = K.PORTAL_TOP, D = -0.48; for (const [x0, x1, y0] of [[0, a, 0], [b, L, 0], [a, b, top]]) box(CARVED, STONE, x0, x1, y0, H, D, 0)
		for (const side of [0, 1]) G.at(side ? T(L, 0, D).multiply(new THREE.Matrix4().makeRotationY(Math.PI)) : T(0, 0, 0), () => { const [p, q] = side ? [L - b, L - a] : [a, b]; pebbles(G, 0.04, p - 0.2, 0.45, H - 0.3, 5); pebbles(G, q + 0.2, L - 0.04, 0.45, H - 0.3, 6); G.as(CARVED, TRIMS); G.frame(p, q, 0.06, top, [[0.2, 0], [0.2, 0.06], [0.15, 0.09], [0.04, 0.09], [0, 0.03], [0, 0]], true, 0); for (const [x0, x1] of [[0, p - 0.2], [q + 0.2, L]]) box(CARVED, BASE, x0, x1, 0, 0.4, 0, 0.06); box(CARVED, TRIMS, 0, L, H - 0.16, H, 0, 0.12) })
	})
	wall(P1, P2, L => { // dark glass in black frames between stone piers
		const n = 3, p = 0.42, w = (L - p) / n; for (let i = 0; i <= n; i++) { box(CARVED, STONE, i * w, i * w + p + (i === n ? 0.24 : 0), 0, H, i === n ? -0.24 : 0, 0.2); box(CARVED, BASE, i * w - 0.03, i * w + p + 0.03, 0, 0.45, 0, 0.24) }
		for (let i = 0; i < n; i++) { const a = i * w + p, b = (i + 1) * w; shop(a, b, 0.1, 3.3, 0.06); box(PAINTED, 0x18191b, a, b, 3.3, H - 0.1, 0, 0.14); for (const x of [a, (a + b) / 2 - 0.035, b - 0.07]) box(METAL, 0x18191b, x, x + 0.07, 0.06, 3.3, 0.06, 0.17); for (const y of [0.06, 2.35, 3.24]) box(METAL, 0x18191b, a, b, y, y + 0.07, 0.06, 0.17); if (i === 1) for (const s of [-1, 1]) box(METAL, 0xb9b4a6, (a + b) / 2 + s * 0.12 - 0.014, (a + b) / 2 + s * 0.12 + 0.014, 0.85, 1.5, 0.17, 0.22) }
	})
	wall(P2, P3, L => { // by Rəsul Rza: small pebbles set in plaster
		box(CARVED, STONE, -0.24, L, 0, H, -0.2, 0); pebbles(G, 0.05, L - 0.05, 0.45, H - 0.35); skirt(L)
	})
	// the outer walls' own backs
	const back = (k, to) => { const [p, q] = K.WALLS[k], P = d => K.place(k, d, -0.45), list = K.ground.filter(g => g.side === k && g.kind === 'open' && g.d < to); let d = 0
		const face = (a, b, y0, y1) => { if (b - a < 0.02) return; const [s, e] = [h(P(b)), h(P(a))], l = Math.hypot(e[0] - s[0], e[1] - s[1]); G.at(T(s[0], 0, s[1]).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(s[1] - e[1], e[0] - s[0]))), () => { G.as(WALL, STONE, 0.95); G.quad([0, y0, 0], [l, y0, 0], [l, y1, 0], [0, y1, 0], [0, 0, 1]); if (!y0) box(CARVED, BASE, 0, l, 0, 0.4, 0, 0.05) }) }
		for (const g of [...list, null]) { const a = g ? g.d - g.w / 2 : to; face(d, a, 0, H); if (g) { face(a, a + g.w, g.y1, H); d = a + g.w } } }
	back(0, K.LEN[0]); back(1, K.LEN[1]); back(2, K.HALL.end)
	// the ceiling: pieces of blue, white and brown between beams
	const inside = (x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = [ring[i], ring[j]]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }, X = ring.map(p => p[0]), Z = ring.map(p => p[1])
	const room = (x0, x1, z0, z1, m) => [[x0 - m, z0 - m], [x1 + m, z0 - m], [x1 + m, z1 + m], [x0 - m, z1 + m]].every(p => inside(...p)), step = near ? 0.17 : 0.85, W = 1.7
	for (let x = Math.min(...X), i = 0; x < Math.max(...X); x += W + 0.3, i++) for (let z = Math.min(...Z), j = 0; z < Math.max(...Z); z += W + 0.3, j++) {
		if (!room(x, x + W, z, z + W, 0.45)) continue; for (const [a, b, c, d] of [[x - 0.15, x + W + 0.15, z - 0.15, z], [x - 0.15, x + W + 0.15, z + W, z + W + 0.15], [x - 0.15, x, z, z + W], [x + W, x + W + 0.15, z, z + W]]) box(CARVED, TRIMS, a, b, H - 0.14, H, c, d)
		for (let a = 0; a < W - 0.01; a += step) for (let b = 0; b < W - 0.01; b += step) { const v = 0.6 * Math.sin((x + a) * 2.1 + (z + b) * 1.3) + 0.6 * Math.sin((z + b) * 2.9 - (x + a)) + 0.7 * rnd(a * 13 + i, b * 17 + j) - 0.35; G.as(PAINTED, v > 0.55 ? 0xd9d2bd : v > 0.1 ? 0x8a6f4c : v > -0.35 ? 0x3c4f63 : 0x1e2a3a, 0.85 + 0.3 * rnd(a * 31, b * 7 + i)); G.quad([x + a, H - 0.03, z + b], [x + a + step - 0.012, H - 0.03, z + b], [x + a + step - 0.012, H - 0.03, z + b + step - 0.012], [x + a, H - 0.03, z + b + step - 0.012], [0, -1, 0]) }
		G.as(GLOWING, 0xffe3b0); G.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.03, near ? 14 : 6).translate(x + W + 0.15, H - 0.15, z + W / 2))
	}
}

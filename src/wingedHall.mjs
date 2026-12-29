// The covered passage in the house at N. Rəfibəyli 24 (wingedHouseCore.mjs): one wide clear hall from the arches on Rəsul Rza and the
// corner to those on the lane, with Entrée's glass front along its one side and a plastered wall at the back. What it is like
// inside is known only from glimpses through the arches: the back wall's door, pictures and cash machine are placed by eye.
import * as THREE from 'three'
import * as K from './wingedHouseCore.mjs?v=1'
import * as L from './laneHousesCore.mjs?v=1'
import { strip } from './reliefKitCore.mjs?v=1'
import { TINT, rnd } from './grooved.mjs?v=1'
import { builder, finish, TRIMS, BASE, STONE, IRON, WALL, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=1'

const [Q, W] = K.WALLS[2], u = [(W[0] - Q[0]) / K.LEN[2], (W[1] - Q[1]) / K.LEN[2]], O = [Q[0] - u[0] * 9, Q[1] - u[1] * 9] // laid out along the lane's wall, drawn out past the corner
const h = p => { const a = p[0] - O[0], b = p[1] - O[1]; return [a * u[0] + b * u[1], a * u[1] - b * u[0]] }, T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z)
const inward = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * d, -(b[0] - a[0]) / l * d]; return [a, b].map(p => [p[0] + n[0], p[1] + n[1]]) } // clear of the house's own plain walls
const [H0, H1, H2, H3] = K.PASSAGE, PROUD = 0.24, H4 = L.place(0, 0, -K.ON) // H3 to H4: the few steps where the neighbour's passage takes over
export const FRONT = inward(H0, H1, PROUD) // Entrée's front, left to right from the hall
const WOOD = 0x3b2416, H = 4.25

// shop, sign: glass and lettering on Entrée's front, x along it (nizami.mjs) -> as reliefKit.mjs' finish()
export function buildWingedHall({ at, y, shop, sign }) {
	const line = strip([[O, W]], 0.02), near = builder(line), far = builder(line, false); near.tint = far.tint = TINT; draw(near, shop, sign); draw(far, () => {}, () => {})
	const k = finish(line, { near, far, panes: [[2, 2.01, 0.2, 0.21, -1, 1, 2, 2.01, 0.2, 0.21]], at, y, wash: [0, 0, 0], deep: H }); k.group.name = 'winged-hall'; return k
}
function draw(G, shop, sign) {
	const near = G.fine, P = [H0, H1, H2, H3, H4, W, K.WALLS[1][1], K.WALLS[1][0]].map(h), flat = (y, up) => { for (let i = 2; i < P.length; i++) { const [a, b, c] = [P[0], P[i - 1], P[i]].map(p => [p[0], y, p[1]]), turn = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; G.tri(...(turn === up > 0 ? [a, b, c] : [a, c, b]), [0, up, 0]) } }
	G.as(CARVED, BASE); flat(0.06, 1); G.as(CARVED, STONE, 0.86); flat(H, -1)
	const wall = (a, b, f) => { const [p, q] = inward(a, b, PROUD).map(h), L = Math.hypot(q[0] - p[0], q[1] - p[1]); G.at(T(p[0], 0, p[1]).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(p[1] - q[1], q[0] - p[0]))), () => f(L)) }, B = (kind, hex, ...b) => { G.as(kind, hex); G.box(...b) }
	const skirt = L => { B(CARVED, BASE, 0, L, 0, 0.32, 0, 0.06); B(CARVED, TRIMS, 0, L, H - 0.2, H - 0.1, 0, 0.08); B(CARVED, TRIMS, 0, L, H - 0.1, H, 0, 0.14) }
	wall(H0, H1, L => { // Entrée: dark wood and glass from end to end, its name in gold over the doors
		const n = 5, w = (L - 0.3) / n, top = 2.55; shop(0.15, L - 0.15, 0.08, top, 0.06); shop(0.15, L - 0.15, 3.12, H - 0.2, 0.06)
		for (const x of [0, L - 0.15]) B(CARVED, STONE, x, x + 0.15, 0, H, 0, 0.16); B(PAINTED, 0x5a3f24, 0.15, L - 0.15, top, 3.12, 0, 0.15)
		for (let i = 0; i <= n; i++) B(PAINTED, WOOD, 0.15 + i * w - 0.045, 0.15 + i * w + 0.045, 0.06, H - 0.1, 0.06, 0.2); for (const y of [0.06, top - 0.09, 3.08, H - 0.2]) B(PAINTED, WOOD, 0.15, L - 0.15, y, y + 0.1, 0.06, 0.19)
		const c = 0.15 + w * 3.5; B(PAINTED, WOOD, c - 0.035, c + 0.035, 0.06, top, 0.06, 0.18); for (const s of [-1, 1]) B(METAL, 0xc9b27a, c + s * 0.12 - 0.015, c + s * 0.12 + 0.015, 0.8, 1.6, 0.18, 0.24); B(PAINTED, 0x8a6d2c, c - 1.15, c + 1.15, top + 0.02, 3.08, 0.1, 0.24); sign(c - 1.1, c + 1.1, top + 0.05, 3.05, 0.24, 'Entrée', 'gilded')
		B(PAINTED, WOOD, 0.15, 0.15 + w * 3 - 0.05, 0.06, 0.62, 0.06, 0.17) // panelled below, but for the doors
	})
	wall(H1, H2, L => { // the back: ochre plaster over a stone foot, a door in an arch, two pictures, a cash machine
		B(WALL, 0xb39a72, 0, L, 0, H, -0.2, 0); skirt(L); const c = L * 0.36, r = 0.85, y0 = 2.35, n = near ? 18 : 8, ring = (a, z, d) => { const e = Math.PI * a / n; return [c - Math.cos(e) * (r + d), y0 + Math.sin(e) * (r + d), z] }
		B(PAINTED, 0x2c2019, c - r, c + r, 0.06, y0, 0.005, 0.02); G.as(PAINTED, 0x2c2019); for (let i = 1; i <= n; i++) G.tri([c, y0, 0.02], ring(i, 0.02, 0), ring(i - 1, 0.02, 0), [0, 0, 1])
		G.as(CARVED, TRIMS); for (let i = 1; i <= n; i++) { G.quad(ring(i - 1, 0.09, 0), ring(i, 0.09, 0), ring(i, 0.09, 0.2), ring(i - 1, 0.09, 0.2), [0, 0, 1]); const e = (i - 0.5) / n * Math.PI; G.quad(ring(i - 1, 0, 0.2), ring(i, 0, 0.2), ring(i, 0.09, 0.2), ring(i - 1, 0.09, 0.2), [-Math.cos(e), Math.sin(e), 0]) } for (const s of [-1, 1]) G.box(...(s < 0 ? [c - r - 0.2, c - r] : [c + r, c + r + 0.2]), 0.06, y0, 0, 0.09)
		if (near) for (const s of [-1, 1]) for (const [a, b] of [[0.25, 1.0], [1.15, 2.2]]) { G.as(PAINTED, 0x443226); G.frame(c + s * 0.42 - 0.3, c + s * 0.42 + 0.3, a, b, [[0.04, 0], [0.03, 0.025], [0, 0.025], [-0.02, 0]], false, 0.02) } B(METAL, 0xc9b27a, c + 0.05, c + 0.08, 1.0, 1.25, 0.02, 0.07)
		for (const [x, w, t, hue] of [[L * 0.62, 0.55, 0.42, 0x5f7f86], [L * 0.86, 0.4, 0.52, 0x8d5a3c]]) { B(PAINTED, 0x6d5428, x - w - 0.06, x + w + 0.06, 1.75 - t - 0.06, 1.75 + t + 0.06, 0, 0.05); B(PAINTED, hue, x - w, x + w, 1.75 - t, 1.75 + t, 0.05, 0.055); B(PAINTED, 0xd9c79c, x - w, x + w, 1.75 - t * 0.1, 1.75 + t * 0.35, 0.055, 0.057); for (let i = 0; i < 5; i++) B(PAINTED, 0x463a30, x - w + 0.08 + i * w * 0.38, x - w + 0.08 + i * w * 0.38 + 0.1 + 0.08 * rnd(i, x), 1.75 - t * 0.75, 1.75 + t * (0.1 + 0.5 * rnd(i, 3)), 0.057, 0.059) }
		const m = L * 0.74; B(PAINTED, 0x2f3437, m - 0.4, m + 0.4, 0.06, 2.15, 0, 0.42); B(PAINTED, 0x2f3437, m - 0.4, m + 0.4, 0.06, 0.95, 0, 0.5); B(PAINTED, 0x1d7a4c, m - 0.42, m + 0.42, 1.85, 2.2, 0, 0.52); B(GLOWING, 0x9fd8c0, m - 0.2, m + 0.2, 1.22, 1.55, 0.42, 0.44); B(PAINTED, 0xb8bcbd, m - 0.16, m + 0.12, 0.95, 0.99, 0.42, 0.5); B(PAINTED, 0xb3282a, m - 0.4, m + 0.4, 0.3, 0.62, 0.5, 0.506)
	})
	wall(H2, H3, L => { B(WALL, STONE, 0, L + 0.3, 0, H, -0.2, 0); skirt(L + 0.3) }); wall(H3, H4, L => { B(WALL, STONE, 0, L, 0, H, -0.2, 0); skirt(L) })
	for (const [d, z] of [[-3.6, -3.6], [0.6, -2.4], [0.9, -5.6], [4.4, -2.4], [4.4, -5.6], [8, -2.4], [8, -5.6]]) { B(METAL, IRON, d + 8.99, d + 9.01, 3.62, H, z - 0.01, z + 0.01); G.as(GLOWING, 0xf3d9a4); G.geo(new THREE.SphereGeometry(0.16, near ? 14 : 6, near ? 10 : 4).translate(d + 9, 3.47, z)) }
}

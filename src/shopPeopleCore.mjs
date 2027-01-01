// Who is in the mall's shops (nizamiCore.mjs, ROOMS) and where they are at a given second: staff behind the counters,
// guests at the tables, and shoppers who go round the racks, stand a while at each, pay and step out before the door.
// In the axes of the mall's south wall: u along it, d out from it. Everyone follows from the clock alone, so
// scripts/test_shop_people.mjs can check that no one walks through a rack or another person. No three.js.
import { ROOMS, COSTA, MINI, URFA as GRILL } from './nizamiCore.mjs?v=6'

const { food, shop, young } = ROOMS, IN = Math.PI, OUT = 0 // facing the back wall, facing the street
export const PACE = 0.85 // m/s

// [u, d, facing]; staff in their house's colours
const post = (list, y, top, low) => list.map(([u, d, h]) => ({ u, d, h, y, top, low, staff: true }))
export const STAFF = [
	...post([[56.2, -10.5, OUT], [60.07, -10.5, OUT], [58.2, -11.05, IN], [65.7, -10.5, OUT]], food.floor, 0x3a3f45, 0x1b1d22),
	...post([[25.2, -12.85, OUT], [29.2, -12.85, OUT], [27.2, -9.85, OUT]], shop.floor, 0x17181b, 0x17181b),
	...post([[4, -11.9, OUT], [6.6, -11.9, OUT]], young.floor, 0x2b2d33, 0x2f4a6d),
	...post([[45.35, 1.95, Math.PI / 2]], COSTA.top, 0x7d1f33, 0x17181b),
]
// those who stand where they are: at a till, an ordering screen, a table of folded clothes
export const STANDING = [
	...[[62, -8.85, IN], [62.8, -3.75, IN], [65.7, -8.65, IN]].map(([u, d, h]) => ({ u, d, h, y: food.floor })),
	...[[25, -5.4, IN], [29.4, -7, OUT]].map(([u, d, h]) => ({ u, d, h, y: shop.floor })),
	...[[10.9, -5.6, OUT], [11.3, -8.4, OUT]].map(([u, d, h]) => ({ u, d, h, y: young.floor })),
]
// the chairs of a table are SIT from its middle, one each side along its turn (mallRooms.mjs, table)
export const SIT = 0.68
export const foodTurn = i => Math.PI / 2 * (i % 2), porchTurn = u => u, COSTA_TURN = Math.PI / 2
const seat = ([u, d], turn, s, y) => ({ u: u + Math.sin(turn) * s * SIT, d: d + Math.cos(turn) * s * SIT, h: turn + (s > 0 ? Math.PI : 0), y, sits: true, table: [u, d] })
export const SITTING = [
	...[[0, 1], [0, -1], [1, -1], [3, 1], [3, -1], [4, 1], [5, 1], [5, -1], [7, -1]].map(([i, s]) => seat(food.tables[i], foodTurn(i), s, food.floor)),
	...[[1, 1], [1, -1], [2, 1]].map(([i, s]) => seat(food.porch[i], porchTurn(food.porch[i][0]), s, food.floor)),
	...[[0, 1], [0, -1], [2, 1], [3, 1], [3, -1]].map(([i, s]) => seat(COSTA.tables[i], COSTA_TURN, s, COSTA.top)),
]

// rounds: [u, d] to pass by, [u, d, seconds, facing] to stop at; each closed, walked by n people evenly spread over it
const mirror = pts => pts.map(([u, ...r]) => [54.4 - u, ...r]) // Zara is the same either side of its middle
const zara = [[24.1, 1.6, 9, OUT], [24.1, -2.2], [19.5, -2.8], [17.5, -3.35, 10, IN], [19.4, -3.4], [19.4, -5.4], [17.4, -5.75, 12, IN], [19.6, -5.7], [21.5, -6.95, 10, IN], [23.2, -7.2], [24.1, -9.6], [25.6, -11.1, 14, IN], [23.4, -10.6], [22.95, -8.6], [22.95, -5], [23.4, -2]]
const timed = R => {
	let t = 0; const legs = []
	R.pts.forEach((p, i) => { const q = R.pts[(i + 1) % R.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (p[2]) { legs.push({ t, stay: p[2], p }); t += p[2] } legs.push({ t, p, q, L }); t += L / PACE })
	return { ...R, legs, T: t }
}
export const ROUNDS = [
	{ n: 3, y: food.floor, pts: [[57.5, 2.9, 11, OUT], [57.4, -3.1], [60.6, -3.75, 12, IN], [58.4, -3.9], [58.2, -6], [58.1, -8.85, 15, IN], [57.5, -8.4], [57.5, -5], [58.3, -2.6], [58.3, 1.5]] },
	{ n: 3, y: shop.floor, pts: zara }, { n: 3, y: shop.floor, pts: mirror(zara) },
	{ n: 3, y: young.floor, pts: [[10.4, 1.6, 9, OUT], [10.2, -2.2], [8.6, -2.7], [6.7, -2.75, 10, IN], [4.8, -2.7], [4.75, -3.7], [2.9, -3.95, 12, IN], [4.75, -3.95], [4.75, -6.4], [6.7, -6.45, 10, OUT], [4.75, -6.9], [4.75, -9.5], [5.3, -10.1, 14, IN], [8.8, -9.9], [9.2, -8], [9.3, -3], [9.75, -1]] },
].map(timed)
// where the i-th on round R is after t seconds: { u, d, h: where they mean to face, going, way: metres walked }
export function onRound(R, i, t) {
	const at = (((t + i * R.T / R.n) % R.T) + R.T) % R.T; let k = R.legs.length - 1; while (R.legs[k].t > at) k--
	const { t: t0, p, q, L, stay } = R.legs[k]
	if (stay) return { u: p[0], d: p[1], h: p[3], going: false, way: 0 }
	const way = (at - t0) * PACE, s = way / L
	return { u: p[0] + (q[0] - p[0]) * s, d: p[1] + (q[1] - p[1]) * s, h: Math.atan2(q[0] - p[0], q[1] - p[1]), going: true, way: at * PACE }
}
export const MALL = { STAFF, STANDING, SITTING, ROUNDS, mid: [34, 2, -4] }
// Miniso on Nizami, in the axes of its own front (nizamiCore.mjs, MINI): u along it from the east end, d out from it
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2
export const MINISO = {
	STAFF: post([[6.9, -8.9, OUT], [9.3, -8.35, IN]], MINI.floor, 0xb32530, 0x23262b),
	STANDING: [{ u: 8.25, d: -4.9, h: LEFT, y: MINI.floor }], SITTING: [],
	ROUNDS: [{ n: 4, y: MINI.floor, pts: [[11.6, 1.5, 7, OUT], [11.6, -1.4], [12.3, -2.7, 10, RIGHT], [12, -4], [11.9, -5.7], [10.9, -6.2], [10.9, -7.1], [12.3, -7.7, 12, RIGHT], [10.7, -7.55], [8.8, -7.3], [7.5, -7.35, 13, IN], [6.6, -7.2], [6.7, -6.1], [6, -5.7], [5.85, -3.9, 11, LEFT], [6, -1.6], [8.7, -1.5], [10.95, -0.9], [11, 1.2]] }].map(timed),
	mid: [9, 2, -5],
}
// Urfa Sofrası, in the axes of its front: two cooks, a waiter, guests at the tables, and those who come for something to take away
export const URFA = {
	STAFF: post([[10.6, -8.85, OUT], [13.3, -8.85, OUT], [8.95, -5.15, RIGHT]], GRILL.floor, 0xf0ede4, 0x23262b).map((p, i) => ({ ...p, waits: i === 2 })), // the waiter: no counter before them
	STANDING: [], SITTING: [[0, 1], [0, -1], [1, 1], [2, 1], [2, -1], [3, 1], [3, -1], [5, -1], [6, 1], [6, -1]].map(([i, s]) => seat(GRILL.tables[i], GRILL.turn(i), s, GRILL.floor)),
	ROUNDS: [{ n: 2, y: GRILL.floor, pts: [[7, 1.6, 6, OUT], [7, -0.9], [7.3, -2], [7.3, -5.5], [8.2, -7], [9.6, -7.15, 16, IN], [8.9, -6.4], [8.1, -5.4], [8.05, -2], [7.7, -0.9], [7.7, 1.2]] }].map(timed),
	mid: [10, 2, -5],
}
export const open = hour => hour >= 9 && hour < 22
// the share of the customers who are in, by the hour
export const share = hour => !open(hour) ? 0 : hour < 11 ? 0.4 : hour < 16 ? 0.75 : hour < 21 ? 1 : 0.5

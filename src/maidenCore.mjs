// The Maiden Tower from the inside: where its stairs, floors and walls are, for the model (maidenInside.mjs), for
// walking (the solid prisms walk.mjs collides with) and for what is heard of the hall from where (raveSound.mjs).
// The simulator's shell (data/models/maiden_tower.bin) has its door 4 m above the street, a passage through the
// 4.9 m wall and the first hall's floor 2 m below the sill, and nothing to climb: so a flight curves up the drum
// from the street to the door, and a second one down the inside of the wall to the floor. The hall is kept two
// storeys high under a ceiling of its own.
// Tower coordinates: metres from the drum's axis, x east, z south, y up from the street; the door faces west (-x).
// Angles run from the door round to the south: at(r, a) = [-r cos a, r sin a].

export const R = 8.25, RI = 3.34 // the drum, and the hall inside it
export const SILL = 4, FLOOR = 2, CEIL = 9.2, TOP = 28.45
export const DOOR = 0.55, DOOR_TOP = 5.81 // half the passage's width; the crown of its arch
export const RISE = 0.2
// the flight outside: a landing before the door, then steps down the drum; a parapet on the open side
export const OUT = { r0: 8.2, r1: 9.75, rail: 0.25, railH: 0.9, landing: 0.11, steps: 19, da: 0.3 / 9 }
// the flight inside: a landing where the passage comes in, steps down along the wall
export const IN = { r0: 2.2, r1: 3.5, landing: 0.22, steps: 9, da: 0.105 }
export const BOOTH = { x0: 1.95, x1: 2.5, z: 0.85, h: 1.02 } // the desk, east of the floor, across from the door
export const SPEAKERS = [-1, 1].map(s => ({ x: 2.25, z: s * 2.05, w: 0.62, d: 0.5, h: 1.7, turn: s * 0.75 }))
export const BPM = 128

export const at = (r, a) => [-r * Math.cos(a), r * Math.sin(a)]
// a piece of a ring between two radii and two angles, as an outline of n chords a side
export function sector(r0, r1, a0, a1, n = 1) {
	const P = []
	for (let i = 0; i <= n; i++) P.push(at(r1, a0 + (a1 - a0) * i / n))
	for (let i = n; i >= 0; i--) P.push(at(r0, a0 + (a1 - a0) * i / n))
	return P
}
const circle = (r, n = 32) => Array.from({ length: n }, (_, i) => at(r, i / n * Math.PI * 2))
const turned = (x, z, w, d, t) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * Math.cos(t) - v * d / 2 * Math.sin(t), z + u * w / 2 * Math.sin(t) + v * d / 2 * Math.cos(t)])
export const speakerRing = s => turned(s.x, s.z, s.d, s.w, s.turn)

// the two flights as blocks of masonry: { r0, r1, a0, a1, y0, y1, n, rail (a parapet, not trodden) }
export function stairs() {
	const out = [], Y0 = -1.2 // founded below the street: the ground round the tower is not level
	const o = OUT, i = IN
	out.push({ r0: o.r0, r1: o.r1, a0: -o.landing, a1: o.landing, y0: Y0, y1: SILL, n: 2 })
	out.push({ r0: o.r1, r1: o.r1 + o.rail, a0: -o.landing - 0.026, a1: o.landing, y0: Y0, y1: SILL + o.railH, n: 2, rail: true })
	out.push({ r0: o.r0, r1: o.r1, a0: -o.landing - 0.026, a1: -o.landing, y0: Y0, y1: SILL + o.railH, n: 1, rail: true })
	for (let k = 1; k <= o.steps; k++) {
		const a0 = o.landing + (k - 1) * o.da, a1 = a0 + o.da, y1 = SILL - k * RISE
		out.push({ r0: o.r0, r1: o.r1, a0, a1, y0: Y0, y1, n: 1 })
		out.push({ r0: o.r1, r1: o.r1 + o.rail, a0, a1, y0: Y0, y1: y1 + o.railH, n: 1, rail: true })
	}
	out.push({ r0: i.r0, r1: i.r1, a0: -i.landing, a1: i.landing, y0: FLOOR, y1: SILL, n: 3, inside: true })
	for (let k = 1; k <= i.steps; k++) {
		const a0 = i.landing + (k - 1) * i.da
		out.push({ r0: i.r0, r1: i.r1, a0, a1: a0 + i.da, y0: FLOOR, y1: SILL - k * RISE, n: 1, inside: true })
	}
	return out
}

// solid prisms in tower coordinates: { P: [[x, z]…], holes, bottom, top }
export function solids() {
	const out = [], add = (P, bottom, top) => out.push({ P, holes: [], bottom, top })
	// the wall: the drum without the hall, cut through at the door
	const n = 48, wall = [], ao = Math.asin(DOOR / R), ai = Math.asin(DOOR / RI)
	for (let k = 0; k <= n; k++) wall.push(at(R, ao + (2 * Math.PI - 2 * ao) * k / n))
	for (let k = n; k >= 0; k--) wall.push(at(RI, ai + (2 * Math.PI - 2 * ai) * k / n))
	add(wall, -1, TOP)
	const pass = [[-R - 0.02, -DOOR], [-RI + 0.05, -DOOR], [-RI + 0.05, DOOR], [-R - 0.02, DOOR]]
	add(pass, -1, SILL) // the passage's floor
	add(pass, DOOR_TOP + 0.1, TOP) // and the wall over its arch (a hand higher than built: the walker is 1.83 m)
	add(circle(RI + 0.05), -1, FLOOR)
	add(circle(RI + 0.05), CEIL, TOP)
	add([[8.2, 0.5], [17.1, 3.6], [18.2, 4.9], [16.5, 6.5], [7.2, 4.1]], -1, TOP + 1) // the buttress
	for (const s of stairs()) add(sector(s.r0, Math.min(s.r1, s.inside ? RI + 0.05 : 99), s.a0, s.a1, s.n), s.inside ? FLOOR : -1.2, s.y1)
	add([[BOOTH.x0, -BOOTH.z], [BOOTH.x1, -BOOTH.z], [BOOTH.x1, BOOTH.z], [BOOTH.x0, BOOTH.z]], FLOOR, FLOOR + BOOTH.h)
	for (const s of SPEAKERS) add(speakerRing(s), FLOOR, FLOOR + s.h)
	return out
}

function inRing(x, z, P) {
	let c = false
	for (let i = 0, j = P.length - 1; i < P.length; j = i++)
		if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c
	return c
}
// the city's colliders with the tower's own in place of its plain outline; (x, z): the drum's axis, base: the street there
export function withTower(colliders, x, z, base) {
	return [...colliders.filter(c => !inRing(x, z, c.P)),
		...solids().map(c => ({ P: c.P.map(p => [p[0] + x, p[1] + z]), holes: [], bottom: c.bottom + base, top: c.top + base }))]
}

// from a point in tower coordinates: in (0…1: in the hall), level (how loud the hall is, 0…1) and open (0 through
// the wall, only the thump, …1 in the hall, all of it)
export function heard(x, y, z) {
	const r = Math.hypot(x, z)
	if (r < RI + 0.2 && y > FLOOR - 0.5 && y < CEIL + 0.1) return { in: 1, level: 1, open: 1 }
	if (x < -RI && x > -R - 0.3 && Math.abs(z) < DOOR + 0.2 && y > SILL - 0.5 && y < DOOR_TOP + 0.4) { const t = (r - RI) / (R - RI); return { in: 0, level: 1, open: 0.9 - 0.55 * t } }
	const door = Math.hypot(x + R + 0.6, y - SILL - 1.4, z), d = Math.hypot(r, y - 5)
	const far = Math.max(0, Math.min(1, 1 - (d - R - 1) / 80))
	return { in: 0, level: 0.5 * far * far, open: 0.35 * Math.max(0, 1 - door / 8) * (x < -R * 0.5 ? 1 : 0) }
}

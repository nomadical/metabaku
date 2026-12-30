// The Old City's houses, laid out from a kit of parts read off photos of some of its listed houses (Wikimedia
// Commons, reference only): where each wall has its windows, doors and balconies. Outlines and heights are the
// mapped ones; which house has which parts is ours, drawn by lot from each house's own seed, always the same.
// Houses whose fronts are copied from photos (scripts/old_city_facades.json, and scripts/city_facades.json for
// those outside the walls) take their windows, doors and
// balconies from there instead, on the walls named; the lot fills in their other walls.
// What the lot may not do: open a window into a neighbour or under the ground, or hang a balcony over a lane too
// narrow or too low for it. No three.js here: oldHouses.mjs builds it, scripts/test_old_houses.mjs checks it.

export const ASHLAR = 0, PLASTER = 1, RUBBLE = 2 // the three kinds of house
export const WINDOW = 0, BARRED = 1, DOOR = 2, SHOP = 3, FRENCH = 4, GLASS = 5, LOGGIA = 6 // the openings; FRENCH: the door onto a balcony; GLASS: a glazed wall over several storeys; LOGGIA: a deep recess
export const BALCONY = 0.95, BOX = 1.1 // m a balcony and a glazed box (şüşəbənd) stand out
const EDGE = 0.55 // m of plain wall at each corner
const CELL = 24

const rand = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
export const inside = (x, z, P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) s = !s } return s }
export const seedOf = P => Math.abs(P[0][0] * 7.13 + P[0][1] * 3.77) % 1 // a house's own number, from where it stands
const area = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0) / 2

// every building standing near, by place: top(x, z) is the highest roof there (absolute), -Infinity in the open
export function roofIndex(buildings) {
	const cells = new Map()
	for (const b of buildings) {
		let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
		for (const [x, z] of b.P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
		const e = { ...b, x0, x1, z0, z1 }
		for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i + ',' + j; cells.has(k) ? cells.get(k).push(e) : cells.set(k, [e]) }
	}
	return (x, z, but = null) => {
		let t = -Infinity
		for (const b of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) if (b.id !== but && b.top > t && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inside(x, z, b.P)) t = b.top
		return t
	}
}

// How far outside its wall line each house's parapet has its inner face (buildingGeo.mjs, parapet). Party walls are
// mapped anything from 0 to 15 cm apart, and at a neighbour's very wall the two faces flicker: of a few centimetres,
// each house takes the ones that keep clear of its neighbours' walls. rings: the houses' open rings
export const STEPS = [0.02, 0.01, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08], CLEAR = 0.008 // m
// the gaps to the walls facing a house's own across a party wall, every half metre: [m, ...] a house
export function partyGaps(rings) {
	const cells = new Map(), key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL)
	const edges = rings.map((P, id) => { const o = area(P) > 0 ? 1 : -1; return P.map((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-9, t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return { id, p, L, t, n: [t[1] * o, -t[0] * o] } }).filter(e => e.L > 0.1) })
	for (const e of edges.flat()) { const seen = new Set(); for (let u = 0; ; u = Math.min(u + 2, e.L)) { for (const a of [-1, 1]) for (const b of [-1, 1]) seen.add(key(e.p[0] + e.t[0] * u + a, e.p[1] + e.t[1] * u + b)); if (u >= e.L) break } for (const k of seen) cells.has(k) ? cells.get(k).push(e) : cells.set(k, [e]) }
	return edges.map((E, id) => {
		const gaps = []
		for (const e of E) for (let u = Math.min(0.25, e.L / 2); u < e.L; u += 0.5) {
			const x = e.p[0] + e.t[0] * u, z = e.p[1] + e.t[1] * u
			for (const f of cells.get(key(x, z)) || []) {
				if (f.id === id || e.n[0] * f.n[0] + e.n[1] * f.n[1] > -0.999) continue
				const a = (x - f.p[0]) * f.t[0] + (z - f.p[1]) * f.t[1], d = ((f.p[0] - x) * f.n[0] + (f.p[1] - z) * f.n[1]) / (e.n[0] * f.n[0] + e.n[1] * f.n[1]) // to its line from here, the two not quite parallel
				if (a > -0.1 && a < f.L + 0.1 && d > -0.05 && d < 0.15) gaps.push(d)
			}
		}
		return gaps
	})
}
export const inTheWay = (gaps, d) => gaps.filter(g => Math.abs(g - d) < CLEAR).length
export function parapetSteps(rings) {
	return partyGaps(rings).map(gaps => {
		const score = d => [inTheWay(gaps, d), -Math.min(0.02, ...gaps.map(g => Math.abs(g - d)))]
		return STEPS.map(d => [d, score(d)]).reduce((a, b) => b[1][0] < a[1][0] || (b[1][0] === a[1][0] && b[1][1] < a[1][1] - 1e-6) ? b : a)[0]
	})
}

// what a house is made of; h: its height, r: its seed
export function houseStyle(h, r) {
	const k = rand(r, 1)
	const kind = h >= 6.5 ? (k < 0.5 ? ASHLAR : k < 0.85 ? PLASTER : RUBBLE) : k < 0.12 ? ASHLAR : k < 0.55 ? PLASTER : RUBBLE
	const floors = Math.max(1, Math.round((h - 0.6) / (kind === ASHLAR ? 3.7 : 3.3))), fh = (h - 0.6) / floors
	const small = kind === RUBBLE, arched = rand(r, 2) < [0.75, 0.4, 0.1][kind]
	const w = small ? 0.75 + 0.2 * rand(r, 3) : 0.95 + 0.25 * rand(r, 3)
	return { kind, floors, fh, arched, w, wh: Math.min(small ? 1.25 : 1.9, fh - 1.45), bay: w + (small ? 2 : 1.35) + 0.5 * rand(r, 4), share: [0.95, 0.8, 0.5][kind], hang: [0.6, 0.45, 0.2][kind], boxes: rand(r, 5) < 0.45 }
}

// the look of a house copied from photos
function photoStyle(F, h, r) {
	const kind = ['ashlar', 'plaster', 'rubble'].indexOf(F.kind), floors = Math.max(...F.faces.map(f => f.rows.length), 1)
	const S = houseStyle(h, r), fh = (h - 0.6) / floors, w = 1.05
	const win = F.win || [1.15, 2.1] // a window's width and most height
	return { ...S, kind, floors, fh, w: F.win ? win[0] : w, win, even: F.even, arched: F.arched ?? F.faces.some(f => /[ab2F]/.test(f.rows.join(''))), wh: Math.min(F.win ? win[1] : 1.9, fh - 1.45), bay: F.bay || 3, hang: 0, share: F.even ? 9 : 0.7, frame: F.frame, col: F.col, wood: F.wood, rough: F.base === 'rubble', point: F.point, clean: F.clean }
}

// The richer parts (drawn by facadeKit.mjs): in `hang`, [part, storey, from, to, { ... }]; in a house's `top`, what runs along
// its walls or stands on its roof. Sizes in metres; from and to in bays, as for the others
export const TOPS = ['front', 'eaves', 'rail', 'frieze', 'bands', 'quoins', 'crenel']
export const RICH = { stone: { d: 0.9 }, brackets: { d: 0.75 }, order: {}, arcade: { d: 1.05 }, oriel: { d: 1.1 }, gable: {}, hood: {}, frame: {}, porch: { d: 4.5 }, crown: { back: 3.5 }, glass: {}, loggia: {}, gate: {}, iron: { d: 0.4 } }

// one copied front: the wall nearest to its point, with those that carry straight on from it, bays left to right as
// the street sees them; levels: its storeys' floors (absolute)
function layFront(face, walls, ground, roofs, id, top, base, S, fits, kit) {
	const outer = walls.filter(w => !w.ring), M = outer.length, [x, z] = face.p
	const off = w => { const u = Math.max(0, Math.min(w.L, (x - w.p[0]) * w.t[0] + (z - w.p[1]) * w.t[1])); return Math.hypot(w.p[0] + w.t[0] * u - x, w.p[1] + w.t[1] * u - z) }
	const at0 = outer.reduce((b, w, i) => off(w) < off(outer[b]) ? i : b, 0), run = [outer[at0]]
	const straight = (a, b) => a.t[0] * b.t[0] + a.t[1] * b.t[1] > 0.97 && !b.front
	if (!face.alone) for (let i = 1; i < M && straight(run[run.length - 1], outer[(at0 + i) % M]); i++) run.push(outer[(at0 + i) % M])
	if (!face.alone) for (let i = 1; i < M && !run.includes(outer[(at0 - i + M) % M]) && straight(outer[(at0 - i + M) % M], run[0]); i++) run.unshift(outer[(at0 - i + M) % M])
	const right = run[0].t[0] * run[0].n[1] - run[0].t[1] * run[0].n[0] > 0 ? 1 : -1 // does u run to the street's right?
	if (right < 0) run.reverse()
	const whole = run.reduce((s, w) => s + w.L, 0), pad = 0.35
	// two houses mapped as one outline share a wall: each face then keeps to its part of it
	const [from, to] = face.part || [0, 1], left = whole * from, total = whole * (to - from)
	for (const w of run) { w.front = true; w.open = true; w.bays = [] }
	// s metres from the left end of the part: its wall and place there, w wide kept off the joint between two walls
	const spot = (s, w = 0) => {
		s += left
		for (const k of run) { if (s <= k.L || k === run[run.length - 1]) { let u = right > 0 ? s : k.L - s; if (k.L > w + 0.6) u = Math.max(w / 2 + 0.3, Math.min(k.L - w / 2 - 0.3, u)); else if (w) return null; return { w: k, u, at: d => [k.p[0] + k.t[0] * u + k.n[0] * d, k.p[1] + k.t[1] * u + k.n[1] * d] } } s -= k.L }
	}
	let hi = -Infinity, lo = Infinity
	for (let k = 0; k <= 8; k++) { const g = ground(...spot(total * k / 8).at(0.35)); hi = Math.max(hi, g); lo = Math.min(lo, g) }
	const g0 = Math.max(base, (hi + lo) / 2), n = face.rows.length, fh = (top - 0.6 - g0) / n, level = f => g0 + f * fh
	const put = (part, q, y, more) => { const [px, pz] = q.at(0); fits.push({ part, x: px, y, z: pz, nx: q.w.n[0], nz: q.w.n[1], ...more }) }
	face.rows.forEach((row, f) => [...row].forEach((c, i) => {
		if (c === '.') return
		const W = (total - 2 * pad) / row.length, s = pad + (i + 0.5) * W, arch = /[Aab2BDSF]/.test(c), y = level(f)
		const one = (type, s, w, y0, h) => {
			w = Math.min(w, W - 0.45); const q = spot(s, w); if (!q) return
			const g = Math.max(...[-w / 2, 0, w / 2].map(e => ground(q.at(0.35)[0] + q.w.t[0] * e, q.at(0.35)[1] + q.w.t[1] * e))), way = type === DOOR || type === SHOP
			if (way) { const foot = g + 0.17; h = Math.min(h, y0 + h - foot); y0 = foot } // doors keep to the street, their heads to the storey
			else if (y0 < g + 0.4) { h -= g + 0.4 - y0; y0 = g + 0.4 }
			if (h < Math.max(0.6, arch ? w / 2 + 0.1 : 0) || y0 + h > top - 0.45) return
			if ([0.12, 0.5, 1].some(d => roofs(...q.at(d), id) > y0)) return
			if (q.w.openings.some(e => Math.abs(e.u - q.u) < (e.w + w) / 2 + 0.2 && e.y0 < y0 + h + 0.2 && y0 < e.y1 + 0.2)) return
			q.w.openings.push({ type, u: q.u, w, y0, y1: y0 + h, arch, point: arch && S.point })
			if (way) put('step', q, y0, { w: w + 0.5 })
		}
		const wh = Math.min(S.win[1], fh - 1.35), dh = Math.min(3.1, fh - 0.55), sill = y + 0.95 - Math.max(0, 0.35 - (fh - 3) * 0.3)
		if (c === '2') for (const e of [-1, 1]) one(f ? WINDOW : BARRED, s + e * Math.min(0.62, W * 0.24), Math.min(0.85, W * 0.36), sill, wh)
		else if (c === 'p') for (const e of [-1, 1]) one(f ? WINDOW : BARRED, s + e * Math.min(0.75, W * 0.24), Math.min(1.05, W * 0.36), sill, wh)
		else if (c === 'A') one(WINDOW, s, 2.2, sill, Math.min(3.6, fh - 1.35))
		else if (c === 'a' || c === 'r') one(WINDOW, s, S.win[0], sill, wh)
		else if (c === 'b' || c === 'q') one(BARRED, s, S.win[0], sill, wh)
		else if (c === 'B') one(BARRED, s, 1.8, y + 0.8, Math.min(2.3, fh - 1.2))
		else if (c === 'D' || c === 'd') one(DOOR, s, 1.45, y, dh)
		else if (c === 'S' || c === 's') one(SHOP, s, 2, y, dh)
		else if (c === 'F' || c === 'f') one(FRENCH, s, 1.15, y + 0.06, Math.min(2.6, fh - 0.6))
	}))
	for (const [part, f, a, b, o] of face.hang || []) {
		if (RICH[part] && (o || part !== 'balcony')) {
			const W = (total - 2 * pad) / face.rows[f].length, n = o || {}, w = n.w || (b - a) * W - 0.15, q = spot(pad + (a + b) / 2 * W), y = level(f) + (n.up || 0), [x, z] = q.at(0), to = n.to ?? f
			const e = { ...RICH[part], ...n, part, x, z, nx: q.w.n[0], nz: q.w.n[1], y, w, h: n.h || fh, fh }
			q.w.hung = true
			if (part === 'glass' || part === 'loggia' || part === 'gate') {
				const g = ground(...q.at(0.35)), y0 = part === 'gate' ? g + 0.17 : Math.max(g + 0.4, y + (n.sill ?? (part === 'glass' ? 0.8 : 0.06)))
				q.w.openings.push({ type: part === 'glass' ? GLASS : part === 'gate' ? DOOR : LOGGIA, u: q.u, w, y0, y1: level(to) + fh - (n.head ?? 0.6), arch: !!n.arch, point: !!n.arch && S.point, deep: part === 'loggia' ? n.deep || 1.2 : 0 })
				continue
			}
			if (part === 'iron') { put('balcony', q, y, { w, d: e.d }); continue }
			if (part === 'arcade') q.w.openings.push({ type: LOGGIA, u: q.u, w: w - 0.45, y0: y + 0.06, y1: y + fh - 0.45, arch: false, deep: 1 })
			if (part === 'oriel') { e.y1 = n.to === undefined ? top + (n.over || 0) : level(to) + fh + (n.over || 0); if (n.corner) { const s = n.corner === 'left' ? 0 : total, c = spot(s), k = s ? 1 : -1; e.x = c.w.p[0] + c.w.t[0] * (right > 0 ? (s ? c.w.L : 0) : (s ? 0 : c.w.L)); e.z = c.w.p[1] + c.w.t[1] * (right > 0 ? (s ? c.w.L : 0) : (s ? 0 : c.w.L)) } }
			if (part === 'oriel' && n.in) { const s = n.corner === 'left' ? 1 : -1; e.x += e.nz * s * n.in - e.nx * n.in; e.z += -e.nx * s * n.in - e.nz * n.in } // the corner bay's middle, drawn into the building
			if (part === 'order') { e.h = level(to) + fh - y - (n.head || 0); e.xs = (n.at || Array.from({ length: Math.round(b - a) + 1 }, (_, i) => a + i)).map(i => (i - (a + b) / 2) * W) }
			if (part === 'porch') e.g = Math.max(...[-w / 2, 0, w / 2].map(u => ground(q.at(e.d)[0] + q.w.t[0] * u, q.at(e.d)[1] + q.w.t[1] * u)), ground(...q.at(0.35)))
			if (part === 'gable' || part === 'crown') { e.y = top; e.h = n.h }
			kit.push(e); continue
		}
		const W = (total - 2 * pad) / face.rows[f].length, w = Math.min((b - a) * W - 0.15, 7.5), y = level(f)
		const q = spot(pad + (a + b) / 2 * W); q.w.hung = true
		if (part === 'columns') { for (let i = a; i <= b; i++) { const e = spot(Math.max(0.35, Math.min(total - 0.35, pad + i * W)), 0.4); if (e) put('column', e, y, { h: fh - 0.25 }) } } else put(part, q, y, part === 'box' ? { w, h: Math.min(3.1, fh - 0.15) } : { w })
	}
	const e = spot(0.22); put('pipe', e, ground(...e.at(0.2)), { h: top - 0.45 - ground(...e.at(0.2)) })
	// roofs over a rectangle behind this front, measured from its left end
	const l = run[0], end = right > 0 ? 0 : l.L
	for (const [part, o] of face.roof || []) kit.push({ ...o, part, x: l.p[0] + l.t[0] * end, z: l.p[1] + l.t[1] * end, nx: l.n[0], nz: l.n[1], y: top + (o.up || 0), w: total })
	return { g0, fh }
}

// what runs along every open wall of a house: `top`: see TOPS; front: along the copied walls only
function layTop(T, walls, top, base, S, roofs, id, kit) {
	const outer = walls.filter(w => !w.ring), M = outer.length
	outer.forEach((w, i) => {
		if (!w.open || w.L < 1.5 || T.front && !w.front) return
		const P = outer[(i + M - 1) % M], Q = outer[(i + 1) % M], sg = w.t[0] * w.n[1] - w.t[1] * w.n[0] > 0 ? 1 : -1
		const out = (a, b) => (a.n[0] * b.t[0] + a.n[1] * b.t[1]) < -0.3 ? 1 : 0 // does the outline turn away here, so that the two meet at a corner?
		const ep = P.open && out(P, w) ? 1 : 0, eq = Q.open && out(w, Q) ? 1 : 0, left = sg > 0
		const at = left ? w.p : [w.p[0] + w.t[0] * w.L, w.p[1] + w.t[1] * w.L], e = { x: at[0], z: at[1], nx: w.n[0], nz: w.n[1], w: w.L, e0: left ? ep : eq, e1: left ? eq : ep, y: top }
		const mid = [w.p[0] + w.t[0] * w.L / 2 + w.n[0] * 0.6, w.p[1] + w.t[1] * w.L / 2 + w.n[1] * 0.6]
		if (roofs(...mid, id) > top - 1) return
		if (T.eaves) kit.push({ ...e, part: 'eaves', ...T.eaves })
		if (T.rail) kit.push({ ...e, part: 'rail', d: T.eaves?.d || 0.1, h: T.rail })
		if (T.crenel) kit.push({ ...e, part: 'crenel', d: T.eaves?.d || 0.1, ...T.crenel })
		if (T.frieze) kit.push({ ...e, part: 'frieze', y: top - T.frieze })
		for (const f of T.bands || []) { // broken by what is glazed over several storeys
			const y = base + S.levels[f], cuts = w.openings.filter(o => o.y0 < y && o.y1 > y).map(o => { const u = left ? o.u : w.L - o.u; return [u - o.w / 2 - 0.16, u + o.w / 2 + 0.16] }).sort((a, b) => a[0] - b[0])
			let u = 0; for (const [a, b] of [...cuts, [w.L, w.L]]) { if (a - u > 0.1) { const tx = w.n[1], tz = -w.n[0]; kit.push({ ...e, part: 'band', y, x: e.x + tx * u, z: e.z + tz * u, w: a - u, e0: u ? 0 : e.e0, e1: a < w.L ? 0 : e.e1 }) } u = b }
		}
		if (T.quoins && w.L > 5) kit.push({ ...e, part: 'quoins', y0: base + 0.6 })
	})
}

// house: { id, P: [[x, z], ...] open ring, holes, h, base, foot, r }, ground(x, z), roofs: from roofIndex
// front: optional, a house of scripts/old_city_facades.json with its points projected: { h, kind, ..., faces: [{ p, rows, hang }] }
// returns { style, walls: [{ p, t, n, L, y0, y1, openings, open }], fits }: heights absolute, u along the wall from p;
// an opening: { type, u, w, y0, y1, arch }; a fitting: { part, x, y, z, nx, nz, ... }
export function layHouse(house, ground, roofs) {
	const { id, h, base, foot = 0, r } = house, S = house.front ? photoStyle(house.front, h, r) : houseStyle(h, r), top = base + h, walls = [], fits = [], kit = []
	let lot = 10; const roll = () => rand(r, ++lot)
	const rings = [house.P, ...(house.holes || [])]
	rings.forEach((P, ri) => {
		const o = (area(P) > 0 ? 1 : -1) * (ri ? -1 : 1)
		for (let i = 0; i < P.length; i++) {
			const p = P[i], q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1])
			if (L < 0.02) continue
			const t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [t[1] * o, -t[0] * o]
			const at = (u, d) => [p[0] + t[0] * u + n[0] * d, p[1] + t[1] * u + n[1] * d]
			// how high the neighbours stand against the wall round u
			const cover = (u, half) => { let c = -Infinity; for (const s of [-half, 0, half]) for (const d of [0.12, 0.5, 1]) c = Math.max(c, roofs(...at(Math.min(L - 0.05, Math.max(0.05, u + s)), d), id)); return c }
			const wall = { p, t, n, L, ring: ri, i, y0: house.from ? base + house.from : base + Math.min(0, foot) - 0.4, y1: top, openings: [], bays: [], open: false }
			walls.push(wall)
			const N = L < 2 * EDGE + S.w ? 0 : Math.max(1, Math.floor((L - 2 * EDGE) / S.bay)), W = N && (L - 2 * EDGE) / N
			const steps = Math.max(1, Math.ceil(L / 2)); let free = 0
			for (let k = 0; k < steps; k++) if (cover((k + 0.5) * L / steps, 0) < top - 1) free++
			wall.open = free / steps > 0.4
			for (let b = 0; b < N; b++) {
				const u = EDGE + (b + 0.5) * W, c = cover(u, S.w / 2 + 0.25)
				const g = Math.max(ground(...at(u - 0.6, 0.35)), ground(...at(u, 0.35)), ground(...at(u + 0.6, 0.35)))
				let view = 0 // m of open air in front
				for (const d of [1.5, 2.5, 3.5, 5, 7]) { if (roofs(...at(u, d)) > -Infinity) break; view = d }
				wall.bays.push({ u, W, c, g, view, street: c < g + 0.5 })
			}
		}
	})
	S.levels = Array.from({ length: S.floors }, (_, f) => f * S.fh)
	if (house.front) house.front.faces.forEach((face, i) => { const { g0, fh } = layFront(face, walls, ground, roofs, id, top, base, S, fits, kit); if (!i) { S.fh = fh; S.levels = Array.from({ length: S.floors }, (_, f) => g0 - base + f * fh) } })
	if (house.front?.top) layTop(house.front.top, walls, top, base, S, roofs, id, kit)
	// the way in: the bay with the most open air before it, of those with room for a door
	const doorH = Math.min(S.kind === ASHLAR ? 2.9 : 2.3, h - 0.9), room = b => b.street && b.g > base + Math.min(0, foot) - 0.3 && b.g + doorH + 0.5 < top
	let best = null
	for (const w of walls) if (!w.ring) for (const b of w.bays) if (room(b)) { const s = b.view + Math.min(w.L, 12) * 0.15 + roll() * 2; if (!best || s > best.s) best = { s, w, b } }
	if (best && !walls.some(w => w.openings.some(o => o.type === DOOR || o.type === SHOP))) best.b.door = true
	for (const w of walls) {
		const at = (u, d) => [w.p[0] + w.t[0] * u + w.n[0] * d, w.p[1] + w.t[1] * u + w.n[1] * d]
		const fit = (part, u, y, d, more) => { const [x, z] = at(u, d); fits.push({ part, x, y, z, nx: w.n[0], nz: w.n[1], ...more }) }
		// a box u ± half wide standing out by d from height y: clear of every house, its own too, and of heads below
		const clear = (u, half, d, y) => half < u && u < w.L - half && [[-half, d + 0.25], [half, d + 0.25], [0, d + 0.25], [-half, d / 2], [half, d / 2], [0, d + 1.4], [-half, d + 1.4], [half, d + 1.4]].every(([s, e]) => roofs(...at(u + s, e)) === -Infinity) && [-half, 0, half].every(s => ground(...at(u + s, d)) < y - 2.7)
		w.bays.forEach((b, bi) => {
			let floor = -Infinity // the top of what is below in this bay
			const add = (type, y0, y1, ww, arch) => { w.openings.push({ type, u: b.u, w: ww, y0, y1, arch }); floor = y1 }
			const shop = !S.even && !b.door && S.kind !== RUBBLE && b.view >= 5 && b.W > 2.3 && room(b) && roll() < 0.14
			if (b.door || shop) {
				const wide = shop ? Math.min(1.7, b.W - 0.7) : S.kind === ASHLAR ? 1.3 : 1.05, y0 = b.g + 0.17
				add(shop ? SHOP : DOOR, y0, y0 + doorH, wide, S.arched || shop)
				fit('step', b.u, y0, 0, { w: wide + 0.5 })
				if (b.view >= 3.5) for (const s of [-1, 1]) if (roll() < 0.4 && b.u + s * (wide / 2 + 0.5) > 0.3 && b.u + s * (wide / 2 + 0.5) < w.L - 0.3) { const pu = b.u + s * (wide / 2 + 0.5); fit('pot', pu, ground(...at(pu, 0.35)), 0.35, { s: 0.8 + 0.5 * roll() }) }
			}
			const column = roll() < S.hang && (bi === 0 || !w.bays[bi - 1].hung)
			for (let f = 0; f < S.floors; f++) {
				const y = base + S.levels[f], near = Math.max(b.g, b.c), any = roll(), a2 = roll(), a3 = roll()
				if (f && column && y > near + 0.4 && y > floor + 0.35 && S.fh > 2.75) {
					const boxed = S.boxes && S.fh > 2.95, d = boxed ? BOX : BALCONY, bw = Math.min(3.2, b.W + 0.5)
					if (bw > 1.9 && clear(b.u, bw / 2, d, y - 0.5)) {
						b.hung = true
						if (boxed) { fit('box', b.u, y, 0, { w: bw, h: Math.min(2.85, S.fh - 0.1) }); floor = y + S.fh - 0.1 }
						else { add(FRENCH, y + 0.06, y + Math.min(2.4, S.fh - 0.55), S.w, S.arched); fit(a2 < 0.4 && f === S.floors - 1 && S.fh > 3 ? 'canopy' : 'balcony', b.u, y, 0, { w: bw }) }
						continue
					}
				}
				const y0 = y + 0.95, y1 = y0 + S.wh
				if (S.wh < 0.6 || any > S.share * (b.view < 1.5 ? 0.45 : 1) || y0 < b.g + 0.75 || y0 < b.c + 0.3 || y0 < floor + 0.35 || y1 > top - 0.55) continue
				add(y0 < b.g + 2.6 ? BARRED : WINDOW, y0, y1, S.w, S.arched)
				if (!S.even && a2 < 0.16 && y0 > b.g + 2.4 && b.W > S.w + 1.2 && b.u + b.W / 2 < w.L - 0.4 && b.view >= 1.5 && !(w.bays[bi - 1]?.hung || column)) fit('ac', b.u + S.w / 2 + 0.52, y0 + 0.25, 0, { tint: a3 })
			}
		})
		if (!w.open || w.L < 4 || w.front) continue
		const end = w.bays[w.bays.length - 1], g0 = ground(...at(0.22, 0.2))
		if (w.bays[0] && w.bays[0].street && !w.bays[0].hung && roll() < 0.6) fit('pipe', 0.22, g0, 0, { h: top - 0.45 - g0 })
		if (end && end.street && end.view >= 2.5 && !end.hung && w.L > 6 && roll() < 0.4 && clear(w.L - 0.3, 0.2, 0.7, g0 + 3.2)) fit('lamp', w.L - 0.3, ground(...at(w.L - 0.3, 0.3)) + 3.3, 0, {})
	}
	// on the flat roof: a water tank, a dish
	const roof = top - (h >= 5 ? 0.8 : 0), P = house.P, m = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])
	const on = (x, z) => [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([a, b]) => inside(x + a, z + b, P) && !(house.holes || []).some(H => inside(x + a, z + b, H)) && roofs(x + a, z + b, id) < roof)
	for (const [part, share] of S.even ? [] : [['tank', 0.3], ['dish', 0.4]]) {
		if (roll() > share) continue
		const c = P[Math.floor(roll() * P.length)], f = 0.25 + 0.45 * roll(), x = c[0] + (m[0] - c[0]) * f, z = c[1] + (m[1] - c[1]) * f, a = part === 'dish' ? 0.6 + roll() * 0.5 : roll() * 6.28
		if (on(x, z)) fits.push({ part, x, y: roof, z, nx: Math.sin(a), nz: Math.cos(a) })
	}
	return { style: S, walls, fits, kit }
}

// what is seen of an opening from afar: a rectangle, an arch cut to three sides
export function plainOutline(o, grow = 0) {
	const a = o.w / 2 + grow, y0 = o.y0 - grow, y1 = o.y1 + grow, R = [[o.u - a, y0], [o.u + a, y0]]
	return R.concat(o.arch ? [[o.u + a, y1 - a], [o.u + a * 0.62, y1 - a * 0.05], [o.u - a * 0.62, y1 - a * 0.05], [o.u - a, y1 - a]] : [[o.u + a, y1], [o.u - a, y1]])
}

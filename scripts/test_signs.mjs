// The road signs and bus stops (src/signsCore.mjs): on made-up junctions each says what the street says; in the whole city none stands on a
// carriageway, in a junction, in a house or on another thing.
import { readFileSync } from 'node:fs'
import { streetSigns, roundShelters, PLATES, SHELTER } from '../src/signsCore.mjs'
import { lampPosts, POSTS, wallBy } from '../src/lampPostsCore.mjs'
import { hwOf } from '../src/streetsCore.mjs'
import { junctionAsphalt } from '../src/gores.mjs'
import { elevationProfiles } from '../src/elevationCore.mjs'

let bad = 0
const ok = (c, what) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', what) }
const flat = (x, z) => [x, z], has = (s, p) => s.plates.includes(PLATES.indexOf(p))
// ---- made up: x east, z south; a side street from the north ends on a main street
{
	const T = o => streetSigns({ roads: [{ k: 1, p: [[-200, 0], [0, 0], [200, 0]] }, { k: 2, p: [[0, -200], [0, 0]], ...o }] }, flat, { centre: [0, 1e5] })
	const A = T({}).signs, y = A.filter(s => has(s, 'yield') || has(s, 'stop'))
	ok(y.length === 1 && y[0].z < 0 && y[0].x < 0 && y[0].nz < -0.9, 'the side street gives way: one sign, on the right of those who come down it, facing them')
	ok(!A.some(s => has(s, 'noentry') || has(s, 'oneway')), 'two-way streets: no entry sign, no arrow')
	const B = streetSigns({ roads: [{ k: 2, p: [[-200, 0], [0, 0], [200, 0]] }, { k: 2, o: 1, p: [[0, -200], [0, 0]] }, { k: 2, o: 1, p: [[0, 0], [0, 200]] }] }, flat, { centre: [0, 1e5] }).signs, n = B.filter(s => has(s, 'noentry')), a = B.filter(s => s.plates.some(p => p > 8))
	ok(n.length <= 1 && n.every(s => s.z < 0 && s.nz > 0.9 && s.x > 0), 'no entry: at the end of the one-way street, facing the junction')
	ok(a.every(s => Math.abs(s.nz) > 0.9 ? false : s.nx < 0 ? has(s, 'straightright') : has(s, 'straightleft')), `arrows: eastward straight or right, westward straight or left (${a.length})`)
	const Z = streetSigns({ roads: [{ k: 2, p: [[-200, 0], [200, 0]] }], crossings: [[0, 0]] }, flat, { centre: [0, 1e5] }).signs
	ok(Z.length === 2 && Z.every(s => has(s, 'zebra') && Math.sign(s.nx) === Math.sign(s.x) && Math.sign(s.z) === -Math.sign(s.x)), 'a zebra: a sign each way, on the right, before it')
	const S = streetSigns({ roads: [{ k: 2, p: [[-200, 0], [200, 0]] }] }, flat, { centre: [0, 1e5], routes: [{ number: '12', stops: [{ name: 'A', lon: 0, lat: 9 }] }, { number: '5', stops: [{ name: 'A', lon: 0, lat: 9 }, { name: 'A', lon: 4, lat: -9 }] }] })
	ok(S.stops.length === 2 && S.stops.every(s => s.shelter && Math.sign(s.nz) === -Math.sign(s.z)) && S.stops[0].lines.join() === '5,12', 'a stop on either side, open to the street, its lines in order')
	const f = roundShelters(S.stops), s = S.stops[0], go = (a, b) => { const x = s.x + s.nz * a + s.nx * b, z = s.z - s.nx * a + s.nz * b, m = f(x, z, x, z); return b + (m ? m[0] * s.nx + m[1] * s.nz : 0) }
	ok(go(0, 0.3) > SHELTER.d / 2 + 0.3 && go(2, -0.2) > SHELTER.d / 2 + 0.3 && go(9, 0.3) === 0.3 && go(0, 2) === 2 && go(0, -2) === -2 && go(4.5, 0.3) > 0.3 && go(4.5, 0.3) < go(3, 0.3), 'who would walk through a shelter goes round before it, others straight on')
}
// ---- the city ----
{
	const at = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))), doc = at('roads'), KX = Math.cos(40.375 * Math.PI / 180) * 111320, proj = (lon, lat) => [(lon - 49.85) * KX, -(lat - 40.375) * 110540]
	const elev = elevationProfiles(doc, proj), G = new Map(), k = v => Math.floor(v / 24), put = (M, P, o, m = 0) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = k(Math.min(...X) - m); i <= k(Math.max(...X) + m); i++) for (let j = k(Math.min(...Z) - m); j <= k(Math.max(...Z) + m); j++) { const q = i * 65536 + j; M.get(q)?.push(o) ?? M.set(q, [o]) } }, got = (M, x, z) => M.get(k(x) * 65536 + k(z)) || []
	for (const b of at('buildings').buildings) { const P = b.r.slice(0, -1).map(p => proj(...p)); put(G, P, P) }
	const houses = (x0, z0, x1, z1) => new Set([...got(G, x0, z0), ...got(G, x1, z0), ...got(G, x0, z1), ...got(G, x1, z1)]), level = doc.roads.filter(r => r.p.length > 1 && !elev.of(r)), areas = junctionAsphalt(level, proj, hwOf, doc.minor || []), centre = proj(49.8367, 40.3708)
	const posts = lampPosts(doc, proj, { elev, houses, areas, centre }), off = posts.filter(p => p.up < 0.5).map(p => [p.x, p.z, POSTS[p.kind].r + 0.5])
	const t = performance.now(), { signs, stops } = streetSigns(doc, proj, { elev, houses, areas, centre, off, routes: at('bus_routes_osm').routes }), ms = performance.now() - t, sheds = stops.filter(s => s.shelter)
	console.log(`     ${signs.length} signs, ${stops.length} stops, ${sheds.length} with a shelter, in ${Math.round(ms)} ms: ${PLATES.map((p, i) => p + ' ' + signs.filter(s => s.plates.includes(i)).length).join(', ')}`)
	ok(signs.length > 8000 && stops.length > 900 && sheds.length > 400 && ms < 5000, 'the city has its signs and stops, and soon enough')
	const S = new Map(), A = new Map(), N = new Map(); let road = 0, corner = 0, house = 0, close = 0
	for (const r of level) { const P = r.p.map(p => proj(...p)); for (let i = 1; i < P.length; i++) put(S, [P[i - 1], P[i]], { a: P[i - 1], b: P[i], hw: hwOf(r) }, 20) }
	for (const P of areas) put(A, P, P)
	for (const p of posts) if (p.up < 0.5) put(N, [[p.x, p.z]], p, 1)
	const spots = [...signs, ...sheds.flatMap(s => [-1, 0, 1].flatMap(a => [-1, 1].map(b => ({ x: s.x + s.nz * a * SHELTER.l / 2 + s.nx * b * SHELTER.d / 2, z: s.z - s.nx * a * SHELTER.l / 2 + s.nz * b * SHELTER.d / 2 }))))]
	for (const p of spots) {
		for (const s of got(S, p.x, p.z)) { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], l = ex * ex + ez * ez; if (!l) continue; const q = Math.max(0, Math.min(1, ((p.x - s.a[0]) * ex + (p.z - s.a[1]) * ez) / l)); if (Math.hypot(p.x - s.a[0] - ex * q, p.z - s.a[1] - ez * q) < s.hw - 0.01) { road++; break } }
		if (got(A, p.x, p.z).some(P => wallBy(P, p.x, p.z).d < 0)) corner++
		if (got(G, p.x, p.z).some(P => wallBy(P, p.x, p.z).d < 0)) house++
		if (got(N, p.x, p.z).some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.3)) close++
	}
	ok(!road, `none on a carriageway (${road})`); ok(!corner, `none in a junction's corner (${corner})`); ok(!house, `none in a house (${house})`); ok(!close, `none at a lamp post (${close})`)
	ok(signs.every(s => Math.abs(Math.hypot(s.nx, s.nz) - 1) < 1e-6 && s.plates.length && s.plates.length < 3), 'every sign faces a way and has one plate or two')
	ok(stops.every(s => s.lines.length), 'every stop has a line')
}
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0)

// The rubbish containers (src/rubbishCore.mjs): by a made-up lane they stand at its edge and face it; in the whole city none stands on a
// carriageway, on a footpath, in a house, a park or a pitch, or at a lamp post or a tree, and there are about as many as the city says.
import { readFileSync } from 'node:fs'
import { rubbishSites, GREEN, GREEN_OPEN, ORANGE, PITCH, DEEP } from '../src/rubbishCore.mjs'
import { lampPosts, POSTS, wallBy } from '../src/lampPostsCore.mjs'
import { streetSigns, SHELTER } from '../src/signsCore.mjs'
import { hwOf } from '../src/streetsCore.mjs'
import { junctionAsphalt } from '../src/gores.mjs'
import { elevationProfiles } from '../src/elevationCore.mjs'

let bad = 0
const ok = (c, what) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', what) }
const corners = s => { const H = s.tiles * PITCH / 2; return [-1, -0.5, 0, 0.5, 1].flatMap(a => [-1, 0, 1].map(b => [s.x + s.tx * a * H + s.nx * b * DEEP, s.z + s.tz * a * H + s.nz * b * DEEP])) }
// ---- made up: a court's lane from west to east ----
{
	const T = o => rubbishSites({ roads: [], minor: [{ p: [[-150, 0], [150, 0]] }] }, (x, z) => [x, z], o)
	const A = T({}); ok(A.length >= 2 && A.length <= 3 && A.every(s => Math.abs(s.z) > 2.6 && Math.abs(s.z) < 4 && Math.sign(s.nz) === -Math.sign(s.z)), `along 300 m two or three places, at the lane's edge, facing it (${A.length})`)
	ok(A.every(s => s.boxes.length > 1 && s.boxes.length < 6 && s.boxes.every(b => corners(s).some(c => Math.hypot(c[0] - b.x, c[1] - b.z) < 1.3))), 'two to five containers, each on its place')
	ok(JSON.stringify(A) === JSON.stringify(T({})), 'the same each time')
	const M = T({ mapped: [[40, 5]] }); ok(M[0].mapped && Math.hypot(M[0].x - 40, M[0].z - 5) < 8, 'a mapped one is where it is mapped')
	const P = T({ shut: [[[-200, -50], [200, -50], [200, -1], [-200, -1]]] }); ok(P.length && P.every(s => s.z > 0), 'none in a park')
}
// ---- the city ----
{
	const at = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))), doc = at('roads'), KX = Math.cos(40.375 * Math.PI / 180) * 111320, proj = (lon, lat) => [(lon - 49.85) * KX, -(lat - 40.375) * 110540], ringM = r => r.map(p => proj(...p))
	const elev = elevationProfiles(doc, proj), k = v => Math.floor(v / 24), put = (M, P, o, m = 0) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = k(Math.min(...X) - m); i <= k(Math.max(...X) + m); i++) for (let j = k(Math.min(...Z) - m); j <= k(Math.max(...Z) + m); j++) { const q = i * 65536 + j; if (!M.has(q)) M.set(q, []); M.get(q).push(o) } }, got = (M, x, z) => M.get(k(x) * 65536 + k(z)) || []
	const G = new Map(); for (const b of at('buildings').buildings) { const P = b.r.slice(0, -1).map(p => proj(...p)); put(G, P, P) }
	const houses = (x0, z0, x1, z1) => new Set([...got(G, x0, z0), ...got(G, x1, z0), ...got(G, x0, z1), ...got(G, x1, z1)]), level = doc.roads.filter(r => r.p.length > 1 && !elev.of(r)), areas = junctionAsphalt(level, proj, hwOf, doc.minor || []), centre = proj(49.8367, 40.3708), shared = {}
	const posts = lampPosts(doc, proj, { elev, houses, areas, centre, shared }), lamps = posts.filter(p => p.up < 0.5).map(p => [p.x, p.z, POSTS[p.kind].r + 0.5]), { signs, stops } = streetSigns(doc, proj, { elev, houses, areas, centre, shared, off: lamps, routes: at('bus_routes_osm').routes })
	const detail = at('park_detail'), shut = [...at('green').parks.filter(p => p.k !== 3).map(p => p.r), ...['play', 'gyms', 'ponds'].flatMap(q => detail[q] || []), ...(detail.pitches || []).map(p => p.r), ...doc.plazas.map(p => p.r)].map(ringM)
	const off = [...lamps, ...signs.map(s => [s.x, s.z, 0.4]), ...stops.filter(s => s.shelter).map(s => [s.x, s.z, 2.8])], mapped = at('rubbish').spots.map(c => proj(...c))
	const same = (a, b) => JSON.stringify(a) === JSON.stringify(b); ok(same(lamps.length, lampPosts(doc, proj, { elev, houses, areas, centre }).filter(p => p.up < 0.5).length) && same(signs, streetSigns(doc, proj, { elev, houses, areas, centre, off: lamps, routes: at('bus_routes_osm').routes }).signs), 'lamps and signs are the same with the ground sorted once')
	const t = performance.now(), S = rubbishSites(doc, proj, { elev, houses, areas, centre, shared, off, shut, mapped }), ms = performance.now() - t, B = S.flatMap(s => s.boxes), new_ = B.filter(b => b.kind <= ORANGE), green = new_.filter(b => b.kind === GREEN || b.kind === GREEN_OPEN).length
	console.log(`     ${S.length} places (${S.filter(s => s.mapped).length} mapped, ${S.filter(s => !s.pad).length} without a pad), ${B.length} containers: ${green} green, ${new_.length - green} orange, ${B.length - new_.length} of zinc; ${S.filter(s => s.bags.length).length} with bags beside them; ${Math.round(ms)} ms`)
	ok(S.length > 2000 && S.length < 9000 && ms < 4000, 'the city has its places, and soon enough')
	ok(B.length / S.length > 2.7 && B.length / S.length < 4, `some three and a half to a place (${(B.length / S.length).toFixed(2)})`); ok(green / new_.length > 0.65 && green / new_.length < 0.85, `three green ones to an orange one (${(green / new_.length * 100).toFixed(0)} %)`)
	{ // the same with the houses as the page gives them, one of them as from the satellite
		const osm = at('buildings').buildings, P = S[0].boxes[0], gba = { n: 1, start: [0, 4], xz: [P.x - 2, P.z - 2, P.x + 2, P.z - 2, P.x + 2, P.z + 2, P.x - 2, P.z + 2] }, T = rubbishSites(doc, proj, { elev, city: { osm, gba }, areas, centre, shared, off, shut, mapped })
		ok(Math.abs(T.length - S.length) < 60 && !T.some(s => s.boxes.some(b => Math.hypot(b.x - P.x, b.z - P.z) < 2)) && !T.some(s => corners(s).some(([x, z]) => got(G, x, z).some(Q => wallBy(Q, x, z).d < 0))), `none in a house only the satellite has seen (${T.length})`)
	}
	const R = new Map(), A = new Map(), W = new Map(), N = new Map(), C = new Map(), n = { road: 0, corner: 0, path: 0, house: 0, shut: 0, thing: 0 }
	const lines = (M, L, hw) => { const P = L.map(p => proj(...p)); for (let i = 1; i < P.length; i++) put(M, [P[i - 1], P[i]], [P[i - 1], P[i], hw], hw + 1) }, on = (M, x, z) => got(M, x, z).some(([a, b, hw]) => { const ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez || 1, q = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l)); return Math.hypot(x - a[0] - ex * q, z - a[1] - ez * q) < hw })
	for (const r of level) lines(R, r.p, hwOf(r)); for (const m of doc.minor) lines(R, m.p, 2.2); for (const p of doc.paths) lines(W, p.p, 1.2); for (const P of areas) put(A, P, P); for (const P of shut) if (P.length > 2) put(C, P, P); for (const o of off) put(N, [[o[0], o[1]]], o, 3)
	for (const s of S) for (const [x, z] of corners(s)) { if (on(R, x, z)) n.road++; if (on(W, x, z)) n.path++; for (const [M, q] of [[A, 'corner'], [G, 'house'], [C, 'shut']]) if (got(M, x, z).some(P => wallBy(P, x, z).d < 0)) n[q]++; if (got(N, x, z).some(o => Math.hypot(o[0] - x, o[1] - z) < o[2])) n.thing++ }
	for (const [q, what] of [['road', 'on a carriageway or a lane'], ['corner', "in a junction's corner"], ['path', 'on a footpath'], ['house', 'in a house'], ['shut', 'in a park, on a pitch or a square'], ['thing', 'at a lamp post, a sign or a bus stop']]) ok(!n[q], `none ${what} (${n[q]})`)
}
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0)

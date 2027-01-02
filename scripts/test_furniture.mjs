// The street lamps' posts (src/lampPostsCore.mjs), on a few made-up streets and on the whole city: none on a carriageway, in a
// junction, in a house or beside another; each lantern over the street's side; the wires of the lanes go from pole to pole.
import { readFileSync } from 'node:fs'
import { lampPosts, POSTS, POLE, GRAND, LOOP, wallBy, LANE_GAP } from '../src/lampPostsCore.mjs'
import { hwOf } from '../src/streetsCore.mjs'
import { junctionAsphalt } from '../src/gores.mjs'
import { elevationProfiles } from '../src/elevationCore.mjs'

let bad = 0
const ok = (c, what) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', what) }
const flat = (x, z) => [x, z]

// ---- made up ----
{
	const two = lampPosts({ roads: [{ k: 2, p: [[0, 0], [300, 0]] }] }, flat), hw = hwOf({ k: 2 })
	ok(two.length >= 8 && two.every(p => Math.abs(p.z) > hw && Math.abs(p.hz) < Math.abs(p.z)), `a street: ${two.length} posts beside it, their lanterns towards it`)
	ok(two.some(p => p.z > 0) && two.some(p => p.z < 0) && two.every((p, i) => !i || Math.sign(p.z) !== Math.sign(two[i - 1].z)), 'on both sides in turn')
	const one = lampPosts({ roads: [{ k: 1, o: 1, p: [[0, 0], [300, 0]] }] }, flat)
	ok(one.length && one.every(p => p.z > 0), 'a one-way half: on the right of the traffic')
	const lane = lampPosts({ roads: [{ k: 3, n: 1, p: [[0, 0], [300, 0]] }] }, flat), tied = lane.filter(p => p.next >= 0)
	ok(lane.every(p => p.kind === POLE && Math.sign(p.z) === Math.sign(lane[0].z)) && tied.length === lane.length - 1, `a lane: ${lane.length} poles on one side, wires between all`)
	ok(tied.every(p => Math.abs(Math.hypot(lane[p.next].x - p.x, lane[p.next].z - p.z) - LANE_GAP) < 13), 'their spans as long as meant')
	const cross = { roads: [{ k: 2, p: [[0, 0], [300, 0]] }, { k: 2, p: [[150, -150], [150, 150]] }] }, X = lampPosts(cross, flat)
	ok(X.every(p => Math.abs(p.z) > hw || Math.abs(p.x - 150) > hw), 'none on the street that crosses')
	const wall = [[20, hw + 0.2], [280, hw + 0.2], [280, hw + 20], [20, hw + 20]], H = lampPosts({ roads: [{ k: 2, p: [[0, 0], [300, 0]] }] }, flat, { houses: () => [wall] })
	ok(H.length && H.every(p => wallBy(wall, p.x, p.z).d > POSTS[p.kind].r), 'none in a house at the kerb: over to the other side')
	const tree = lampPosts({ roads: [{ k: 2, p: [[0, 0], [300, 0]] }] }, flat, { off: two.map(p => [p.x, p.z, 0.5]) })
	ok(tree.length === two.length && tree.every(p => two.every(q => Math.hypot(p.x - q.x, p.z - q.z) > 0.5)), 'beside a trunk: moved along, none lost')
	ok(!lampPosts({ roads: [{ k: 2, p: [[0, 0], [300, 0]] }] }, flat, { skip: () => true }).length, 'none where the place has its own')
	const far = lampPosts({ roads: [{ k: 0, o: 1, p: [[0, 9000], [300, 9000]] }] }, flat), high = lampPosts({ roads: [{ k: 2, p: [[0, 0], [300, 0]] }] }, flat, { elev: { of: () => ({ h: () => 6 }) } })
	ok(far.every(p => p.kind === LOOP) && two.every(p => p.kind === GRAND), 'the kind by rank and by the way to the centre')
	ok(high.length && high.every(p => p.up === 6), 'on a bridge: on its deck')
}

// ---- the city ----
{
	const at = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url))), doc = at('roads'), KX = Math.cos(40.375 * Math.PI / 180) * 111320, proj = (lon, lat) => [(lon - 49.85) * KX, -(lat - 40.375) * 110540]
	const elev = elevationProfiles(doc, proj), G = new Map(), k = v => Math.floor(v / 24), put = (M, P, o, m = 0) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = k(Math.min(...X) - m); i <= k(Math.max(...X) + m); i++) for (let j = k(Math.min(...Z) - m); j <= k(Math.max(...Z) + m); j++) { const c = i * 65536 + j; if (!M.has(c)) M.set(c, []); M.get(c).push(o) } }, got = (M, x, z) => M.get(k(x) * 65536 + k(z)) || []
	for (const b of at('buildings').buildings) { const P = b.r.slice(0, -1).map(p => proj(...p)); put(G, P, P) }
	const houses = (x0, z0, x1, z1) => new Set([...got(G, x0, z0), ...got(G, x1, z0), ...got(G, x0, z1), ...got(G, x1, z1)]), level = doc.roads.filter(r => r.p.length > 1 && !elev.of(r)), areas = junctionAsphalt(level, proj, hwOf, doc.minor || [])
	const t = performance.now(), L = lampPosts(doc, proj, { elev, houses, areas, centre: proj(49.8367, 40.3708) }), ms = performance.now() - t
	console.log(`     ${L.length} posts in ${Math.round(ms)} ms, by kind ${POSTS.map((_, i) => L.filter(p => p.kind === i).length).join(', ')}`)
	ok(L.length > 70000 && ms < 5000, 'the city has its lamps, and soon enough')
	const S = new Map(), A = new Map(), N = new Map(); let road = 0, corner = 0, house = 0, close = 0, lit = 0
	for (const r of level) { const P = r.p.map(p => proj(...p)); for (let i = 1; i < P.length; i++) put(S, [P[i - 1], P[i]], { a: P[i - 1], b: P[i], hw: hwOf(r) }, 20) }
	for (const P of areas) put(A, P, P)
	for (const p of L) {
		if (p.up < 0.5) {
			for (const s of got(S, p.x, p.z)) { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], l = ex * ex + ez * ez; if (!l) continue; const q = Math.max(0, Math.min(1, ((p.x - s.a[0]) * ex + (p.z - s.a[1]) * ez) / l)); if (Math.hypot(p.x - s.a[0] - ex * q, p.z - s.a[1] - ez * q) < s.hw) { road++; break } }
			if (got(A, p.x, p.z).some(P => wallBy(P, p.x, p.z).d < 0)) corner++
			if (got(G, p.x, p.z).some(P => wallBy(P, p.x, p.z).d < 0)) house++
		}
		if (Math.abs(Math.hypot(p.hx - p.x, p.hz - p.z) - POSTS[p.kind].out) > 1e-6) lit++
		for (const q of got(N, p.x, p.z)) if (Math.abs(q.up - p.up) < 0.5 && Math.hypot(p.x - q.x, p.z - q.z) < 5) { close++; break }
		put(N, [[p.x, p.z]], p)
	}
	ok(!road, `none on a carriageway (${road})`); ok(!corner, `none in a junction's corner (${corner})`); ok(!house, `none in a house (${house})`); ok(!close, `none within 5 m of another (${close})`); ok(!lit, 'every lantern at the end of its arm')
	ok(L.every(p => p.next < 0 || L[p.next].kind === POLE && Math.hypot(L[p.next].x - p.x, L[p.next].z - p.z) < 62), 'no wire longer than 62 m')
}
console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0)

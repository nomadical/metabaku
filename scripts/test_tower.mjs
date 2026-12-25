#!/usr/bin/env node
// The Maiden Tower can be gone into on foot (src/maidenCore.mjs): by walk.mjs' rules (a body 0.41 m in radius and
// 1.83 m tall that climbs steps of up to 0.46 m) the way from the street up the flight, through the door and down
// to the hall's floor is open, and the wall still keeps everyone else out.
//   node scripts/test_tower.mjs
import { solids, withTower, heard, at, OUT, IN, R, RI, SILL, FLOOR, CEIL } from '../src/maidenCore.mjs'

const RADIUS = 16 * 0.0254, HULL = 72 * 0.0254, STEP = 18 * 0.0254
const inRing = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c }
const ringDist = (x, z, P) => {
	let m = Infinity
	for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
		const [x1, z1] = P[j], [x2, z2] = P[i], dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1)))
		m = Math.min(m, Math.hypot(x - x1 - dx * t, z - z1 - dz * t))
	}
	return m
}
const S = solids(), over = (c, x, z, r) => inRing(x, z, c.P) || ringDist(x, z, c.P) < r
const blocked = (x, z, y) => S.some(c => c.top > y + STEP && c.bottom < y + HULL && over(c, x, z, RADIUS))
const floorAt = (x, z, maxY) => S.reduce((f, c) => c.top <= maxY + 1e-3 && c.top > f && over(c, x, z, RADIUS * 0.5) ? c.top : f, 0)

let failed = 0
const check = (ok, what) => { if (!ok) { failed++; console.error('FAIL', what) } }

// the way in: along the middle of the flight outside, through the passage, along the flight inside, onto the floor
const way = [], ro = (R + OUT.r1) / 2, ri = (IN.r0 + RI) / 2
for (let a = OUT.landing + (OUT.steps + 3) * OUT.da; a > 0; a -= 0.004) way.push(at(ro, a))
for (let x = -ro; x < -ri; x += 0.05) way.push([x, 0])
for (let a = 0; a < IN.landing + (IN.steps + 1) * IN.da; a += 0.01) way.push(at(ri, a))
for (let k = 0; k <= 20; k++) { const [x, z] = way[way.length - 1]; way.push([x * 0.93, z * 0.93]) }
let y = 0, top = 0, stuck = null
for (const [x, z] of way) {
	if (blocked(x, z, y)) { stuck = [x, z, y]; break }
	const f = floorAt(x, z, y + STEP)
	if (f > y || y - f <= STEP) y = f // steps up, and down again without a fall
	else { stuck = [x, z, y, 'a drop of ' + (y - f).toFixed(2)]; break }
	top = Math.max(top, y)
}
check(!stuck, 'the way in is blocked at ' + JSON.stringify(stuck?.map(v => typeof v === 'number' ? +v.toFixed(2) : v)))
check(Math.abs(top - SILL) < 1e-6, `the flight tops out at the sill (${top})`)
check(Math.abs(y - FLOOR) < 1e-6, `and the way ends on the hall's floor (${y})`)

// no other way through the wall: round the drum at every height a walker could stand at
for (const yy of [0, 1, 2, SILL, 6, 12, 20]) for (let k = 0; k < 720; k++) {
	const a = k / 720 * Math.PI * 2, [x, z] = at((R + RI) / 2, a)
	if (Math.abs(z) < 0.56 && x < 0 && yy >= SILL - STEP && yy < 5) continue // the passage itself
	if (!blocked(x, z, yy)) { check(false, `the wall is open at ${a.toFixed(2)} rad, ${yy} m up`); break }
}
check(blocked(0, 0, CEIL + 1), 'nobody flies about in the drum above the hall')
check(!blocked(0, 0, FLOOR), 'the middle of the floor is free')

// colliders in the city: the tower's own outline goes, its neighbours stay, heights from the street there
const city = [{ P: [[90, 40], [110, 40], [110, 60], [90, 60]], holes: [], bottom: 0, top: 28 }, { P: [[200, 0], [210, 0], [210, 10]], holes: [], bottom: 0, top: 9 }]
const w = withTower(city, 100, 50, 7)
check(w.length === 1 + S.length && w[0] === city[1], 'withTower replaces the outline the axis stands in')
check(w.every((c, i) => !i || (c.top - 7 <= 30 && c.P.every(p => Math.hypot(p[0] - 100, p[1] - 50) < 20))), 'and puts the tower where it stands')

// what is heard: all of it in the hall, the thump through the wall, nothing far off
const hall = heard(0, FLOOR + 1.6, 0), street = heard(-20, 1.6, 0), behind = heard(14, 1.6, 0), far = heard(300, 1.6, 0)
check(hall.in === 1 && hall.open === 1 && hall.level === 1, 'in the hall')
check(street.level > 0.2 && street.open < 0.4 && behind.open === 0 && behind.level > 0.2, 'muffled outside')
check(far.level === 0, 'silent far away')
const pass = heard(-6, SILL + 1.6, 0)
check(pass.open > street.open && pass.open < 1, 'opening up along the passage')

console.log(failed ? `${failed} failed` : `ok: ${way.length} steps of the way in, ${S.length} solids`)
process.exit(failed ? 1 : 0)

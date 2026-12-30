// Checks the relief front of the house with five tall arches (src/tallArchesCore.mjs): node scripts/test_tall_arches.mjs
import fs from 'node:fs'
import * as K from '../src/tallArchesCore.mjs'
import * as N from '../src/nizamiCore.mjs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const load = () => JSON.parse(fs.readFileSync(new URL('../data/buildings.json', import.meta.url))).buildings, H = N.HOUSES.find(h => h.relief === 'tall')
const house = B => B.find(b => N.inside(H.at, b.r.slice(0, -1).map(N.toLocal))), ring = house(load())?.r.slice(0, -1).map(N.toLocal)
ok('the house is on the map', !!ring)
ok('its front ends where the map has corners', [K.A, K.B].every(p => ring.some(q => far(p, q) < 0.2)))
ok('and is the wall the shops are listed on', far(K.A, H.walls[0].a) < 1e-6 && far(K.B, H.walls[0].b) < 1e-6 && H.walls[0].bays.length === K.bays.length)
ok('it faces the street', !N.inside(((b) => [b.p[0] + b.n[0], b.p[1] + b.n[1]])(K.bend(K.END / 2)), ring))
ok('the piers are on the front', K.piers[0] - K.PIER / 2 > 0.3 && K.piers.at(-1) + K.PIER / 2 < K.END - 0.3)
ok('no opening meets a pier', K.bays.every(b => [b.shop, b.tall, b.attic].every(o => K.piers.every(p => o.x1 < p - K.PIER / 2 - 0.3 || o.x0 > p + K.PIER / 2 + 0.3))))
ok('the storeys follow each other', K.bays.every(b => b.shop.y1 < K.Y.ledge && b.tall.y0 === K.Y.sill && b.tall.y1 < K.Y.cap && b.attic.y0 > K.Y.cornice && b.attic.y1 < K.Y.hood))
{ // the roof behind stays under the attic, and phones, which keep the plain front, keep the map's height
	const a = load(), b = load(), was = house(a).h; N.prepare(a, [], { relief: true }); N.prepare(b, [])
	ok('the roof is lower than the attic in front of it', house(a).h > K.Y.cornice && house(a).h <= K.Y.step, house(a).h); ok('on phones it is as the map has it', house(b).h === was, house(b).h)
}
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0)

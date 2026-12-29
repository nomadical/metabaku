// Draws the front of the four-storey house over the passage (layout and sources: passageHouseCore.mjs) with the parts of the
// house of scrolls next to it, which is one work with it.
import * as THREE from 'three'
import * as K from './passageHouseCore.mjs?v=1'
import { SKIN } from './reliefKitCore.mjs?v=1'
import { TINT, potted } from './grooved.mjs?v=1'
import { street, storeys, pipe } from './scrollHouse.mjs?v=1'
import { builder, finish, scroll, cooler, foliage, TRIMS, IRON, CARVED, PAINTED, GLOWING, METAL } from './reliefKit.mjs?v=2'

const S = SKIN, Y = K.Y
export function buildPassageHouse({ at, y }) { // as reliefKit.mjs' finish()
	const near = builder(K.STRIP), far = builder(K.STRIP, false), panes = []
	near.tint = far.tint = TINT; draw(near, panes); draw(far, [])
	const house = finish(K.STRIP, { near, far, panes, at, y, wash: [5.2, Y.f2, 9], deep: 4.3 }); house.group.name = 'passage-house'; return house
}
function draw(G, panes) {
	const near = G.fine; street(G, K); storeys(G, K, panes)
	// a key stone over every opening, a lantern on every other pier
	for (const h of K.ground) scroll(G, h.x, Y.open + 0.06, 0.26, 0.5, 0.24)
	for (const i of [0, 2, 4]) { const x = (K.ground[i].x1 + K.ground[i + 1].x0) / 2; G.as(METAL, IRON); G.box(x - 0.05, x + 0.05, 2.98, 3.2, S + 0.08, S + 0.13); G.box(x - 0.015, x + 0.015, 3.13, 3.16, S + 0.1, S + 0.4); G.geo(new THREE.ConeGeometry(0.15, 0.14, near ? 8 : 4).translate(x, 3.09, S + 0.4)); for (const a of near ? [0, 1, 2, 3, 4, 5] : []) G.box(x + 0.095 * Math.cos(a * Math.PI / 3) - 0.007, x + 0.095 * Math.cos(a * Math.PI / 3) + 0.007, 2.72, 3.03, S + 0.4 + 0.095 * Math.sin(a * Math.PI / 3) - 0.007, S + 0.4 + 0.095 * Math.sin(a * Math.PI / 3) + 0.007); G.geo(new THREE.CylinderGeometry(0.1, 0.07, 0.04, near ? 8 : 4).translate(x, 2.71, S + 0.4)); G.as(GLOWING, 0xffdfa6); G.geo(new THREE.CylinderGeometry(0.07, 0.055, 0.26, near ? 10 : 4).translate(x, 2.87, S + 0.4)) }
	for (const x of [0.16, 12.3, K.END - 0.2]) pipe(G, x)
	;[[4.4, 7.2], [16.3, 11.1], [20.3, 7.4], [8.2, 14.6]].forEach(([x, y], i) => cooler(G, x, y, i + 3))
	if (near) { G.as(PAINTED, 0xb9a988); for (const h of K.ground) for (const x of [h.x0 - 0.4, h.x1 + 0.4]) if (x > 0.4 && x < K.END - 0.5) G.box(x - 0.16, x + 0.16, 3.72, 3.8, S + 0.1, S + 0.34) } // small floodlights
	for (const [i, f] of [[2, 2], [5, 2], [0, 3]]) { const b = K.balconies.find(b => b.i === i && b.f === f), z = S + b.out - 0.42, y = Y['f' + f]; for (const s of [-1, 1]) { const x = b.x + s * (b.w / 2 - 0.5); G.as(PAINTED, 0x9a5638); G.box(x - 0.28, x + 0.28, y, y + 0.2, z - 0.1, z + 0.1); foliage(G, near ? 170 : 50, i * 7 + f + s, (p, q, r) => [x + (p - 0.5) * 0.6, y + 0.2 + q * 0.3, z + (r - 0.5) * 0.26], 0.045) } } // geraniums in boxes
	for (const [i, x] of [0.62, 8.3, 16.28, 23.95].entries()) potted(G, x, 0.95, i + 41)
	G.as(CARVED, TRIMS)
}

// node scripts/test_walk_start.mjs — a walk starts on a street's pavement or a footpath, not in a yard
import assert from 'node:assert/strict'
import { createWalkStart } from '../src/walkStart.mjs'

const road = (z, hw = 4) => ({ P: [[-100, z], [100, z]], hw, off: hw + 1.2 })
const path = { P: [[30, -100], [30, 100]], hw: 0, off: 0 }
const at = (p, x, z) => assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-6, JSON.stringify(p))

// a yard 30 m from a street: its near pavement first, then the far one
let s = createWalkStart([road(0)])(0, 30, 60)
at(s[0], 0, 5.2); at(s[1], 0, -5.2)
// looking at the carriageway itself: beside it
at(createWalkStart([road(0)])(0, 1, 60)[0], 0, 5.2)
// too far off, or meant to the spot
assert.equal(createWalkStart([road(0)])(0, 30, 20).length, 0)
assert.equal(createWalkStart([road(0)])(0, 30, 0).length, 0)
// a footpath that is nearer
at(createWalkStart([road(0), path])(20, 30, 60)[0], 30, 30)
// two carriageways side by side: never in the other's traffic
for (const p of createWalkStart([road(0), road(9)])(0, 30, 60)) assert.ok(Math.abs(p.z) > 4 && Math.abs(p.z - 9) > 4, JSON.stringify(p))
// on a square: where one looks
assert.equal(createWalkStart([road(0)], [[[-20, 10], [20, 10], [20, 50], [-20, 50]]])(0, 30, 60).length, 0)
console.log('ok')

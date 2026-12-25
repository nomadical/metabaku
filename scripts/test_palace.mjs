#!/usr/bin/env node
// Checks that the Palace of the Shirvanshahs can be walked (src/shirvanshahsCore.mjs), with walk.mjs's own sizes:
//   node scripts/test_palace.mjs
import { palaceSolids, COURTS, UPPER, LOWER, BATH } from '../src/shirvanshahsCore.mjs'
import { ground, stand, walker } from './lib/walker.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
for (const [name, x, z, y] of [['upper', -1395, 995, UPPER], ['lower', -1455, 985, LOWER], ['bath-house', -1475, 980, BATH]]) check(`the ${name} court is level where the model asks for it`, Math.abs(ground(x, z) - y) < 0.011, ground(x, z).toFixed(2))
check('three courts', COURTS.length === 3)

const solids = stand(palaceSolids()), walk = walker(solids)
check('every solid is whole', solids.every(c => c.top > c.bottom && c.P.flat().every(Number.isFinite)), solids.length + ' solids')
const goes = (what, P, y, by = 0.5) => { const r = walk(P); check(what, !r.stop && Math.abs(r.y - y) < by, r.stop ? 'stopped at ' + r.stop : r.y.toFixed(2)) }
goes('in at the lane gate, along the passage, down the steps to the lower court', [[-1432.8, 954], [-1432.8, 964], [-1436.5, 968.5], [-1445.7, 968.5], [-1445.7, 977.5], [-1449, 980], [-1452, 982]], LOWER)
goes('and back up', [[-1452, 982], [-1449, 980], [-1445.7, 977.5], [-1445.7, 968.5], [-1436.5, 968.5], [-1432.8, 964]], UPPER)
goes('from the lane gate to the residence portal', [[-1432.8, 954], [-1432.8, 964], [-1425, 971.5], [-1413.2, 970.6]], UPPER)
goes('through the south door into the Divankhana court, and round it', [[-1418.9, 962], [-1418.9, 954.6], [-1424.8, 954.6], [-1425.6, 939], [-1410.2, 938.6], [-1410.2, 952]], UPPER)
goes('up the steps to the rotunda, and round its gallery', [[-1410.2, 953.85], [-1417, 953.85], [-1417, 951.7], [-1413.6, 950.4], [-1412.2, 947]], UPPER + 1.6)
goes('past the residence to the Bakuvi tomb and the east portal', [[-1428, 975], [-1428, 988], [-1414, 996], [-1399, 996], [-1392, 995], [-1372.5, 989.4]], UPPER)
check('a wall stops you', !!walk([[-1428, 966], [-1405, 966]]).stop)
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)

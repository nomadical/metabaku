// node scripts/test_station_labels.mjs: which metro names show (src/stationLabels.mjs)
import { reach, pickNames } from '../src/stationLabels.mjs'
let bad = 0
const ok = (what, v) => { console.log((v ? 'ok   ' : 'FAIL ') + what); if (!v) bad++ }
const at = (x, d, y = 100) => ({ x, y, w: 80, d }), n = a => a.filter(Boolean).length
ok('on foot, stations across the city have no name', n(pickNames([at(100, 900), at(400, 3000), at(700, 8000)], 2)) === 0)
ok('on foot, the station at hand has', pickNames([at(100, 90), at(400, 3000)], 2).join() === 'true,false')
ok('from above, all that fit', n(pickNames([at(100, 900), at(400, 3000), at(700, 8000)], 620)) === 3)
ok('of two over each other the nearer', pickNames([at(100, 3000), at(130, 900)], 620).join() === 'false,true')
ok('one above the other both', n(pickNames([at(100, 3000, 100), at(100, 900, 140)], 620)) === 2)
ok('behind the camera none', n(pickNames([null, at(100, 900)], 620)) === 1)
ok('a name that shows stays when another comes a little nearer', pickNames([at(100, 1000), at(130, 950)], 620, [true, false]).join() === 'true,false')
ok('reach grows with height', [0, 40, 100, 200, 400, 500, 2000].every((h, i, a) => !i || reach(h) >= reach(a[i - 1])))
process.exit(bad ? 1 : 0)

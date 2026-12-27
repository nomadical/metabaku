#!/usr/bin/env node
// Checks data/kiosks.json against the city's data: nothing in the way, none touching, facing their street.
//   node scripts/test_kiosks.mjs
import { city } from './lib/kioskGround.mjs'
let bad = 0
const none = (what, l) => { if (l.length) bad++; console.log(l.length ? 'FAIL' : 'ok  ', what, l.length ? `${l.length}, first ${JSON.stringify(l[0])}` : '') }
const C = city(), K = C.read('data/kiosks.json').kiosks.map(k => ({ k, p: C.pt(k) }))
console.log(K.length + ' kiosks')
none('there are kiosks', K.length > 80 ? [] : [K.length])
none('nothing stands in their way', K.map(({ k, p }) => [k, C.trouble(p, k[2])]).filter(t => t[1]))
none('each faces a street close by', K.filter(({ k, p }) => { const s = C.street(...p); return !s || Math.sin(k[2]) * -s.side[0] + Math.cos(k[2]) * -s.side[1] < 0.9 }).map(q => q.k))
none('no two are close together', K.filter((a, i) => K.some((b, j) => j < i && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < 60)).map(q => q.k))
none('the sorts exist', K.filter(({ k }) => !(Number.isInteger(k[3]) && k[3] >= 0 && k[3] < 8)).map(q => q.k))
process.exit(bad ? 1 : 0)

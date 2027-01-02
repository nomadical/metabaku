// treeKinds.mjs: what the trees are that only satellite photos know
import fs from 'node:fs'
import { KINDS, kindOf, greenOf } from '../src/treeKinds.mjs'
let bad = 0
const ok = (what, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', what, more) }
const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7), T = Array.from({ length: 60000 }, () => { const h = 3 + 15 * R() ** 2; return { x: (R() - 0.5) * 30000, z: (R() - 0.5) * 30000, h, r: Math.min(1.4 + 6 * R(), 0.45 * h + 1.2) } })
for (const t of T) t.k = kindOf(t.x, t.z, t.h, t.r)
const n = {}; for (const t of T) n[t.k] = (n[t.k] || 0) + 1
ok('every kind has a number the leaves know', T.every(t => KINDS.includes(t.k)), JSON.stringify(n))
ok('the same tree each time', T.every(t => kindOf(t.x, t.z, t.h, t.r) === t.k))
ok('pines are the most, none has more than half', Object.entries(n).every(([k, v]) => v <= n.pine && v < T.length / 2))
ok('no olive above 6.5 m, no shrub above 3.2, no wide cypress', T.every(t => (t.k !== 'olive' || t.h <= 6.5) && (t.k !== 'shrub' || t.h < 3.2) && (t.k !== 'cypress' || t.r < 0.2 * t.h + 0.3)))
let same = 0, by = 0
for (const t of T.slice(0, 20000)) { if (kindOf(t.x + 4, t.z, t.h, t.r) === t.k) same++; if (kindOf(t.x + 900, t.z, t.h, t.r) === t.k) by++ }
ok('neighbours are mostly of one kind, trees far apart are not', same / 20000 > 0.5 && same > by * 1.5, `${(same / 200).toFixed(0)} % against ${(by / 200).toFixed(0)} %`)
ok('foliage is green and dark enough', T.every(t => { const [h, s, l] = greenOf(t.k, t.x, t.z); return h > 0.18 && h < 0.36 && s > 0 && s <= 1 && l > 0.07 && l < 0.3 }))
// the sheet's pictures: as many as the kinds use
const src = fs.readFileSync(new URL('../src/leafTrees.mjs', import.meta.url), 'utf8'), cells = +src.match(/CELLS = (\d+)/)[1], from = [...src.match(/const FROM = \{(.*)\}/)[1].matchAll(/(\w+): \['(\w+)', (\d), (\d)\]/g)]
ok('borrowed kinds point at pictures on the sheet and at kinds there are', from.length === 4 && from.every(m => +m[4] < cells && KINDS.includes(m[1]) && KINDS.includes(m[2])))
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0)

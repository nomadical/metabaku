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
// the shapes and the sheet's pictures: every kind but the palm and the shrub (grown in the page) has its own in the file, on a picture there is
const src = fs.readFileSync(new URL('../src/leafTrees.mjs', import.meta.url), 'utf8'), cells = +src.match(/CELLS = (\d+)/)[1]
const bin = fs.readFileSync(new URL('../data/models/leaf_trees.bin', import.meta.url)), len = bin.readUInt32LE(4), { models } = JSON.parse(bin.subarray(8, 8 + len)), png = fs.readFileSync(new URL('../data/models/leaf_sheet.png', import.meta.url))
ok('the file is the one the page reads', bin.toString('latin1', 0, 4) === 'LTR2' && src.includes('0x4c545232'))
ok('every kind has full and light shapes of its own', KINDS.filter(k => k !== 'palm' && k !== 'shrub').every(k => [false, true].every(l => models.filter(m => m.name === k && m.light === l).length >= 2)) && models.every(m => KINDS.includes(m.name)), JSON.stringify([...new Set(models.map(m => m.name))]))
ok('a full tree within 4,000 triangles, a light one within 420', models.every(m => m.nt <= (m.light ? 420 : 4000) && m.nv < 65536), Math.max(...models.map(m => m.nt)))
let used = new Set(), wide = 0
for (const m of models) {
	let o = 8 + len + m.at; const pad = n => Math.ceil(n / 4) * 4
	const P = new Int16Array(bin.buffer, bin.byteOffset + o, m.nv * 3); o += pad(m.nv * 6) + pad(m.nt * 6) + pad(m.nv * 3)
	const U = new Uint16Array(bin.buffer, bin.byteOffset + o, m.nv * 2); o += pad(m.nv * 4) + pad(m.nv * 3)
	const B = bin.subarray(o, o + m.nv)
	for (let i = 0; i < m.nv; i++) { if (!B[i] && U[i * 2 + 1] > 700) used.add(m.name + ':' + Math.floor(U[i * 2] / 65536 * cells)); if (B[i]) wide = Math.max(wide, Math.hypot(P[i * 3], P[i * 3 + 2]) / 16000) }
}
ok('each kind keeps to one picture, not the palm\'s or the shrub\'s', used.size === 8 && [...used].every(u => !/:[45]$/.test(u)), [...used].join(' '))
ok('the sheet is as wide as the page cuts it', png.readUInt32BE(16) === 512 * cells && png.readUInt32BE(20) === 512)
ok('trunks and boughs stay inside the crown', wide < 1.25, wide.toFixed(2))
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0)

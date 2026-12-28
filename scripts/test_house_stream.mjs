// The satellite-traced houses' detailed tiles built one at a time (gbaCore.mjs gbaTiler) are exactly the ones the
// whole city built at once splits into; and houseStream.mjs asks for, shows and drops the right ones.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { registerHooks } from 'node:module'
// a fan stands in for earcut, which comes from the network: the same triangles both ways is what counts here
const FAN = 'data:text/javascript,' + encodeURIComponent('export default f => { const o = []; for (let i = 2; i < f.length / 2; i++) o.push(0, i - 1, i); return o }')
registerHooks({ resolve: (s, c, next) => (s.includes('esm.sh/earcut') ? { url: FAN, shortCircuit: true } : next(s, c)) })
const { gbaTiler, buildGbaArrays, GBA_TILE } = await import('../src/gbaCore.mjs')
const { splitTiles } = await import('../src/tileSplit.mjs')
const { gbaFromBin } = await import('../src/packed.mjs')
const { makePalette, Rgb } = await import('../src/palette.mjs')
const { houseStream } = await import('../src/houseStream.mjs')

const b = fs.readFileSync(new URL('../data/buildings_gba.bin', import.meta.url)), doc = gbaFromBin(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
const KX = Math.cos(40.375 * Math.PI / 180) * 111320
const T = gbaTiler(doc, (lon, lat) => [(lon - 49.85) * KX, -(lat - 40.375) * 110540], (x, z) => 20 + 15 * Math.sin(x / 700) * Math.cos(z / 500), makePalette(Rgb), true)
const whole = new Map(splitTiles(buildGbaArrays(T.houses, makePalette(Rgb), { pitched: true }), { size: GBA_TILE }).map(t => [t.key, t]))
for (const k of whole.keys()) assert(T.keys.includes(k), 'no list for tile ' + k)
const same = (a, b) => a.constructor === b.constructor && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0
for (const k of T.keys) {
	const t = T.near(k), w = whole.get(k)
	if (!w) { assert.equal(t, null, k); continue }
	assert(same(t.index, w.index), k + ' index')
	assert.deepEqual(t.sphere, w.sphere)
	w.attributes.forEach(([n, a], i) => { assert.equal(t.attributes[i][0], n); assert(same(t.attributes[i][1].array, a.array), `${k} ${n}`) })
}

// the stream, on a made-up row of 20 tiles
const tick = () => new Promise(r => setTimeout(r))
const mesh = tile => ({ userData: { tile }, visible: true, castShadow: true })
const keys = Array.from({ length: 20 }, (_, i) => i + ',0'), far = keys.map(mesh), asked = [], dropped = []
let fail = false
const s = houseStream(far, keys, { size: 2000, dist: 3500, build: async k => { asked.push(k); if (fail) throw new Error(); return k }, show: k => { const m = mesh(k); m.visible = false; return [m] }, drop: m => dropped.push(m.userData.tile) })
const at = x => ({ x, y: 0, z: 1000 })
assert.equal(s.update(at(1000)), true)
assert.deepEqual(asked, ['0,0', '1,0']) // the nearest, two at a time
assert(far.every(m => m.visible)) // roofs until the detail is there
let there = false; s.settled().then(() => { there = true })
for (let i = 0; i < 5; i++) { await tick(); s.update(at(1000)) }
await tick(); assert(there)
assert.deepEqual(asked, ['0,0', '1,0', '2,0']) // 2,0 is 3 km off; 3,0 at 5 km is out of range, ahead included
assert.deepEqual(far.map(m => m.visible).slice(0, 4), [false, false, false, true])
assert.equal(s.update(at(1000)), false)
s.update(at(1700)); await tick(); assert.equal(asked.at(-1), '3,0') // 4.3 km: built ahead
s.update(at(1700)); assert(far[3].visible) // and not shown yet
s.update(at(30000)); assert.deepEqual(dropped, ['0,0', '1,0', '2,0', '3,0']); assert(far[0].visible)
for (let i = 0; i < 12; i++) { await tick(); s.update(at(30000)) }
assert(s.stats().near <= 7 && !far[15].visible)
fail = true
for (let i = 0; i < 12; i++) { s.update(at(1000)); await tick() }
assert(far[0].visible); assert.equal(asked.filter(k => k === '0,0').length, 4) // three tries, then its roofs stay
console.log(`house stream: ${T.keys.length} tiles, each as in the whole city's`)

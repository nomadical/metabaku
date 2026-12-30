#!/usr/bin/env node
// Cells come out of their packing as they went in, and small; the streamer shows, drops and asks again on any grid.
//   node scripts/test_cell_pack.mjs
import assert from 'node:assert/strict'
import { pack, unpack, packTile, unpackTile } from '../src/cellPack.mjs'
import { splitTiles } from '../src/tileSplit.mjs'
import { houseStream } from '../src/houseStream.mjs'

const n = 220, pos = new Float32Array(n * n * 3), extra = new Float32Array(n * n * 4), idx = []
for (let i = 0; i < n * n; i++) { pos.set([(i % n) * 20 - 1500, Math.sin(i / 50), Math.floor(i / n) * 20 - 700], i * 3); extra.set([i % n, 3.5, -0, 1e-9 * i], i * 4) }
for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
const T = splitTiles({ attributes: [['position', { array: pos, itemSize: 3 }], ['aRd', { array: extra, itemSize: 4 }]], index: new Uint32Array(idx) }, { size: 1000, origin: [-1500, -700] })
let raw = 0, small = 0
for (const t of T) {
	const q = await packTile(t), back = await unpackTile(q)
	assert.equal(back.key, t.key); assert.deepEqual(back.sphere, t.sphere); assert.equal(back.index.constructor, t.index.constructor)
	const same = (a, b) => assert.ok(Buffer.from(a.buffer, a.byteOffset, a.byteLength).equals(Buffer.from(b.buffer, b.byteOffset, b.byteLength)), `${t.key}: not the same numbers`)
	same(back.index, t.index); t.attributes.forEach(([name, a], i) => { assert.equal(back.attributes[i][0], name); assert.equal(back.attributes[i][1].itemSize, a.itemSize); same(back.attributes[i][1].array, a.array); raw += a.array.byteLength }); small += q.data.bytes.length
}
assert.ok(small < raw * 0.5, `packed to ${(small / raw * 100).toFixed()}%`)

for (const T of [Float32Array, Uint32Array, Uint16Array, Int16Array, Uint8Array, Uint8ClampedArray, Int8Array]) { const [b] = await unpack(await pack([[T.from([1, 2, 3, 100, 5, 6, 7, 120]), 4]])); assert.deepEqual(b, T.from([1, 2, 3, 100, 5, 6, 7, 120]), `${T.name} comes back`) }

// a grid with its corner elsewhere: the cell under the camera comes, the one left behind goes
const mesh = tile => ({ userData: { tile }, visible: true, castShadow: false }), far = T.map(t => mesh(t.key)), gone = [], built = []
const S = houseStream(far, T.map(t => t.key), { size: 1000, origin: [-1500, -700], dist: 100, ahead: 50, keep: 100, build: async k => { built.push(k); return k }, show: k => [Object.assign(mesh(k), { visible: false })], drop: m => gone.push(m.userData.tile) })
const settle = async cam => { for (let i = 0; i < 20; i++) { S.update(cam); await new Promise(r => setTimeout(r, 0)) } }
await settle({ x: -1000, y: 0, z: -200 }); assert.deepEqual(built, ['0,0']); assert.equal(far.find(m => m.userData.tile === '0,0').visible, false)
await settle({ x: 1000, y: 0, z: 1300 }); assert.deepEqual(gone, ['0,0']); assert.ok(built.includes('2,2')); assert.equal(far.find(m => m.userData.tile === '0,0').visible, true)
// the keeper gives a shape back twice over, in a browser that can compress and in one that can't
for (const can of [true, false]) {
	const was = globalThis.CompressionStream; if (!can) delete globalThis.CompressionStream
	const out = []; globalThis.self = { postMessage: d => out.push(d) }
	await import('../src/awayWorker.mjs?can=' + can)
	const ask = async () => { self.onmessage({ data: { ask: 0 } }); for (let i = 0; i < 100 && !out.length; i++) await new Promise(r => setTimeout(r, 5)); return out.pop() }
	self.onmessage({ data: { id: 0, list: [[pos.slice(0, 3000), 3], [new Uint16Array([0, 1, 2]), 3]] } })
	for (let i = 0; i < 2; i++) { const d = await ask(); assert.ok(d?.arrays, `can compress: ${can}: ${d?.error}`); assert.deepEqual(d.arrays[0], pos.slice(0, 3000)); assert.deepEqual([...d.arrays[1]], [0, 1, 2]) }
	globalThis.CompressionStream = was
}
console.log(`${T.length} cells, packed to ${(small / raw * 100).toFixed()}%, as they were on coming back`)

// letGo.mjs: a page that is left frees its memory once, and loads afresh if it is shown again
import assert from 'node:assert/strict'
import { letGoOnLeave } from '../src/letGo.mjs'
const arr = n => ({ array: new Float32Array(n) }), geo = { index: arr(36), attributes: { position: arr(72), uv: { isInterleavedBufferAttribute: true, data: arr(48) } } }
const mesh = { geometry: geo, instanceMatrix: arr(160), instanceColor: null, material: { map: { isDataTexture: true, image: { data: new Uint8Array(400) } } } }
const scene = { traverse(f) { [this, mesh, { geometry: geo, material: [{}, {}] }].forEach(f) } } // two share one geometry
const win = new EventTarget(), doc = new EventTarget(); doc.hidden = false
let ended = 0, lost = 0, reloads = 0
const st = letGoOnLeave(() => ({ scene, renderer: { dispose() {}, forceContextLoss() { lost++ } }, workers: [{ terminate() { ended++ } }, undefined] }), { win, doc, reload: () => reloads++ })
win.dispatchEvent(new Event('pageshow')); doc.dispatchEvent(new Event('visibilitychange'))
assert.equal(reloads, 0, 'the first showing and tab switches leave it alone'); assert.equal(st.gone, false)
win.dispatchEvent(new Event('pagehide')); win.dispatchEvent(new Event('pagehide'))
assert.deepEqual([st.gone, ended, lost], [true, 1, 1])
if (ArrayBuffer.prototype.transfer) { assert.equal(geo.attributes.position.array.length, 0); assert.equal(mesh.instanceMatrix.array.length, 0); assert.equal(st.bytes, (36 + 72 + 48 + 160) * 4 + 400) }
win.dispatchEvent(new Event('pageshow')); assert.equal(reloads, 1)
console.log('ok')

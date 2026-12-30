#!/usr/bin/env node
// Checks that the street worker lays the paving the page adds to the roads' own, the parks' between their lawns, near and far, with its
// openings (src/streetWorker.mjs, index.html):  node scripts/test_street_worker.mjs
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const KX = 84800, KY = 110540, at = (x, z) => [49.85 + x / KX, 40.375 - z / KY], square = (x, z, h) => [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]].map(([a, b]) => at(x + a, z + b))
const roads = { roads: [], minor: [], paths: [], plazas: [{ r: square(500, 0, 10) }], crossings: [], signals: [], tunnels: [] }
globalThis.fetch = async url => /roads/.test(String(url)) && !/pack/.test(String(url)) ? new Response(JSON.stringify(roads)) : new Response('{}', { status: /detail/.test(String(url)) ? 200 : 404 })
let answered; const answer = new Promise(res => { answered = res }); globalThis.self = { postMessage: answered }
await import('../src/streetWorker.mjs')
const run = self.onmessage({ data: { roadsUrl: 'http://x/roads.json', detailUrl: 'http://x/detail.json', LON0: 49.85, LAT0: 40.375, KX, KY, far: true, near: null } })
self.onmessage({ data: { plazas: [{ r: square(0, 0, 50), y: 0.06, i: [square(0, 0, 10)] }], terrain: { on: false } } })
const got = await answer; await run
assert.equal(got.error, undefined)
for (const k of ['near', 'far']) {
	const { pos, idx } = got[k].pave, area = (x0, x1) => { let s = 0; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(j => idx[t + j] * 3), m = (pos[a] + pos[b] + pos[c]) / 3; if (m > x0 && m < x1) s += Math.abs((pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) - (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2])) / 2 } return s }
	assert.ok(Math.abs(area(-60, 60) - (100 * 100 - 20 * 20)) < 20, k + ': the added paving, less its opening: ' + area(-60, 60)); assert.ok(Math.abs(area(450, 550) - 400) < 5, k + ": the roads' own plaza: " + area(450, 550))
	console.log('ok   ' + k + ": the page's paving with its opening, and the roads' own")
}
assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /streetWorker\?\.postMessage\(\{ plazas: parkPaving, terrain:/); console.log('ok   the page sends the parks\' paving to it')

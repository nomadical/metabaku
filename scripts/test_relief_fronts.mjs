// Checks how Nizami's fronts in relief are made (src/reliefKit.mjs' front(), src/reliefWorker.mjs): from far off at once,
// from near by later and elsewhere. node scripts/test_relief_fronts.mjs
import { FRONTS, make } from '../src/reliefWorker.mjs'
import { front } from '../src/reliefKit.mjs'
import * as N from '../src/nizamiCore.mjs'
import fs from 'node:fs'
let bad = 0
const ok = (what, pass, got = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', what, pass ? '' : JSON.stringify(got)) }
const of = r => N.HOUSES.find(H => H.relief === r), cut = of('cut'), at = p => [p[0], -p[1]]
const ARGS = { 'nizami-50': { bays: of('n50').walls[0].bays, wing: { bays: N.WING_BAYS } }, 'arcade-houses': { bays: N.HOUSES.find(H => H.arcade).walls[0].bays }, 'tall-arches': { bays: of('tall').walls[0].bays }, 'cut-corner': { bays: [cut.walls[1].bays, cut.walls[0].bays] }, 'scroll-house': { bays: of('scroll').walls.map(w => w.bays) } }
const named = [...fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => f.endsWith('.mjs') && f !== 'reliefKit.mjs').flatMap(f => [...fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').matchAll(/return front\('([\w-]+)'/g)].map(m => m[1]))]
ok('the worker knows every front', named.length === Object.keys(FRONTS).length && named.every(n => FRONTS[n]), named)
let most = 0
for (const [name, build] of Object.entries(FRONTS)) {
	const args = structuredClone(ARGS[name] || {}), calls = [], rec = k => (...a) => { calls.push(k + JSON.stringify(a)) }, set = { ...args, at, y: 5, shop: rec('shop'), sign: rec('sign') }; if (args.wing) set.wing = { ...args.wing, shop: rec('wing shop'), sign: rec('wing sign') }
	const page = build(set), once = calls.length, parts = make({ name, args, y: 5, O: [0, 0], ex: 1, ez: -1 })
	ok(name + ': glass and lettering are asked for once, not again from near by', calls.length === once && new Set(calls).size === once, calls.length)
	ok(name + ': the same panes of glass from near by', parts.glass === page.group.userData.glass, [parts.glass, page.group.userData.glass])
	const v = parts.stone.position[0].length / 3 + parts.iron.position[0].length / 3, box = (...Ps) => { const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (const P of Ps) for (let i = 0; i < P.length; i++) { const k = i % 3 * 2; b[k] = Math.min(b[k], P[i]); b[k + 1] = Math.max(b[k + 1], P[i]) } return b }
	const far = page.group.children.find(m => m.name === 'stone-far'), a = box(parts.stone.position[0], parts.iron.position[0]), b = box(far.geometry.attributes.position.array)
	ok(name + ': whole, sound and more than from far off', v === parts.triangles * 3 && parts.triangles > page.group.userData.afar && parts.stone.position[0].every(Number.isFinite), [v, parts.triangles, page.group.userData.afar])
	ok(name + ': both stand in the same place', a.every((q, i) => Math.abs(q - b[i]) < 1.3), [a, b])
	ok(name + ': seen from far off until the other is there', far.visible && page.group.children.filter(m => /near/.test(m.name)).every(m => !m.visible)); most = Math.max(most, parts.triangles)
}
{ // close by, away, and back again; no worker here, so the page makes it itself
	const paint = (G, panes, on) => { G.as(0, 0xffffff); G.box(0, 8, 0, 3, 0, 0.3); if (G.fine) G.box(1, 2, 1, 2, 0.3, 0.4); panes.push([3, 4, 1, 2, 0.31, 1, 3, 4, 1, 2]) }, warn = console.warn; console.warn = () => {}
	const { strip } = await import('../src/reliefKitCore.mjs'), F = front('box', strip([[[0, 0], [8, 0]]]), { at, y: 0, paint }), m = n => F.group.children.find(c => c.name === n), eye = z => ({ x: 4, y: 6, z }), wait = () => new Promise(r => setTimeout(r, 20))
	F.far(eye(180)); await wait(); ok('nobody near: nothing made', !F.group.userData.triangles && m('stone-far').visible)
	F.far(eye(80)); await wait(); F.far(eye(80)); ok('somebody comes: made, not shown yet', F.group.userData.triangles > 0 && m('stone-far').visible && !m('stone-near').visible)
	F.far(eye(20)); ok('close by: shown', m('stone-near').visible && !m('stone-far').visible)
	F.far(eye(260)); ok('well away: dropped', !F.group.userData.triangles && m('stone-far').visible && !m('stone-near').geometry.attributes.position.count)
	F.far(eye(20)); ok('back at once: from far off for a moment, no hole', m('stone-far').visible); await wait(); F.far(eye(20)); ok('then from near by again', m('stone-near').visible); console.warn = warn
}
process.exit(bad ? 1 : 0)

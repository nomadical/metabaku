#!/usr/bin/env node
// The haze (src/haze.mjs): how much of a thing it covers, and that three.js' fog chunks are still what it patches.
//   node scripts/test_haze.mjs
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
const page = new URL('../index.html', import.meta.url)
// three.js as the page loads it: the copy in lib/
const V = new URL(readFileSync(page, 'utf8').match(/"three": "([^"]+)"/)[1], page).href
const get = async u => readFileSync(new URL(u), 'utf8')
const src = new Map(), core = V.replace('three.module.js', 'three.core.js')
const utils = V.replace('build/three.module.js', 'examples/jsm/utils/BufferGeometryUtils.js')
await Promise.all([V, core, utils].map(async u => src.set(u, await get(u))))
registerHooks({
	resolve: (s, c, next) => s === 'three' ? { url: V, shortCircuit: true } : s === 'three/addons/utils/BufferGeometryUtils.js' ? { url: utils, shortCircuit: true } : s === './three.core.js' ? { url: core, shortCircuit: true } : next(s, c),
	load: (u, c, next) => src.has(u) ? { format: 'module', source: src.get(u), shortCircuit: true } : next(u, c),
})
let bad = 0
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) bad++ }

const THREE = await import('three'), { cover, thickness, clearness, ending, installHaze, updateHaze, LAYER } = await import('../src/haze.mjs')
const CLEAR = 3 / 24000, FOG = 3 / 500
check('nothing in front of the eye', cover(CLEAR, 0, 2, 2) === 0)
let last = 0, up = true
for (let d = 10; d < 40000; d *= 1.3) { const c = cover(CLEAR, d, 2, 2); if (c <= last || c > 1) up = false; last = c }
check('thicker with distance, never over 1', up)
check('a clear day: a street is clear, the far shore is not', cover(CLEAR, 150, 2, 10) < 0.03 && cover(CLEAR, 12000, 2, 10) > 0.6, [cover(CLEAR, 150, 2, 10), cover(CLEAR, 12000, 2, 10)].map(x => x.toFixed(3)).join(' '))
check('real fog hides what is past its visibility', cover(FOG, 600, 2, 10) > 0.97, cover(FOG, 600, 2, 10).toFixed(3))
check('less of it higher up', cover(CLEAR, 5000, 400, 400) < cover(CLEAR, 5000, 2, 2))
let sum = 0; for (let i = 0; i < 1000; i++) sum += Math.exp(-(20 + (i + 0.5) / 1000 * 500) / LAYER) / 1000
check('the average along a slanting line is right', Math.abs(thickness(20, 520) - sum) < 1e-4 && Math.abs(thickness(20, 520) - thickness(520, 20)) < 1e-9)
check('level and nearly level lines agree', Math.abs(thickness(50, 50) - thickness(50, 50.5)) < 2e-3)
check('under the sea\'s level as at it', thickness(-20, -5) === 1)
check('little is added to real fog', clearness(FOG) < 1e-6 && clearness(0.00009) === 1)

installHaze()
const C = THREE.ShaderChunk, all = C.fog_pars_vertex + C.fog_vertex + C.fog_pars_fragment + C.fog_fragment
check('no trace of three\'s own fog depth', !all.includes('vFogDepth'))
check('no unfilled number in the shader', !/undefined|NaN|\$\{/.test(all))
check('every material with fog has the haze\'s numbers', Object.values(THREE.ShaderLib).every(l => !l.fragmentShader.includes('fog_fragment') || l.uniforms.uHaze))
const n = THREE.ShaderLib.standard.uniforms.uHaze.value, fog = { color: new THREE.Color(0x0c1633), density: CLEAR }, hemi = { color: new THREE.Color() }, sky = new THREE.Color(0xd2dcff)
const at = (deg, dark, cloud = 0) => { const a = deg * Math.PI / 180; updateHaze({ dir: new THREE.Vector3(Math.cos(a), Math.sin(a), 0), dark, cloud, fog, hemi, hemiSky: sky }); return [...n] }
const noon = at(70, 0), eve = at(4, 0), night = at(-30, 1), grey = at(4, 0, 1)
check('at noon the same all round', [4, 5, 6].every(i => Math.abs(noon[i] - noon[i + 4]) < 1e-6))
check('at sunset much warmer on the sun\'s side than on the other', eve[8] / eve[10] > 2 * eve[4] / eve[6])
check('no warm side under a grey sky', Math.abs(grey[8] - grey[4]) < 0.2 * Math.abs(eve[8] - eve[4]))
check('the city glows at night only', noon[12] === 0 && night[12] > 0 && night[3] === 0)
check('all numbers finite', [noon, eve, night, grey].flat().every(Number.isFinite))
// a shortened view: clear nearby, gone where it ends, and nothing of it in the numbers when it is not shortened
check('a shortened view: clear nearby, gone where it ends', ending(1200, 2500) === 0 && ending(2400, 2500) === 1 && ending(1800, 2500) > 0.1 && ending(1800, 2500) < 0.9 && ending(9000, Infinity) === 0)
{
	const o = { dir: new THREE.Vector3(1, 0, 0), dark: 0, fog, hemi, hemiSky: sky }
	updateHaze({ ...o, end: 2500 }); const cut = n[11]; updateHaze(o)
	check('the shader knows the end, and that there is none', Math.abs(cut - 1 / 2500) < 1e-9 && n[11] === 0)
}
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)

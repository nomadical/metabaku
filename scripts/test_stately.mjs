#!/usr/bin/env node
// Checks that the landmarks modelled by hand (src/stately.mjs) fit the rest: each is a sight with its outlines in the
// data, and every facade kind they use is drawn by the shader (src/sightDetail.mjs):
//   node scripts/test_stately.mjs
import fs from 'node:fs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const kit = read('src/statelyKit.mjs'), models = read('src/stately.mjs'), shader = read('src/sightDetail.mjs')
const kinds = Object.fromEntries([...kit.match(/export const (COURSED.*)/)[1].matchAll(/(\w+) = (\d+)/g)].map(m => [m[1], +m[2]]))
const tests = [...shader.matchAll(/\bst (==|>|<) (\d+\.\d+)(?: && st < (\d+\.\d+))?/g)]
for (const [name, k] of Object.entries(kinds)) {
	const own = tests.some(([, op, a, b]) => (op === '==' && +a === k) || (op === '>' && k > +a && k - a < 1 && (!b || k < +b)))
	check(`${name} is drawn`, own, k)
}
const sights = JSON.parse(read('data/city_detail.json')).sights
const ids = [...models.match(/export const STATELY = \{([^}]*)\}/)[1].matchAll(/(?:'([\w-]+)'|(\w+))(?:: \w+)?/g)].map(m => m[1] || m[2])
check('landmarks', ids.length >= 5, ids.join(' '))
for (const id of ids) { const s = sights.find(q => q.id === id); check(`${id} has its outline`, !!s && s.b.length > 0 && s.b.every(b => b.r.length > 3 && b.r.flat().every(Number.isFinite))) }
const palace = sights.find(s => s.id === 'palace-of-happiness').b
check('the palace: its wing, then its corner', palace.length === 2 && palace[1].r[0][1] > palace[0].r[0][1])
console.log(bad ? `${bad} failed` : 'all good')
process.exit(bad ? 1 : 0)

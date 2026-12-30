#!/usr/bin/env node
// The ground round the boulevard's carousel, in data/roads.json: its paved plaza (OpenStreetMap has none), open where the terrace stands, and
// OSM's footpath, which cuts across the terrace, led round it. By aerial imagery. Run after build_roads.mjs; a second run changes nothing:
//   node scripts/build_carousel_ground.mjs
import fs from 'node:fs'
import { TERRACE } from '../src/carouselCore.mjs'
const here = f => new URL('../' + f, import.meta.url), R = JSON.parse(fs.readFileSync(here('data/roads.json'), 'utf8')), S = JSON.parse(fs.readFileSync(here('data/landmarks.json'), 'utf8')).carousel
const t = S.turn * Math.PI / 180, r6 = v => Math.round(v * 1e6) / 1e6
// the carousel's own metres -> lon, lat, and back
const ll = (x, z) => { const d = -z * S.hand, e = Math.sin(t) * x + Math.cos(t) * d, n = Math.cos(t) * x - Math.sin(t) * d; return [r6(S.at[0] + e / 84815), r6(S.at[1] + n / 110540)] }
const own = ([lon, lat]) => { const e = (lon - S.at[0]) * 84815, n = (lat - S.at[1]) * 110540; return [e * Math.sin(t) + n * Math.cos(t), -S.hand * (e * Math.cos(t) - n * Math.sin(t))] }
for (const p of [[3, 7], [-5, 2]]) { const q = own(ll(...p)); if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.2) throw new Error('the two frames differ: ' + q) }
const circle = (r, n) => [...Array(n + 1).keys()].map(i => { const a = 2 * Math.PI * (i % n) / n; return ll(Math.sin(a) * r, Math.cos(a) * r) })
const PLAZA = [[-20.5, -22], [-14, -26], [13, -26], [19.5, -21], [19.5, 22], [13, 27], [-14, 27], [-20.5, 22], [-20.5, -22]].map(p => ll(...p))
R.plazas = R.plazas.filter(p => p.own !== 'carousel'); R.plazas.push({ r: PLAZA, i: [circle(TERRACE.r + 0.1, 48)], own: 'carousel' })
let led = 0
const ROUND = TERRACE.r + 2.1
for (const p of R.paths) for (let i = 1; i < p.p.length; i++) {
	const a = own(p.p[i - 1]), b = own(p.p[i]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(0, Math.min(1, -(a[0] * (b[0] - a[0]) + a[1] * (b[1] - a[1])) / (l * l || 1))), m = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
	if (Math.hypot(...m) > TERRACE.r + 0.6 || Math.min(Math.hypot(...a), Math.hypot(...b)) < ROUND) continue
	// tangents from both ends to a circle round the terrace, and the arc between them on the side the path passed
	const side = Math.sign(a[0] * b[1] - a[1] * b[0]), A = Math.atan2(a[1], a[0]) + side * Math.acos(ROUND / Math.hypot(...a)); let B = Math.atan2(b[1], b[0]) - side * Math.acos(ROUND / Math.hypot(...b))
	while ((B - A) * side < 0) B += side * 2 * Math.PI
	const n = Math.max(2, Math.round(Math.abs(B - A) / 0.2)); p.p.splice(i, 0, ...Array.from({ length: n + 1 }, (_, j) => { const c = A + (B - A) * j / n; return ll(Math.cos(c) * ROUND, Math.sin(c) * ROUND) })); i += n + 1; led++
}
fs.writeFileSync(here('data/roads.json'), JSON.stringify(R)); console.log(led + ' path led round the terrace, plaza laid')

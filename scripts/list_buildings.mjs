#!/usr/bin/env node
// Lists every building in the city: what it is called, where it is, how high, and how it is drawn so far.
//   node scripts/list_buildings.mjs [raw folder, default raw] [output folder, default <raw>/building_list] [facades.json of a branch not merged yet ...]
// Writes all.csv (every building) and known.csv (those with a name or an address, or already drawn as themselves)
// and ranked.csv (the plain ones that are seen, by how much of the view they fill: lib/visibility.mjs).
// Names and addresses are OpenStreetMap's (raw/osm_detail*.json, matched by an outline's first corner, else by the outline lying in the same place), so a building
// they lack has none here. "drawn":
//   own model         modelled for this project (data/landmarks.json, city_detail.json's sights)
//   downloaded model  a 3D Warehouse model stands on it (data/warehouse.json)
//   copied model      a copy of such a block (data/block_reuse.json)
//   fronts from photos   scripts/city_facades.json, old_city_facades.json
//   Old City house    mapped outline and height, windows and balconies of the general kit
//   plain             outline and height, generic facade
//   not among them    on the map, but not in data/buildings.json: part of a hand-made model, or left out on purpose
import fs from 'node:fs'
import { isGlass, isTower } from '../src/palette.mjs'
import { terrainFromBin } from '../src/packed.mjs'
import { SIGHTS } from '../src/sights.mjs'
import { visibility } from './lib/visibility.mjs'
const raw = process.argv[2] || 'raw', out = process.argv[3] || raw + '/building_list'
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), here = f => J(new URL('../' + f, import.meta.url))
const KX = 111320 * Math.cos(40.375 * Math.PI / 180), KY = 110540
const key = p => p[0].toFixed(6) + ',' + p[1].toFixed(6)
const mid = r => { const n = r.length - 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += r[i][0] / n; y += r[i][1] / n } return [x, y] }
const area = r => { let a = 0; for (let i = 1; i < r.length; i++) a += (r[i - 1][0] - r[0][0]) * (r[i][1] - r[0][1]) - (r[i][0] - r[0][0]) * (r[i - 1][1] - r[0][1]); return Math.abs(a) / 2 * KX * KY }
const inside = ([x, y], P) => { let s = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) s = !s } return s }
const proj = ([lon, lat]) => [(lon - 49.85) * KX, -(lat - 40.375) * KY]
const metres = (a, b) => Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY)

const osm = new Map(), byId = new Map()
for (const f of ['osm_detail.json', 'osm_detail_south.json']) for (const e of J(`${raw}/${f}`).elements) {
	const t = e.tags || {}
	if (!t.building) continue
	const id = e.type + '/' + e.id, add = g => { if (g?.length > 3) { const o = { t, id, r: g.map(p => [p.lon, p.lat]) }; osm.set(key(o.r[0]), o); if (!byId.has(id)) byId.set(id, o) } }
	if (e.type === 'way') add(e.geometry); else for (const m of e.members || []) if (m.role === 'outer') add(m.geometry)
}

const rings = (o, name, list = []) => { if (o && typeof o === 'object') { if (Array.isArray(o)) o.forEach(v => rings(v, name, list)); else { if (Array.isArray(o.ring) && o.ring.length > 3) list.push([o.name || name, o.ring]); for (const r of o.rings || []) list.push([o.title || name, r]) } } return list }
const lm = here('data/landmarks.json'), cd = here('data/city_detail.json')
const own = Object.entries(lm).filter(([k]) => !['source', 'littleVenice'].includes(k)).flatMap(([k, v]) => rings(v, k))
const sights = new Map((cd.sights || []).flatMap(s => (s.b || []).map(b => [key(b.r[0]) + ':' + b.r.length, s.name || s.id || '']))), sightRings = rings(cd.sights || [], 'sight')
const models = here('data/warehouse.json').models.flatMap(w => (w.rings || [w.ring]).filter(Boolean).map(r => [w.title || w.name, r]))
const copies = new Set(here('data/block_reuse.json').copies.map(c => c.key))
const fronts = ['city', 'old_city'].flatMap(f => here(`scripts/${f}_facades.json`).houses.map(h => [h.name || '', h.at]))
for (const f of process.argv.slice(4)) for (const h of J(f).houses) if (!fronts.some(([n]) => n === h.name)) fronts.push([h.name || '', h.at, 'in a branch'])

const isFlameTower = b => b.h >= 150 && Math.abs(b.r[0][0] - 49.8264) < 0.002 && Math.abs(b.r[0][1] - 40.36) < 0.0015 // as in src/nightLayers.mjs, which needs three
const rows = [], seen = new Set()
const shapes = [] // the drawn ones, for the ranking
const row = (o, r, h, drawn, called = '', style = '') => {
	const t = o?.t || {}, c = mid(r)
	if (h) shapes.push({ row: rows.length, h, P: r.map(proj), c: proj(c) })
	rows.push({ name: t['name:az'] || t.name || '', name_en: t['name:en'] || '', called_here: called, address: [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' '), type: t.building && t.building !== 'yes' ? t.building : t.amenity || t.tourism || t.office || t.shop || '', drawn, style, height_m: h, storeys: +t['building:levels'] || '', area_m2: Math.round(area(r)), lat: c[1].toFixed(6), lon: c[0].toFixed(6), source: o ? 'OpenStreetMap' : 'satellite outline', osm: o ? 'https://www.openstreetmap.org/' + o.id : '' })
}
const B = here('data/buildings.json').buildings, of = new Map(B.map(b => [b, osm.get(key(b.r[0]))])), taken = new Set([...of.values()].map(o => o?.id))
// outlines the build has reshaped or cut in parts: the smallest map outline left over that has the part's middle in it or its own in the part
const left = [...byId.values()].filter(o => !taken.has(o.id)).map(o => ({ o, c: mid(o.r), a: area(o.r) })).sort((a, b) => a.a - b.a)
for (const b of B) if (!of.get(b)) { const c = mid(b.r); of.set(b, left.find(l => metres(l.c, c) < 200 && (inside(c, l.o.r) || inside(l.c, b.r)))?.o) }
// which of the generic looks it has now (palette.mjs, surfaceDetail.mjs)
const style = b => b.oc ? '' : b.wc ? 'colour by hand' : b.g ? 'glass' : isGlass(b) ? 'glass (by height alone)' : isTower(b) ? 'housing tower' : b.k === 8 ? 'oil-boom stone' : ['mixed', 'housing', 'commercial', 'industrial', 'civic', 'shed'][b.k] || ''
for (const b of B) {
	const o = of.get(b), c = mid(b.r), hit = L => L.find(([, r]) => inside(c, r))
	if (o) seen.add(o.id)
	const s = sights.get(key(b.r[0]) + ':' + b.r.length)
	let m
	if (s !== undefined) row(o, b.r, b.h, 'own model', s)
	else if (isFlameTower(b)) row(o, b.r, b.h, 'own model', 'Flame Tower')
	else if (m = hit(own) || hit(sightRings)) row(o, b.r, b.h, 'own model', m[0])
	else if (copies.has(`${b.r[0][0]},${b.r[0][1]}`)) row(o, b.r, b.h, 'copied model')
	else if (m = hit(models)) row(o, b.r, b.h, 'downloaded model', m[0])
	else if (m = fronts.find(([, at]) => metres(at, c) < 80 && inside(at, b.r))) row(o, b.r, b.h, m[2] ? 'fronts from photos, not merged' : 'fronts from photos', m[0])
	else if (b.k === 9 && !b.oc) row(o, b.r, b.h, 'own model') // the palace, the caravanserais, the baths and the Old City's other monuments
	else row(o, b.r, b.h, b.oc ? 'Old City house' : 'plain', '', style(b))
}
// mapped twice (an outline, and a relation or a second outline over it): the one drawn stands for both
const cells = new Map(), cell = (c, f) => { const x = Math.floor(c[0] * 500), y = Math.floor(c[1] * 500); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) f(`${x + i},${y + j}`) }
for (const b of B) { const k = mid(b.r).map(v => Math.floor(v * 500)).join(); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(b) }
let twice = 0
for (const [id, o] of byId) if (!seen.has(id)) {
	const c = mid(o.r), a = area(o.r)
	let same = false
	cell(c, k => { for (const b of cells.get(k) || []) if (!same && metres(mid(b.r), c) < 8 && Math.abs(area(b.r) / a - 1) < 0.25) same = true })
	if (same) twice++; else row(o, o.r, '', 'not among them')
}
const G = here('data/buildings_gba.json')
for (const o of G.buildings) {
	let x = o[1], y = o[2]; const r = [[x, y]]
	for (let i = 3; i < o.length; i += 2) r.push([x += o[i], y += o[i + 1]])
	r.push(r[0])
	row(null, r.map(([x, y]) => [G.center[0] + x * G.q, G.center[1] + y * G.q]), o[0] / 10, 'plain', '', 'small house')
}

// the ranking
const tm = here('data/terrain.json'), tb = fs.readFileSync(new URL('../data/terrain.bin', import.meta.url)), T = terrainFromBin(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.length))
const ground = (x, z) => T.data[Math.max(0, Math.min(tm.h - 1, Math.round((z - tm.z0) / tm.step))) * tm.w + Math.max(0, Math.min(tm.w - 1, Math.round((x - tm.x0) / tm.step)))] * tm.unit
const seenBy = visibility(shapes, ground, SIGHTS.map(s => { const [x, z] = proj(s.at); return { x, z, y: s.y, r: s.r, up: s.up } }), here('data/roads.json').roads.filter(r => r.k <= 2).flatMap(r => r.p.map(proj)))
const total = seenBy.score.reduce((a, b) => a + b, 0)
for (const r of rows) { r.view_permille = 0; r.viewpoints = 0 }
shapes.forEach((s, i) => { rows[s.row].view_permille = +(seenBy.score[i] / total * 1000).toFixed(4); rows[s.row].viewpoints = seenBy.views[i] })
const ranked = rows.filter(r => r.drawn === 'plain' && r.view_permille > 0).sort((a, b) => b.view_permille - a.view_permille)

const cols = Object.keys(rows[0]), q = v => /[",\n]/.test(v = String(v)) ? '"' + v.replaceAll('"', '""') + '"' : v
const known = rows.filter(r => r.name || r.name_en || r.address || !['plain', 'Old City house', 'not among them'].includes(r.drawn))
known.sort((a, b) => (a.name || a.name_en || a.called_here ? 0 : 1) - (b.name || b.name_en || b.called_here ? 0 : 1) || (a.name || a.name_en || a.called_here).localeCompare(b.name || b.name_en || b.called_here, 'az') || a.address.localeCompare(b.address, 'az', { numeric: true }))
fs.mkdirSync(out, { recursive: true })
for (const [f, R] of [['all', rows], ['known', known], ['ranked', ranked]]) fs.writeFileSync(`${out}/${f}.csv`, '\ufeff' + [cols.join(','), ...R.map(r => cols.map(c => q(r[c])).join(','))].join('\n') + '\n')
const count = R => Object.entries(R.reduce((a, r) => (a[r.drawn] = (a[r.drawn] || 0) + 1, a), {})).map(([k, n]) => `${k} ${n}`).join(', ')
console.log(`${twice} mapped twice, listed once`)
console.log(`all.csv: ${rows.length} (${count(rows)})\nknown.csv: ${known.length}, ${known.filter(r => r.name || r.name_en).length} with a name, ${known.filter(r => r.address).length} with an address (${count(known)})`)
const share = R => (R.reduce((s, r) => s + r.view_permille, 0) / 10).toFixed(1) + '%', byStyle = {}
for (const r of ranked) (byStyle[r.style] ??= []).push(r)
console.log(`ranked.csv: ${ranked.length} plain ones seen from ${seenBy.points} viewpoints, ${share(ranked)} of the view; the first 50 with a name ${share(ranked.filter(r => r.name || r.name_en).slice(0, 50))}, the first 50 of all ${share(ranked.slice(0, 50))}, 200 ${share(ranked.slice(0, 200))}`)
console.log('by the look they have now: ' + Object.entries(byStyle).sort((a, b) => parseFloat(share(b[1])) - parseFloat(share(a[1]))).map(([k, R]) => `${k} ${R.length} (${share(R)})`).join(', '))

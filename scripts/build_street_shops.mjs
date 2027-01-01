#!/usr/bin/env node
// The shops, cafés and the like of the whole city, for the ground floors of the ordinary houses (src/streetFrontCore.mjs).
//   osmium tags-filter -O -o shops.pbf raw/baku.osm.pbf n/shop n/amenity=restaurant,cafe,bank,pharmacy,bar,pub,fast_food,clinic,dentist,bureau_de_change,ice_cream n/office n/tourism=hotel,hostel
//   osmium export -O -f geojsonseq -o shops.geojsonseq shops.pbf
//   node scripts/build_street_shops.mjs shops.geojsonseq
// Writes data/street_shops.json: { kinds, shops: [lon and lat in millionths, each as what it differs by from the one before, kind, name], ... flat }.
// Names and places (c) OpenStreetMap contributors, ODbL.
import { readFileSync, writeFileSync } from 'node:fs'
const KINDS = ['clothes', 'shoes', 'jewelry', 'pharmacy', 'optician', 'books', 'food', 'houseware', 'flowers']
const OF = { clothes: 'clothes', fashion: 'clothes', boutique: 'clothes', baby_goods: 'clothes', tailor: 'clothes', fabric: 'clothes', shoes: 'shoes', bag: 'shoes', leather: 'shoes', jewelry: 'jewelry', watches: 'jewelry', pharmacy: 'pharmacy', chemist: 'pharmacy', cosmetics: 'pharmacy', perfumery: 'pharmacy', clinic: 'pharmacy', dentist: 'pharmacy', optician: 'optician', books: 'books', stationery: 'books', copyshop: 'books', florist: 'flowers', garden_centre: 'flowers', restaurant: 'food', cafe: 'food', bar: 'food', pub: 'food', fast_food: 'food', ice_cream: 'food', bakery: 'food', pastry: 'food', confectionery: 'food', coffee: 'food', tea: 'food' }
const rows = []
for (const line of readFileSync(process.argv[2], 'utf8').split('\n')) {
	const t = line.replace(/^\x1e/, '').trim(); if (!t) continue
	const { geometry: g, properties: p } = JSON.parse(t); if (g.type !== 'Point') continue
	const what = p.shop || p.amenity || p.tourism || (p.office && 'office'); if (!what || what === 'vacant' || what === 'no') continue
	const name = (p['name:az'] || p.name || '').replace(/\s+/g, ' ').trim()
	rows.push([...g.coordinates.map(v => Math.round(v * 1e6)), KINDS.indexOf(OF[what] || 'houseware'), name.length > 28 ? name.slice(0, 27).trimEnd() + '…' : name])
}
rows.sort((a, b) => a[0] - b[0] || a[1] - b[1])
let x = 0, y = 0; const flat = rows.flatMap(([a, b, k, n]) => { const r = [a - x, b - y, k, n]; x = a; y = b; return r })
writeFileSync(new URL('../data/street_shops.json', import.meta.url), JSON.stringify({ source: '(c) OpenStreetMap contributors, ODbL', kinds: KINDS, shops: flat }))
console.log(rows.length, 'shops,', rows.filter(r => r[3]).length, 'named')

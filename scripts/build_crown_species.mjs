// Species for the canopy map's crowns (data/trees.bin). Satellite photos show where trees stand, how tall and how wide;
// the city's register (data/tree_inventory.json) knows the species, but its points are off by tens of metres. So each
// crown with registered trees within REACH m gets the species of one of them: drawn by lot, the nearer the likelier,
// among those that can be as tall and as wide as the crown. The others stay without one and are drawn as plain trees.
//   node scripts/build_crown_species.mjs   (after build_trees.mjs and build_tree_inventory.mjs)
// Output: data/crown_species.json = { crowns: the number of crowns in the trees.bin it was made for, species: [...],
//   at: indexes of the crowns, each as the step from the one before, s: their species }
import fs from 'node:fs'
import { crownsOf, LON0, LAT0, KX, KY } from './lib/crowns.mjs'
import { speciesFits } from '../src/crownSpecies.mjs'

const REACH = 40, crowns = crownsOf(), D = JSON.parse(fs.readFileSync('data/tree_inventory.json')), cells = new Map()
const key = (x, z) => Math.floor(x / REACH) + ',' + Math.floor(z / REACH)
for (const [, lon, lat, s] of D.trees) {
	if (!s || !Number.isFinite(lon)) continue // 0: species unknown
	const t = { x: (lon - LON0) * KX, z: -(lat - LAT0) * KY, s }, k = key(t.x, t.z)
	cells.has(k) ? cells.get(k).push(t) : cells.set(k, [t])
}
const lot = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v) } // the same every run
const species = [], number = new Map(), at = [], s = []
let last = 0
crowns.forEach((c, i) => {
	const near = []
	let sum = 0
	for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of cells.get(key(c.x + a * REACH, c.z + b * REACH)) || []) {
		const d = Math.hypot(t.x - c.x, t.z - c.z)
		if (d <= REACH && speciesFits(D.species[t.s], c.h, c.r)) near.push([t.s, sum += 1 / (d + 5)])
	}
	if (!near.length) return
	const pick = lot(i + 1) * sum, id = near.find(n => n[1] >= pick)[0]
	if (!number.has(id)) { number.set(id, species.length); species.push(D.species[id]) }
	at.push(i - last); last = i; s.push(number.get(id))
})
fs.writeFileSync('data/crown_species.json', JSON.stringify({ source: D.source, crowns: crowns.length, species, at, s }))
console.log(`${at.length} of ${crowns.length} crowns with a species, ${species.length} species`)

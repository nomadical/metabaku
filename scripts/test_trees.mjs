#!/usr/bin/env node
// Checks how trees registered at one point are spread out (src/treeFit.mjs):  node scripts/test_trees.mjs
import fs from 'node:fs'
import { spreadTwins } from '../src/treeFit.mjs'
import { crownTrees, speciesFits } from '../src/crownSpecies.mjs'
import { crownsOf } from './lib/crowns.mjs'

let bad = 0
const check = (what, ok, show = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, show) }
const tree = (x, z, h = 5, r = 2) => ({ x, z, h, r }), open = { free: () => true, crown: (x, z, r) => r }
const closest = T => { let d = Infinity; const V = T.filter(t => !t.hidden); V.forEach((a, i) => V.forEach((b, j) => { if (j > i) d = Math.min(d, Math.hypot(a.x - b.x, a.z - b.z)) })); return d }

const nine = Array.from({ length: 9 }, (_, i) => tree(10, 20, 3 + i)), n = spreadTwins(nine, open)
check('nine trees at one point: eight move, none are lost', n.spread === 8 && n.crowded === 0)
check('the tallest keeps the point', nine[8].x === 10 && nine[8].z === 20)
check('no two trunks within 1.8 m, none further than 10 m', closest(nine) >= 1.8 && nine.every(t => Math.hypot(t.x - 10, t.z - 20) <= 10), closest(nine).toFixed(2))
const alone = [tree(0, 0), tree(1, 0), tree(5, 5)], before = JSON.stringify(alone)
spreadTwins(alone, open)
check('trees at points of their own stay, close or not', JSON.stringify(alone) === before)
const many = Array.from({ length: 188 }, () => tree(-300, 50)), m = spreadTwins(many, open)
check('188 at one point: what fits stands, the rest is left out', m.crowded > 0 && m.spread + m.crowded === 187 && closest(many) >= 1.8, JSON.stringify(m))
const half = Array.from({ length: 6 }, () => tree(0, 0))
spreadTwins(half, { free: x => x > 1, crown: (x, z, r) => Math.min(r, 1.2) })
check('they only move to free ground, crowns trimmed there', half.filter(t => t.x || t.z).every(t => t.x > 1 && t.r === 1.2))
const gone = [tree(0, 0), { ...tree(0, 0), hidden: true }], g = spreadTwins(gone, open)
check('a tree already left out is not brought back', g.spread === 0 && gone[1].hidden)

// the crowns on satellite photos and the species they borrow (src/crownSpecies.mjs, data/crown_species.json)
const T = { n: 4, x: [0, 10, 20, 30], z: [0, 0, 0, 0], h: [5, 6, 7, 8], r: [1, 2, 3, 4] }, D = { crowns: 4, species: [{ latin: 'Pinus' }, { latin: 'Olea' }], at: [1, 2], s: [1, 0] }
const got = crownTrees(T, D, (x, z) => [x, z])
check('crowns with a species keep their place, height and width', JSON.stringify(got.doc.trees) === '[[null,10,0,1,6,null,null,0,2],[null,30,0,0,8,null,null,0,4]]')
check('the others stay plain trees, none lost', got.rest.n === 2 && got.rest.x.join() === '0,20')
check('a file made for other crowns is not used', crownTrees({ ...T, n: 5 }, D, (x, z) => [x, z]) === null)
check('a cypress is not five metres wide, a rose not ten tall', !speciesFits({ latin: 'Cupressus' }, 10, 5) && !speciesFits({ latin: 'Rosa', kind: 'Shrub' }, 10, 2) && speciesFits({ latin: 'Platanus' }, 15, 5))
const C = crownsOf(), S = JSON.parse(fs.readFileSync('data/crown_species.json'))
let i = 0, wrong = 0; S.at.forEach((d, j) => { i += d; if (!C[i] || !speciesFits(S.species[S.s[j]], C[i].h, C[i].r)) wrong++ })
check('crown_species.json belongs to this trees.bin (else: node scripts/build_crown_species.mjs)', S.crowns === C.length && !wrong, wrong || '')
process.exit(bad ? 1 : 0)

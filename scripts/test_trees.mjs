#!/usr/bin/env node
// Checks how trees registered at one point are spread out (src/treeFit.mjs):  node scripts/test_trees.mjs
import { spreadTwins } from '../src/treeFit.mjs'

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
process.exit(bad ? 1 : 0)

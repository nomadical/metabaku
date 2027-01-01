// A building in a merged mesh stands on one level (src/stand.mjs): a neighbour's outline near a wall must not bend it.
import assert from 'node:assert/strict'
import { runsOf, levelRuns, skirts } from '../src/stand.mjs'

assert.deepEqual(runsOf([['a', 3], ['a', 6], ['b', 3], ['a', 3]]), [['a', 9], ['b', 3], ['a', 3]])

// a wall with one corner on the neighbour's ground, and the same building's fine parts in a second mesh
const far = Float32Array.from([36.8, 36.8, 35.4, 36.8, 36.8, 36.8, 12, 12, 13]), near = Float32Array.from([35.4, 35.4, 36.8])
const level = levelRuns([{ runs: [['palace', 6], ['school', 3]], bases: far }, { runs: [['palace', 3]], bases: near }])
assert.deepEqual([...far], [...Float32Array.from([36.8, 36.8, 36.8, 36.8, 36.8, 36.8, 12, 12, 12])])
assert.deepEqual([...near], [...Float32Array.from([36.8, 36.8, 36.8])])
assert.equal(level.size, 2)

// vertices of no building keep their own ground
const loose = Float32Array.from([1, 2, 3])
levelRuns([{ runs: [[undefined, 3]], bases: loose }])
assert.deepEqual([...loose], [1, 2, 3])
// a wall 6 m long on level 10; the ground falls to 9 at its far end: the wall goes on down, facing the same way
const wall = [0, 0, 0, 6, 0, 0, 6, 5, 0, 0, 0, 0, 6, 5, 0, 0, 5, 0], on = new Float32Array(6).fill(10)
const S = skirts(wall, on, [['w', 6]], x => 10 - x / 6)
assert.equal(S.length, 6)
assert.ok(S.every(([, d]) => d === 0 || d > 1))
const at = ([v, d]) => [wall[v * 3], wall[v * 3 + 1] - d], turn = ([a, b, c]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
assert.equal(turn(S.slice(0, 3).map(at)), turn([[0, 0], [6, 0], [6, 5]]))
assert.equal(turn(S.slice(3).map(at)), turn([[0, 0], [6, 0], [6, 5]]))
assert.equal(skirts(wall, on, [['w', 6]], () => 10).length, 0) // on level ground: nothing

console.log('level runs: ok')

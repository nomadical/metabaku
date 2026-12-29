// The Supreme Court of Azerbaijan on Yusif Səfərov street (2013): its measures, in metres. x runs along the front from its
// north end to the south, 0 in the middle; z out of the front wall towards the street; y up from the paving. No three.js.
// Plan: OSM's outline, squared up (scripts/test_supreme_court.mjs holds the two together). Heights: scaled from a panorama taken square to
// the front, good to about half a metre. Photos, panoramas and aerial imagery were looked at on 2026-12-28, not copied or traced.
export const HALF = 34.2, DEEP = 70 // the body: x -HALF..HALF, z 0..-DEEP
export const PORTICO = { half: 12.65, columns: 8, out: 4.4, floor: 2.2, r: 0.62, top: 14, cornice: 17, apex: 21.4, recess: 3.4, back: 14 }
export const SIDE = { from: -25.6, to: -47.6, out: 4.2, floor: 1.5, columns: 6 } // the porches on the two side streets
export const REAR = { from: -16.9, to: 23.8, out: 4 }
export const SILL = 4.9, COLUMN = 12.8, CORNICE = 15.2 // the great windows' row and what lies on it
export const ATTIC = { in: 3.6, top: 18.2 }, UPPER = { in: 5, top: 24 }, TOP = { half: 21, from: -13, to: -60, top: 26 }
export const TOWER = { x: 18, top: 27.4 } // over each side porch, from x to the wall
export const PYRAMID = { z: -28.5, half: 11, foot: 26.4, top: 32 }, HALL = { from: -41, to: -62, half: 9, top: 28.4 }
export const BAYS = { front: 8, sideFront: 9, sideBack: 8, rear: 13 }
export const STEPS = 13
// the walls in plan, from the portico's right side all round to its left: [x, z]
export const WALLS = [[PORTICO.half, 0], [HALF, 0], [HALF, SIDE.from], [HALF + SIDE.out, SIDE.from], [HALF + SIDE.out, SIDE.to], [HALF, SIDE.to], [HALF, -DEEP], [REAR.to, -DEEP], [REAR.to, -DEEP - REAR.out], [REAR.from, -DEEP - REAR.out], [REAR.from, -DEEP], [-HALF, -DEEP], [-HALF, SIDE.to], [-HALF - SIDE.out, SIDE.to], [-HALF - SIDE.out, SIDE.from], [-HALF, SIDE.from], [-HALF, 0], [-PORTICO.half, 0]]
export const columnX = i => (i / (PORTICO.columns - 1) * 2 - 1) * (PORTICO.half - 1.05)
// ALİ MƏHKƏMƏ in strokes, each letter 0..w wide and 0..1 high: [x0, y0, x1, y1]
const LETTERS = { A: [0.8, [0, 0, 0.4, 1], [0.8, 0, 0.4, 1], [0.17, 0.36, 0.63, 0.36]], L: [0.55, [0, 0, 0, 1], [0, 0, 0.55, 0]], İ: [0.08, [0.04, 0, 0.04, 1], [0.04, 1.14, 0.04, 1.24]], M: [0.95, [0, 0, 0.08, 1], [0.08, 1, 0.47, 0.2], [0.47, 0.2, 0.86, 1], [0.86, 1, 0.95, 0]], H: [0.7, [0, 0, 0, 1], [0.7, 0, 0.7, 1], [0, 0.5, 0.7, 0.5]], K: [0.7, [0, 0, 0, 1], [0, 0.42, 0.66, 1], [0.24, 0.6, 0.7, 0]],
	Ə: [0.8, [0.08, 0.86, 0.3, 1], [0.3, 1, 0.55, 0.98], [0.55, 0.98, 0.78, 0.72], [0.78, 0.72, 0.8, 0.4], [0.8, 0.4, 0.64, 0.1], [0.64, 0.1, 0.4, 0], [0.4, 0, 0.15, 0.1], [0.15, 0.1, 0, 0.48], [0, 0.48, 0.79, 0.48]] }
export function lettering(text = 'ALİ MƏHKƏMƏ', gap = 0.42) { let x = 0; const out = []; for (const c of text) { if (c === ' ') { x += 0.75; continue } const [w, ...S] = LETTERS[c]; for (const [a, b, d, e] of S) out.push([x + a, b, x + d, e]); x += w + gap } return { strokes: out, w: x - gap } }

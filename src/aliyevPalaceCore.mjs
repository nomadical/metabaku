// The Heydar Aliyev Palace (1972, renewed 2007-2008): its measures, in metres. x runs along the front, 0 in the middle, to the north;
// z out of the front towards Bülbül avenue, 0 at the roof's front edge; y up from the foot of the front steps. No three.js.
// Plan and heights: worked out from panoramas on three sides and aerial imagery, heights good to about a metre. OSM's outline has the front
// where a leaning aerial picture shows the roof; measured from the avenue it stands some 8 m further out, and so it is drawn.
// Photos, panoramas and aerial imagery were looked at on 2026-12-28, not copied or traced.
export const FLOOR = 3.4, TOP = 22
export const HALF = 28.4, BACK = 20 // half the width, at the front and at the back
export const DEEP = 68, FOOT = 82, EAVE = 6.4 // the flat roof's depth; where the leaning back comes down to, and how high its foot hangs
export const PLAIN = 10.5, PANEL = 3.1, PANELS = 16 // the sides: one plain piece in front, then panels each set in a little from the last
export const LIP = 14.1, MEET = 39 // the sides' lower edge climbs from the floor, MEET behind the front, to LIP at the front
export const GLASS = 10.5, SOFFIT = 19.3, BAYS = 15, INNER = 27.2, PIER = 0.8
export const DOORS = [4, 5, 9, 10], CANOPIES = [4, 5, 6, 7, 8, 9, 10] // bays, from 0
export const RIBS = 8, ROWS = 6 // the back
export const WING = { from: 39.5, to: 66, low: 9.8, high: 13.2, sill: 5.2 } // the red granite foyer on each side
export const STEPS = 22, TREAD = 0.38, LANDING = 4.8
export const TERRACE = { out: 5.4, back: 88, ramp: [46, 75], wide: 2.2 }
export const APRON = { x: 41, front: 20.5, back: -100 } // the paving, as far as the pavements along the streets
export const half = z => { const d = -z - PLAIN; return d <= 0 ? HALF : d >= PANEL * PANELS ? BACK : HALF - (HALF - BACK) / PANELS * (Math.floor(d / PANEL + 1e-6) + 1) }
export const under = z => z >= -MEET ? FLOOR + (LIP - FLOOR) * (1 + z / MEET) : z > -WING.to ? FLOOR : EAVE
export const terrace = z => HALF + TERRACE.out + (BACK - HALF) * Math.min(1, Math.max(0, -z / DEEP))
export const pierX = i => -INNER + 2 * INNER / BAYS * (i + 1)
export const PIER_FRONT = [[SOFFIT, 2.6], [16.4, 3.3], [13.6, 4.5], [11, 5.8], [9, 6.7], [7.2, 7.1], [5.8, 6.9], [4.7, 6.3], [3.9, 5.6], [FLOOR, 5]] // height, how far behind the roof's edge
export const RED = [[11.8, 10.4], [12.1, 9.6], [12.7, 8.8], [13.7, 8.1], [15.4, 7.75], [SOFFIT, 7.6]]
export const outline = () => [[HALF, 0], [HALF, -PLAIN], [BACK, -PLAIN - PANEL * PANELS], [BACK, -FOOT], [-BACK, -FOOT], [-BACK, -PLAIN - PANEL * PANELS], [-HALF, -PLAIN], [-HALF, 0]]
// the name in strokes, each letter 0..w wide and 0..1 high: [x0, y0, x1, y1]
const LETTERS = {
	H: [0.68, [0.07, 0, 0.07, 1], [0.61, 0, 0.61, 1], [0.07, 0.5, 0.61, 0.5]], E: [0.58, [0.07, 0, 0.07, 1], [0.07, 0.93, 0.58, 0.93], [0.07, 0.5, 0.52, 0.5], [0.07, 0.07, 0.58, 0.07]],
	Y: [0.72, [0.36, 0, 0.36, 0.45], [0.36, 0.42, 0.06, 1], [0.36, 0.42, 0.66, 1]], D: [0.7, [0.07, 0, 0.07, 1], [0.07, 0.93, 0.38, 0.93], [0.38, 0.93, 0.62, 0.7], [0.62, 0.7, 0.62, 0.3], [0.62, 0.3, 0.38, 0.07], [0.38, 0.07, 0.07, 0.07]],
	Ə: [0.74, [0.08, 0.84, 0.3, 0.94], [0.3, 0.94, 0.5, 0.92], [0.5, 0.92, 0.67, 0.7], [0.67, 0.7, 0.67, 0.34], [0.67, 0.34, 0.5, 0.08], [0.5, 0.08, 0.25, 0.08], [0.25, 0.08, 0.07, 0.3], [0.07, 0.3, 0.07, 0.48], [0.07, 0.48, 0.67, 0.48]],
	R: [0.68, [0.07, 0, 0.07, 1], [0.07, 0.93, 0.45, 0.93], [0.45, 0.93, 0.6, 0.8], [0.6, 0.8, 0.6, 0.62], [0.6, 0.62, 0.45, 0.48], [0.45, 0.48, 0.07, 0.48], [0.38, 0.48, 0.62, 0]], L: [0.55, [0.07, 0, 0.07, 1], [0.07, 0.07, 0.55, 0.07]],
	İ: [0.14, [0.07, 0, 0.07, 1], [0.07, 1.12, 0.07, 1.26]], I: [0.14, [0.07, 0, 0.07, 1]], V: [0.72, [0.06, 1, 0.36, 0.03], [0.36, 0.03, 0.66, 1]], A: [0.74, [0.06, 0, 0.37, 0.98], [0.37, 0.98, 0.68, 0], [0.18, 0.32, 0.56, 0.32]],
	S: [0.64, [0.57, 0.8, 0.42, 0.93], [0.42, 0.93, 0.2, 0.93], [0.2, 0.93, 0.07, 0.78], [0.07, 0.78, 0.12, 0.6], [0.12, 0.6, 0.52, 0.42], [0.52, 0.42, 0.58, 0.24], [0.58, 0.24, 0.44, 0.07], [0.44, 0.07, 0.2, 0.07], [0.2, 0.07, 0.06, 0.2]] }
export const NAME = 'HEYDƏR ƏLİYEV SARAYI', LETTER = 2
export function lettering(text = NAME, gap = 0.3) { let x = 0; const strokes = []; for (const c of text) { if (c === ' ') { x += 1; continue } const [w, ...S] = LETTERS[c]; for (const [a, b, d, e] of S) strokes.push([x + a, b, x + d, e]); x += w + gap } return { strokes, w: x - gap } }

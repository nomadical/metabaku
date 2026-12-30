// The castle carousel on the boulevard: its measures, shared with scripts/test_carousel.mjs.
// From photos of 2024-2025 and aerial imagery, used as references only: heights by the December 2025 photo (the eye 25 m from the middle),
// widths by the imagery. It is not in OpenStreetMap; its place is set against OSM's fountain beside it.
// The frame, in metres: z out through the entrance (south-west), x to the right as one looks at it from there, y up from the terrace's floor
export const N = 10, BAY = 2 * Math.PI / N // arches; the first looks out along z, pillars stand between them
export const TERRACE = { r: 15.15, up: 0.35 } // its floor over the ground in the middle
export const WALL = { r: 8.7, thick: 0.36, spring: 2.64, rise: 1.26, half: 2.42, top: 4.6 } // half: of an arch, along the wall
export const PILLAR = { half: 0.29, y: 2.5 }
export const PARAPET = { r: 8.95, y: 4.86, valley: 5.22, per: 6 } // merlons to a bay
export const ROOF = { r: 8.66, y: 4.75, tip: 9.7 }
export const FRAME = 2.55 // the glazing's transom
// how high the wall's opening is at `s` metres along it from the arch's middle
export const arch = s => Math.abs(s) >= WALL.half ? 0 : WALL.spring + WALL.rise * Math.sqrt(1 - (s / WALL.half) ** 2)
// a merlon's outline: three lobes, stepped like a wave; u: -0.5..0.5 of its width, w metres wide
const LOBES = [[0, 0.17, 0.17], [0.23, 0.07, 0.14], [0.4, -0.02, 0.12]]
export const merlon = (u, w) => { let h = 0; for (const [c, y, r] of LOBES) { const d = (Math.abs(u) - c) * w / 0.9; if (Math.abs(d) < r) h = Math.max(h, y + Math.sqrt(r * r - d * d)) } return h }
// the shields over the pillars, from the one left of the entrance on towards the right. The three marked `guess` are in no photo
export const SHIELDS = ['chevron', 'cross', 'square', 'serpent', 'bars', 'quarters', 'tower', 'pales', 'fleurs', 'rays'], GUESS = ['quarters', 'tower', 'pales']
export const shieldAt = i => BAY * (i - 0.5)
// what turns: a floor with beasts in two rings, a drum in the middle, stairs to a second floor with more horses
export const DECK = { r: 6.5, y: 0.3 }, UPPER = { r: 4.7, y: 2.95 }, DRUM = 1.45, TOP = { r: 5.5, y: 5.3, tip: 6.5 }
export const STAIRS = { at: [0.35, 0.35 + Math.PI], from: 6.05, to: 4.1, wide: 0.75, n: 13 } // angles; they climb inwards
const free = a => STAIRS.at.every(s => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) > 0.3)
const ring = (n, r, kinds, y, from = 0) => Array.from({ length: n }, (_, i) => ({ a: from + i * 2 * Math.PI / n, r, y, kind: kinds[i % kinds.length], coat: (i * 7 + Math.round(r)) % 6, phase: i * 2.4 + r }))
export const BEASTS = [
	...ring(16, 5.55, ['horse', 'horse', 'giraffe', 'horse', 'tub', 'horse', 'pig', 'horse'], DECK.y).filter(b => free(b.a)),
	...ring(9, 3.75, ['horse', 'horse', 'pig'], DECK.y, 0.2).filter(b => free(b.a)),
	...ring(10, 3.95, ['horse'], UPPER.y, 0.3).filter(b => STAIRS.at.every(s => Math.abs(Math.atan2(Math.sin(b.a - s), Math.cos(b.a - s))) > 0.24)),
]
export const RIDE = 24 // seconds a turn
export const KIOSK = { at: [3.95, 17.1], r: 1.15, wall: 2.35, turn: 0.2 }
export const RAMP = { x: [-1.5, 2.55], z: [14.9, 18.6] }

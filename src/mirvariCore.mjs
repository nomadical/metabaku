// The Mirvari ("Pearl") café on the boulevard, 1962: its measures, shared with scripts/test_mirvari.mjs.
// Sizes and heights: aerial imagery, street panoramas of 2015-2022 and photos, used as references only. It is not in OpenStreetMap's
// buildings; its place comes from the paths and lawns round it there.
// The frame, in metres: z towards the sea, x to the right as one looks at it from there, y up; 0, 0 is under the middle of the shell
export const DECK = { half: 8.4, y: 2.7, band: 0.42, wall: 7.1 } // the square terrace, its white edge, the walls set back under it
export const SHELL = { n: 8, mid: 3.7, tip: [11.6, 5.35], foot: 8.3, thick: 0.08 } // eight petals: height in the middle, a petal's tip [out, up], where the valleys come down; heights over the terrace
const A = Math.PI / SHELL.n, fx = SHELL.foot * Math.cos(A), T = Math.tan(A)
export const BEND = { up: (SHELL.tip[1] - SHELL.mid) / SHELL.tip[0] ** 2 }; BEND.down = (BEND.up + SHELL.mid / fx ** 2) / T ** 2
export const rise = (x, y) => SHELL.mid + BEND.up * x * x - BEND.down * y * y // a petal: a saddle, x along its middle, y across
const lean = (SHELL.tip[0] - fx) / SHELL.tip[1] // the plane that cuts a petal's edge leans out by this
export const edge = t => { let a = 6, b = 13; for (let i = 0; i < 40; i++) { const r = (a + b) / 2, x = r * Math.cos(t), h = rise(x, r * Math.sin(t)); if (x < fx + lean * h) a = r; else b = r } return a } // how far a petal reaches at the angle t from its middle
export const TOWER = { x: [8.75, 11.35], z: [-4.9, -3.7], top: 8.9 } // the white chimney slab
export const STAIR = { z: [-3.4, -0.9], n: 17, tread: 0.3 }
export const PERGOLAS = [[-5.3, -1.9, 10.9, 16.4], [-1.4, 4.4, 12.5, 16.4], [4.8, 8.9, 11, 16.4]], PERGOLA = 2.85
export const TREES = { z: 18.2, x: Array.from({ length: 8 }, (_, i) => -10.6 + i * 3), h: 2.9 } // clipped cypresses along the promenade, from the footpath on (OpenStreetMap's, 13 m to the left)
export const TABLES = [[0, 5.6], [5.4, 0.3], [-5.4, 0], [3.9, 3.9], [-3.9, 3.9], [-3.9, -3.9], [3.9, -3.9], [0, 2.5], [2.6, 0], [-2.6, 0], [0, -2.4], [6.9, 6.9], [-6.9, 6.9]] // under the petals' crowns, out of the valleys
export const BAR = [-1.9, 1.9, -6.2, -5.4]
export const LEVEL = 7, FALL = 0.038, RAISE = 0.065 // the garden: RAISE over the ground at this z, falling this much per metre towards the sea, a little faster than the ground
export const FLAGS = 0.06, GARDEN = [[-9.4, 8.3, 14.6, 17], [8.3, -5.6, 14.6, 8.3]] // its flagstones: their top over the garden's own level, and where they lie [x0, z0, x1, z1]
export const gardenAt = z => RAISE + FALL * (LEVEL - z)

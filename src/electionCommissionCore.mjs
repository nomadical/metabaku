// The Central Election Commission, Süleyman Sani Axundov street: its measures, shared with scripts/test_election_commission.mjs.
// Windows, cornices, columns and the porch: three street panoramas of 2023 solved together against the outline's length (about 15 cm);
// the back: one panorama of 2022 (about half a metre); ornament: press photos. References only. Outline: OpenStreetMap (ODbL).
// The frame, in metres: x along the street front from its middle to the east, z out to the street from the two projecting blocks, y up
// from the terrace. The building is the same on both sides of x = 0
export const HALF = 21.5, DEEP = 26.5, END = -1.8, NOTCH = { half: 8.25, z: -20.3 } // END: how far the corner blocks stand back; NOTCH: cut in the back
export const BLOCK = [4.25, 13.5], STRIP = [13.5, 15.1, -2.6], BREAK = [8.6, 0.35] // BLOCK: the projecting ones; STRIP: sunk between, filled with carved lattice; BREAK: the outer part of the foot stands out
export const GLASS = -1.4 // the glass front between the blocks
export const X = [6.8, 11.18], XE = 18.3, W = 0.76, WE = 1.05 // the windows' middles and half widths; E: of the corner blocks
export const BACK = [12, 15.2, 19.1], BACKW = 0.68, SUNK = [2.2, 6.5], SIDES = 7
// the three parts of its height: [foot, top] of the tall arched window and of the plain one under it, and the cornice over them
export const FOOT = { tall: [7.1, 12.3], plain: [1.97, 5.6], cornice: [13.6, 14.9] }
export const MIDDLE = { tall: [20.15, 27.2], plain: [15.4, 19.3], cornice: [28, 29.4], cap: 24.8, pedestal: 16.5 }
export const HEAD = { tall: [33.7, 39.6], plain: [30, 32.6], cornice: [41.2, 42.45], low: [30.05, 35.7], lowCornice: [37.1, 38.4] } // low: the corner blocks', ending a storey earlier
export const ATTIC = { half: 5.2, top: 45.8, foot: 43 }, PENT = { half: 15.6, z: -2.1, cornice: [41.4, 42.5] } // what stands over the glass front; the storey behind over all
export const TURRET = { half: 13, z: [-12, -25.4], top: 45.2 }
export const COLUMNS = [5.48, 8.42, 9.62, 12.5], ENDCOLS = [16.72, 19.95]
export const PORCH = { half: 4.85, out: 4.5, floor: 2.13, arches: [-3.1, 0, 3.1], arch: 1.08, spring: 10.85, rise: 1.5, cap: 10.3, cols: [-1.56, 1.56], apex: 16.75 }
export const DOOR = { at: 18.3, half: 2.35, arch: 1, z: -0.2, floor: 1.5, spring: 4.2, apex: 5.5, eaves: 5.7, gable: 6.9 } // the two side doors
export const ANNEXE = { x: [-8.4, 9.5], z: -44, mid: [-4.6, 5.7, -45.7], cornice: [11.9, 13], top: 13.7 } // low and blind, behind
export const PLINTH = 1.3, NAME = 'MƏRKƏZİ SEÇKİ KOMİSSİYASI', TERRACE = { x: 24, z: 19.5 }
export const side = i => END - (DEEP + END) * (i + 0.5) / SIDES // the middles of the side fronts' windows
// a pointed arch over an opening of half width h: points from its left foot round, [x, y] from the middle of the springing line
export const pointed = (h, rise, n) => Array.from({ length: 2 * n + 1 }, (_, i) => { const t = i <= n ? i / n : (2 * n - i) / n, a = t * Math.PI / 2; return [(i <= n ? -1 : 1) * h * Math.cos(a), rise * (0.74 * Math.sin(a) + 0.26 * t ** 2.4)] })

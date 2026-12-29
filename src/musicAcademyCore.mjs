// The Hajibeyov Baku Music Academy, its forecourt with the monument, and its Opera Studio behind: the measures, in metres.
// x runs along the front, 0 in the middle, to the west (a viewer's right); z out of it, towards the park; y up from the pavement there. No three.js.
// Plan: OSM's outlines. Heights and the fronts' division: worked out from panoramas and photos, good to about half a metre.
// Photos, panoramas and aerial imagery were looked at on 2026-12-29, not copied or traced.
export const FLOOR = 2.3, PLAZA = 0.8 // the portico's floor, the square before it
export const MID = { half: 13.5, deep: 18, open: 8.9, back: -3.6, soffit: 13.9, attic: 15.6, frieze: 18.45, top: 20.2, low: 19.7 } // the middle block and its portico
export const COLUMN = { n: 6, pitch: 3.35, r: 0.43, z: -0.62 }
export const colX = i => (i - (COLUMN.n - 1) / 2) * COLUMN.pitch
export const WING = { z: -4.4, east: -34.8, west: 34.1, back: -49, belt: 4.1, band: 10, sill: 10.9, arch: [11.1, 12.15, 12.85], frieze: 13.1, top: 14.9, roof: 14, relief: 4.7, arches: 13, strips: 4 }
export const STEP = 0.7 // how far the avenue front's middle stands back
// the avenue front, from the corner on the square: [from, to, set back, bays, bays' first edge, bay's width]
export const AVENUE = [[0, 15.5, 0, 3, 2.9, 3.3], [15.5, 21, STEP, 0, 0, 0], [21, 44.6, 0, 6, 1.3, 3.5]]
export const GATE = 1 // which bay of the further part has the gate
export const COURT = [11.5, 25, -39.6, -24], NOTCH = [-25, -13, -49, -30] // x0, x1, z0, z1: the yard inside, the one open to the Opera Studio
export const OPERA = { x0: -35.9, x1: 33.9, z0: -77.3, z1: -49.1, top: 19.2, low: 18.4, portal: 7.4, strip: 1.7, pier: 1.7, slope: 1.7, set: 2.6, lip: 17.6, head: 14.6, canopy: 4.7, ledge: 4.4 }
// the forecourt: flights [half width, highest floor, steps, where the top step's edge lies]
export const FLIGHTS = [[10.6, FLOOR, 3, 3.3], [15.5, FLOOR - 0.45, 7, 5.9]], RISE = 0.15, TREAD = 0.36
export const SQUARE = { half: 27, front: 23.2, steps: 5, bed: 33 }
export const MONUMENT = { z: 13.3, step: 0.15, steps: 2, h: 3.1, r: 1.22, zc: 0.27, front: [1.12, 0.75], side: 1.2, panel: 1.13, back: -1.08 } // its platform's steps; the stone: a round front about zc, flat sides
export const NAME = ['BAKI MUSİQİ AKADEMİYASI', 'ÜZEYİR HACIBƏYLİ ADINA'], SCHOOL = ['İXTİSAS MUSİQİ', 'MƏKTƏB-STUDİYASI'], STUDIO = ['OPERA', 'STUDİYASI'], CARVED = ['ҮЗЕЈИР', 'ҺАҸЫБƏЈОВ', '1885-1948'] // on the monument, in the alphabet of 1960

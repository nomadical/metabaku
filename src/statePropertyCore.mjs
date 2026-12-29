// The State Property Committee's tower on Yusif Səfərov street: its measures, shared with scripts/test_state_property.mjs.
// Sizes and heights: four street panoramas of April 2019 solved together (corners seen from several places), the committee's own press
// photos and aerial imagery, used as references only. Outline: OpenStreetMap (ODbL), moved 3 m east: it is traced from the roof, which leans.
// The frame, in metres: x along the front to the south, z out towards the street, y up; 0, 0 is under the middle of the tower's front
export const HALF = 11.5, DEEP = 23, BASE = 6.5 // the tower: half its width, its depth, where it leaves the podium
export const ROWS = 7, ROW = 3.3, SILL = 8.5, STRIP = 1.35 // storeys of offices: the pitch, the lowest window strip's foot, a strip's height
export const CAP = [30, 31.3], SLOPE = { run: 1.5, rise: 1.9, inner: 5.2, top: 33.6 }, DECK = 31.6 // the pale band, the glazed eaves over it, the sunken roof
export const PIER = { front: 3.4, side: 3.3, top: 18.4, out: 0.35 }, REAR = 2.2 // the low corner piers before, the full ones behind
export const BOX = { half: 8.1, y0: 23.1, out: 0.65 } // the raised glass box on the front
export const POD = { x0: -14.5, x1: 18.5, z0: -25, z1: 7.6, floor: 1.2, sill: 1.35, lintel: 4.65, band: 5.25, eaves: 5.8, top: 6.6, back: 0.85 }
export const BAYS = [[-13.4, -10.3], [-9.75, -4.55], [4.55, 9.75], [10.3, 15.9], [16.5, 17.4]] // glazed bays of the podium's front; the door is between
export const DOOR = 4 // half the open porch
export const SIDE = { n: 6, end: 1.1, pier: 0.55, door: 3 } // the bays of its south side, west to east
export const CANOPY = { half: 3.6, z1: 12.6, spring: 4.35, crown: 5.25, pylon: [2.9, 10.4, 7.5] }
export const STEPS = 7, TREAD = 0.32, LAND = 8.3 // the flight under the canopy: its top edge
export const HEDGE = { z: [13.4, 14.6], x: [[4.6, 18.5], [-14.5, -4.6]] }
export const COURT = [[-14.5, 18.5, 7.6, 14.9, 'kr'], [18.5, 26.5, -25, 14.9, 'l']] // paving before it and south of it: x0, x1, z0, z1, sides nobody sees

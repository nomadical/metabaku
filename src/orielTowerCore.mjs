// The tall house with the two dark oriels by the "Bakı" hotel, 28 May street 21A: its measures, shared with scripts/test_oriel_tower.mjs.
// Floors, windows and the front's rhythm: street panoramas of 2019, 2023, 2024 and 2026 solved against the outline (every floor 3.5 m);
// the granite storey: visitors' photos of the bank in it. References only. Outline: OpenStreetMap (ODbL).
// The frame, in metres: x along the front to the right (east) as one looks at it from 28 May street, z out to the street, y up from the
// pavement; 0, 0 is the middle of the front. Left and right are alike, so most places are given once, for x > 0
export const HALF = 22.6, DEEP = 21.3, STEP = 1.5 // STEP: how far the end bays stand back over the shoulder
export const PLINTH = 0.35, BAND = [7.15, 8], FLOOR = 3.5, FLOORS = 12
export const floor = r => BAND[1] + FLOOR * (r - 1), sill = r => floor(r) + 0.7 // r: 1, the first over the granite storey, to 12
export const WIN = 2, SHOULDER = 33, CORNICE = [50, 51.8], ROOF = [57.2, 58.7], INSET = 1.7
// the granite storey: arches, the portals with one column each side of a door (under the oriels), the middle one with two each side
export const ARCHES = [6.3, 10, 20.9], ARCH = { half: 1.2, foot: 0.5, spring: 5 }, PORTAL = { at: 15.62, half: 3.2, out: 1.03, cols: [2.6] }, MIDDLE = { at: 0, half: 4.2, out: 0.8, cols: [2.1, 3.25] }
export const DOOR = { half: 0.95, top: 2.5, sign: 3.45, gable: [3.85, 4.7], eye: 5.75 }
// over it: the oriels, a strip of arched loggias on each side of them, a beige wall with balconies, three granite strips in the middle
export const ORIEL = { at: PORTAL.at, back: 2.75, front: 1, out: 1.65, foot: [9.5, 11.5], top: 50, crown: 52.1 }
export const STRIPS = [11.35, 20.1], STRIP = { half: 1.35, spring: 30.5 }, BALCONY = 5.7, PIERS = [0, 2.85], SUNK = -0.6
// a side front, measured from its street corner: three rows of windows, [middle, half the width]; the first and last stand in a tall arch
export const SIDE = [[5.14, 1.23], [10.4, 1.05], [15.69, 1.28]], FIELD = 2.6, ARCHED = 7, HOOD = 33.2, LOWER = [4.95, 7.0]

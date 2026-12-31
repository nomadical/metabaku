// The State Migration Service, Binəqədi highway 202: its measures, shared with scripts/test_migration_service.mjs.
// Sizes and heights: street panoramas of 2021 from the avenue solved against the outline's length, one of 2022 from the yard for the back,
// a photo of 2017 for the evening lights, aerial imagery for the roof. References only. Outline: OpenStreetMap (ODbL).
// The frame, in metres: x along the front, to the right (south-west) as one looks at it from the avenue, z out to the avenue, y up;
// 0, 0 is the middle of the front, in the plane of the ground floor's wall
export const HALF = 26.9, DEEP = 17.6, SET = 0.4 // the upper floors stand back this far
export const PITCH = 4, FIRST = 9, ARCHES = [0, 1, 2, 3, 4].map(i => FIRST + i * PITCH) // to both sides
export const ARCH = { half: 1.23, foot: 0.95, spring: 5.2 } // the ground floor's windows
export const BAND = [7.25, 8.5], CORNICE = [22.2, 23.6], RAIL = 24.7
export const SILLS = [8.95, 12.4, 15.9, 19.35], WIN = { w: 1, h: 1.65, off: 0.88 }, PAIRS = ARCHES.slice(0, 4) // twin windows over four of the arches
export const TALL = { x: ARCHES[4], half: 0.98, foot: 8.7, spring: 16.9, sill: 18.6, up: { half: 0.5, foot: 19.3, spring: 20.9 } } // the narrow bays at the ends
export const PORTAL = { half: 4.3, out: 1.4, open: 1.42, cols: [1.95, 2.75, 3.55], colZ: 0.85, r: 0.34, block: 19.9, crown: [28.2, 29.8], band: 5.3, bandOut: 1.75 }
export const ARC = { half: 1.95, spring: 21.7 } // the arch in the block over the portal
export const NAME = 'DÖVLƏT MİQRASİYA XİDMƏTİ', DOOR = 2.9
export const ground = (x, z) => 0.036 * x - 0.012 * (z - 3) - 0.5 // the game's terrain round it
export const LAWN = { x: [-22, 20], near: 9.2, far: 19 }

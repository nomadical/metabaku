// Çay Bağı 145 by the Haji Gayib bath-house: the house with cut corners behind it, its top floor all glass (4 Böyük Qala),
// and the low glazed hall beside the domes on the bath's roof. Layout, shared by the model (teaGarden.mjs) and walk mode
// (oldMonumentsCore.mjs). No three.js here. Scene metres and heights as in oldMonumentsCore.mjs.
// The house is OSM's outline; its fronts are read off the owner's photo and Commons photos from the Maiden Tower, the low
// hall off one Commons photo of 2017 (reference only): where it ends to the west is a guess.
export const HOUSE = { on: [-1147, 940], h: 12.2, glass: 2.9,
	P: [[-1166.5, 925.2], [-1153.2, 920.7], [-1151.2, 926.9], [-1144.5, 936.5], [-1148.9, 942.2], [-1155.8, 935.1], [-1162.8, 937.5]],
	floors: [0, 4.2, 7.9, 11.5], // the storeys' feet, the cornice's
	fronts: [{ side: 1, bays: 2 }, { side: 2, bays: 4 }, { side: 3, bays: 2, door: 1, sign: true }, { side: 4, bays: 3, pairs: true }, { side: 5, bays: 2 }] }
export const HALL = { on: [-1117.5, 968.6], floor: 4.42, h: 2.7, P: [[-1143.4, 951.4], [-1146.3, 966.3], [-1151.4, 964.8], [-1149.2, 953.2]] } // on: the bath's; side 0 stands open to the domes
export function teaSolids() {
	const wall = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * 0.12, z = (b[0] - a[0]) / l * 0.12; return [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]] }
	const s = (P, bottom, top, on) => ({ P, holes: [], bottom, top, on }), F = HALL.floor
	return [s(HOUSE.P, -2, HOUSE.h + HOUSE.glass, HOUSE.on), s(HALL.P, -1, F, HALL.on), s(HALL.P, F + HALL.h, F + HALL.h + 0.5, HALL.on), ...[1, 2, 3].map(i => s(wall(HALL.P[i], HALL.P[(i + 1) % 4]), F, F + HALL.h, HALL.on))]
}

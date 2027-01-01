// The crossing of Nizami and Rəsul Rza streets, shop by shop: which place has which stretch of the ground floor, and
// the arcade of the two-storey house on the north-east corner with a bakery one can walk into.
// The places and their order are OpenStreetMap's (scripts/nizami_places.csv); how the fronts look is from photos
// (Wikimedia Commons: "Nezami Street", "Yaşayış binası, Nizami küçəsi, 50 (2)", "Baku Targov"; and one public 360° photo
// of the crossing, 2017), reference only. Rooms behind the glass, and the bakery's inside, are made up from the kind of
// shop; places mapped without a name get the word for what they are. No three.js: nizami.mjs draws it,
// scripts/test_nizami.mjs checks it. Metres east and north of Fountains Square's ORIGIN.
import { toLonLat, toLocal, inside, edgeDist } from './fountainsSquareCore.mjs?v=1'
import { CORNER, P as CUT0, Q as CUT1 } from './cutCornerCore.mjs?v=1'
import { hollowed } from './xaqaniCore.mjs?v=1'
import { opened, KIOSK, kioskAt, PASSAGE, solids as wingedSolids } from './wingedHouseCore.mjs?v=2'
import { opened as openedScroll, solids as scrollSolids, PASSAGE as THROUGH } from './scrollHouseCore.mjs?v=1'
import { opened as openedPassage, solids as passageSolids } from './passageHouseCore.mjs?v=1'
import { solids as cafeSolids, blunted } from './cornerCafeCore.mjs?v=1'
import { solids as ozsutSolids } from './sapphireHousesCore.mjs?v=1'
import { opened as openedMado, solids as madoSolids, split, PASSAGE as MADO } from './madoHouseCore.mjs?v=1'
import { opened as openedLane, solids as laneSolids, MIDDLE, PASSAGE as ONWARD } from './laneHousesCore.mjs?v=2'

export const GH = 4.4 // the ground storey's height
export const KINDS = ['clothes', 'shoes', 'jewelry', 'pharmacy', 'optician', 'books', 'food', 'houseware', 'flowers']
const shop = (kind, name = '', door = 0, look = 'dark') => ({ t: 'shop', kind, name, door, look })
const P = { t: 'portal' }, B = { t: 'blank' }, V = { t: 'void' }
// at: a point inside; h: metres, where photos show another height than the map's; rows/hang: the storeys above, as in
// scripts/city_facades.json; walls: from a to b as seen from the street left to right, bays likewise; low: the roof behind a front in relief
export const HOUSES = [
	{ // the south-west corner, from the lane to Fountains Square up Rəsul Rza: the jeweller's behind iron railings; relief: scrollHouse.mjs
		at: [180, 172], relief: 'scroll', h: 17.6, col: '#d2c3a2', win: [1.3, 2.2],
		faces: [
			{ at: [190.95, 140.8], rows: ['..', 'fr', 'rf', 'rr'], hang: [['balcony', 1, 0, 0], ['balcony', 2, 1, 1]] }, { at: [195.75, 144.7], alone: 1, rows: ['.', 'f', 'f', 'f'], hang: [['balcony', 1, 0, 0], ['balcony', 2, 0, 0], ['balcony', 3, 0, 0]] },
			{ at: [186, 164.5], rows: ['..........', 'rrfrrrfrrr', 'rrfrrrfrrr', 'rrrrrrrrrr'], hang: [['balcony', 1, 2, 3], ['balcony', 1, 6, 7], ['balcony', 2, 2, 3], ['balcony', 2, 6, 7]] },
			{ at: [172.4, 182.3], alone: 1, rows: ['.', 'f', 'f', 'r'], hang: [['balcony', 1, 0, 1], ['balcony', 2, 0, 1]] },
			{ at: [164.3, 179.8], alone: 1, rows: ['...', 'rfr', 'rfr', 'rrr'], hang: [['balcony', 1, 1, 2]] }],
		walls: [
			{ a: [187.2, 139.5], b: [194.7, 142.1], bays: [P, P] },
			{ a: [194.7, 142.1], b: [196.8, 147.3], bays: [P] },
			{ a: [196.8, 147.3], b: [175.2, 181.7], bays: [P, shop('houseware', 'Madame Coco', 1, 'white'), shop('houseware', 'Madame Coco', 0, 'white'), P, B, shop('clothes', 'Mango'), shop('clothes', 'Mango', 1), shop('clothes', 'Mango'), shop('pharmacy', 'Avis Aptek', 1, 'green'), shop('pharmacy', 'Avis Aptek', 0, 'green')] },
			{ a: [175.2, 181.7], b: [169.7, 182.8], bays: [{ ...shop('jewelry', 'Captain Silver'), rail: 1 }] },
			{ a: [169.7, 182.8], b: [159, 176.9], bays: [shop('jewelry', 'Captain Silver', 1), P, B] }],
	},
	{ // next to it down the lane, over the covered passage with the restaurant Passage 145; relief: passageHouse.mjs. Its other walls look on yards and roofs
		at: [172, 145], relief: 'passage', h: 17.6, col: '#d2c3a2', win: [1.3, 2.2],
		faces: [{ at: [175.6, 135.55], rows: ['......', 'rrfrrf', 'frfrfr', 'rfrrfr'], hang: [['balcony', 1, 2, 2], ['balcony', 2, 0, 0], ['balcony', 2, 2, 2], ['balcony', 3, 1, 1]] }, { at: [158.05, 142.35], yard: 1, rows: ['......', '......', 'rrrrrr', 'rrrrrr'], hang: [] }],
		walls: [{ a: [164, 131.6], b: [187.2, 139.5], bays: [shop('food'), shop('food', '', 1), shop('food'), P, shop('clothes', '', 1), shop('clothes')] }],
	},
	{ // south-east, down Rəsul Rza; relief: the end of Nizami 50's wing (nizami50.mjs), one front with it (photo, 2022)
		at: [208, 165], relief: 'wing', h: 18.9, col: '#d8caab', win: [1.2, 2],
		faces: [{ at: [200, 162], rows: ['....', 'rffr', 'rffr', 'rrrr'], hang: [['balcony', 1, 1, 3], ['balcony', 2, 1, 2]] }],
		walls: [{ a: [195.7, 169.8], b: [204.6, 153.8], bays: [shop('clothes', 'Romantic', 1, 'white'), shop('books', 'Kitab', 1), shop('books', 'libraff', 0, 'red'), shop('flowers', 'Gül', 0, 'green')] }],
	},
	{ // the Xaqani shopping centre, from Rəsul Rza round to Xaqani Street; relief: xaqani.mjs
		at: [240, 142], relief: 'xaqani', h: 19.2, col: '#d2c7b1', win: [2.6, 1.4],
		faces: [{ at: [214.3, 139.5], rows: ['.........', ...Array(4).fill('rrrrrrrrr')], hang: [] }, { at: [226.4, 124.6], alone: 1, rows: ['.', 'r', 'r', 'r', 'r'], hang: [] }, { at: [248.9, 130.8], rows: ['...........', ...Array(4).fill('rrrrrrrrrrr')], hang: [] }],
		walls: [
			{ a: [204.6, 153.8], b: [224.1, 125.2], bays: [shop('clothes', 'ERNO', 0, 'grey'), shop('clothes', 'ERNO', 1, 'grey'), shop('clothes', 'Damat Tween', 0), { ...P, name: 'Xaqani Ticarət Mərkəzi' }, shop('food', 'Kafeden', 1, 'wood'), shop('houseware', 'Çinici'), shop('houseware', 'Çinici')] },
			{ a: [224.1, 125.2], b: [228.8, 124], bays: [shop('houseware', 'Çinici', 1)] },
			{ a: [228.8, 124], b: [269, 137.7], bays: [shop('houseware', 'Çinici'), shop('houseware', 'Çinici'), shop('food', 'Salam Baku', 1, 'blue'), shop('clothes', 'Brands', 0), { ...P, name: 'Xaqani Ticarət Mərkəzi' }, shop('clothes', 'Podium', 0), shop('food', 'Baku Center Inn', 1, 'blue'), shop('clothes')] }],
	},
	{ // N. Rəfibəyli 24, on the corner of Rəsul Rza and the lane to Fountains Square; relief: wingedHouse.mjs
		at: [203, 121], relief: 'winged', h: 14.6, col: '#cdb68c', win: [1.06, 2.1],
		faces: [{ at: [211, 125.1], rows: ['.....', 'rrffr', 'rrffr'], hang: [['balcony', 1, 2, 3], ['balcony', 2, 2, 3]] }, { at: [204.8, 130.8], alone: 1, rows: ['.', 'f', 'f'], hang: [['balcony', 1, 0, 0], ['balcony', 2, 0, 0]] }, { at: [196.8, 129.7], rows: ['.....', 'rrrrr', 'rrrrr'], hang: [] }, { at: [200.35, 111.95], yard: 1, rows: ['.', 'r', 'r'], hang: [] }],
		walls: [
			{ a: [214.7, 120.2], b: [207.4, 130], bays: [{ ...P, name: 'MARKET' }, shop('food', 'Entrée', 0, 'wood'), P] },
			{ a: [207.4, 130], b: [202.2, 131.6], bays: [{ ...P, name: 'Entrée' }] },
			{ a: [202.2, 131.6], b: [191.4, 127.8], bays: [shop('food', '', 1), shop('food'), shop('food')] }],
	},
	{ // down the lane to Fountains Square, two houses with one long front; relief: laneHouses.mjs
		at: [185, 117], relief: 'lane', h: 14.6, col: '#cdb68c', win: [0.95, 2.1],
		faces: [{ at: [181.2, 124.3], rows: ['......', 'aaaaaa', 'rrrrrr'], hang: [['balcony', 1, 0, 0], ['balcony', 1, 3, 3], ['balcony', 2, 0, 0], ['balcony', 2, 2, 4]] }],
		walls: [{ a: [191.4, 127.8], b: [170.9, 120.7], bays: [P, shop('food', '', 1), shop('food'), shop('food', '', 1), shop('food'), shop('food')] }],
	},
	{
		at: [160, 107], relief: 'lane', h: 14.6, col: '#cdb68c', win: [0.95, 2.1],
		faces: [{ at: [159.6, 117], rows: ['......', 'rrrrrr', 'rrrrrr'], hang: [['balcony', 1, 0, 0], ['balcony', 2, 0, 0]] }, { at: [147.3, 110.9], alone: 1, rows: ['.', 'f', 'f'], hang: [['balcony', 1, 0, 0], ['balcony', 2, 0, 0]] }],
		walls: [{ a: [170.9, 120.7], b: [148.3, 113.2], bays: [shop('food', '', 1), shop('food'), shop('food'), shop('food'), shop('food'), shop('food', '', 1)] }, { a: [148.3, 113.2], b: [146.3, 108.6], bays: [shop('food', '', 1)] }],
	},
	{ // Nizami 50, the round corner of the photos; relief: drawn by nizami50.mjs but on phones and in light mode
		at: [215, 194], relief: 'n50', col: '#d6c8a8', win: [1.3, 2.1],
		faces: [
			{ at: [216, 198.5], alone: 1, rows: ['.............', 'rrrfrrfrrrrfr', 'rrrfrrfrrrrfr', 'rrrrrrrrrrrrr'], hang: [['balcony', 1, 3, 4], ['balcony', 1, 6, 7], ['balcony', 1, 11, 12], ['balcony', 2, 3, 4], ['balcony', 2, 6, 7], ['balcony', 2, 11, 12]] },
			{ at: [188.6, 189.2], alone: 1, rows: ['.', 'p', 'p', 'p'], hang: [['balcony', 1, 0, 1]] },
			{ at: [187.1, 186.5], alone: 1, rows: ['.', 'p', 'p', 'p'] },
			{ at: [191.4, 177.2], alone: 1, rows: ['....', 'rfrr', 'rfrr', 'rrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 2, 1, 2]] }],
		walls: [
			{ a: [246.4, 208.4], b: [190.1, 190.1], bays: [{ ...P, name: 'Nizami Center Hostel' }, { t: 'real', name: 'MINISO', look: 'mini' }, { t: 'real', name: 'MINISO', look: 'mini', door: 1 }, B, { ...shop('clothes', '', 0), rail: 1 }, shop('clothes', '', 1), P, shop('clothes', "Colin's", 1, 'grey'), shop('clothes', "Colin's", 0, 'grey'), shop('clothes', "Levi's", 1, 'grey'), shop('clothes', "Levi's", 0, 'grey'), shop('optician', 'Falez Optik'), B] },
			{ a: [190.1, 190.1], b: [187.1, 188.3], bays: [shop('optician', 'Falez Optik', 1)] },
			{ a: [187.1, 188.3], b: [187.1, 184.6], bays: [B] },
			{ a: [187.1, 184.6], b: [195.7, 169.8], bays: [B, P, { ...B }, B] }],
	},
	{ // north-east: two storeys over an arcade; its front and the next house's: arcadeHouses.mjs
		at: [186, 215], relief: 'arcade', h: 10.1, col: '#d9c7a0', win: [1.3, 2.3], arcade: true,
		faces: [
			{ at: [194, 203.6], alone: 1, rows: ['.......', 'rffrrfr'], hang: [['balcony', 1, 1, 3], ['balcony', 1, 5, 6]] },
			{ at: [177.8, 198.9], alone: 1, rows: ['.', 'f'], hang: [['balcony', 1, 0, 1]] },
			{ at: [167.7, 213.7], alone: 1, rows: ['........', 'rrfrrfrr'], hang: [['balcony', 1, 2, 3], ['balcony', 1, 5, 6]] }],
		walls: [
			{ a: [159.5, 228.1], b: [176, 199.3], bays: [shop('clothes', 'Park Istanbul', 1), shop('shoes', 'Alto Gradimento', 1), shop('shoes', 'Moro', 1), shop('clothes', 'Euphoria', 1, 'white'), P, shop('food', 'Üç ayı', 1, 'wood'), V, B] }],
	},
	{ // north-west
		at: [153, 197], col: '#d3c5a6', win: [1.3, 2.1],
		faces: [
			{ at: [155.2, 193.2], alone: 1, rows: ['......', 'rfrrfr', 'rrrrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 4, 5]] },
			{ at: [164.6, 204.8], alone: 1, rows: ['...', 'rfr', 'rrr'], hang: [['balcony', 1, 1, 2]] }],
		walls: [
			{ a: [143.1, 186.8], b: [167.4, 199.7], bays: [shop('pharmacy', 'Aptek', 0, 'green'), shop('pharmacy', 'Aptek', 1, 'green'), P, B, shop('food', 'Restoran', 1, 'wood'), shop('food', 'Restoran', 0, 'wood')] },
			{ a: [167.4, 199.7], b: [161.9, 210], bays: [B, P, B] }],
	},
	{ // Nizami west of the crossing: seven axes over the restaurant Abrau-Durso; in relief: sapphireHouses.mjs
		at: [153.5, 165], h: 17, col: '#d0bd96', win: [1.25, 2.1],
		faces: [{ at: [151.3, 172.6], alone: 1, front: 1, rows: ['....', 'rffr', 'rffr', 'rrrr'], hang: [['balcony', 1, 1, 3], ['balcony', 2, 1, 2], ['balcony', 2, 2, 3]] }],
		walls: [{ a: [159, 176.9], b: [143.6, 168.4], relief: 1, bays: [shop('food', 'Abrau-Durso', 0, 'wood'), P, shop('food', 'Abrau-Durso', 1, 'wood'), shop('food', 'Abrau-Durso', 0, 'wood')] }],
	},
	{ // the Sapphire City Hotel, a glass storey on its roof; in relief: sapphireHouses.mjs, like the narrow house beside it
		at: [137, 157], h: 17, col: '#cfc0a0', win: [1.2, 2.1], roof: 2.8,
		faces: [{ at: [136.3, 164.4], alone: 1, front: 1, rows: ['....', 'rffr', 'rffr', 'rffr'], hang: [['balcony', 1, 1, 3], ['balcony', 2, 1, 2], ['balcony', 2, 2, 3], ['balcony', 3, 1, 2]] }],
		walls: [{ a: [143.6, 168.4], b: [129.1, 160.4], relief: 1, bays: [shop('food', 'Sapphire City Hotel', 0), { ...P, name: 'Sapphire City Hotel' }, B, shop('food', '', 0)] }],
	},
	{ // the four-storey house on the lane with the café Mado; relief: madoHouse.mjs. One with the next on the plan (split)
		at: [146, 140], relief: 'mado', h: 17.6, col: '#d2c3a2', win: [1.3, 2.2],
		faces: [{ at: [148.8, 126.25], rows: ['....', 'rrfr', 'frfr', 'frrr'], hang: [['balcony', 1, 2, 2], ['balcony', 2, 0, 0], ['balcony', 2, 2, 2], ['balcony', 3, 0, 0]] }],
		walls: [{ a: [140.7, 123.5], b: [156.9, 129], bays: [shop('food', 'MADO', 0, 'blue'), shop('food', '', 1), shop('food', 'MADO', 0, 'blue'), shop('food')] }],
	},
	{ // the narrow house beside it
		at: [154, 142], relief: 'mado', h: 17.6, col: '#d2c3a2', win: [1.3, 2.2],
		faces: [{ at: [160.45, 130.3], rows: ['..', 'rr', 'rf', 'rr'], hang: [['balcony', 2, 1, 1]] }],
		walls: [{ a: [156.9, 129], b: [164, 131.6], bays: [shop('food', '', 1), shop('food')] }],
	},
	{ // a narrow front with glazed balconies one above the other
		at: [130, 152], h: 12, low: 11, col: '#d4c8ac', win: [1.1, 2.1],
		faces: [{ at: [125.7, 158.6], alone: 1, front: 1, rows: ['..', 'ff', 'ff'], hang: [['box', 1, 0, 1], ['box', 2, 0, 1]] }],
		walls: [{ a: [129.1, 160.4], b: [122.3, 156.8], relief: 1, bays: [shop('food', 'Özsüt', 1), shop('food', 'Özsüt', 0)] }],
	},
	{ // two storeys and a glass one: Popeyes below, the Khan restaurant above, an Irish pub on the roof (all seen in December 2026)
		at: [119, 141], h: 9.6, low: 9.3, relief: 'blunt', col: '#d9d2be', win: [1.3, 2.4], roof: 3.4, roofSign: 'Khan',
		faces: [
			{ at: [113.9, 152.2], alone: 1, front: 1, rows: ['....', 'rppr'] },
			{ at: [113, 133], alone: 1, front: 1, rows: ['.......', 'rprprpr'] }, { at: [130.05, 122], front: 1, rows: ['........', 'rrrrrrrr'], hang: [['balcony', 1, 2, 5]] }],
		walls: [
			{ a: [122.3, 156.8], b: [105.4, 147.5], relief: 1, bays: [0, 1, 2, 3].map(i => ({ t: 'arch', kind: 'food', name: i === 1 ? 'Popeyes' : '', look: 'dark', door: i === 1 })) },
			{ a: [105.4, 147.5], b: [120.5, 118.4], relief: 1, bays: [0, 1, 2, 3, 4].map(i => ({ t: 'arch', kind: 'food', name: '', look: 'dark', door: i === 2 })) }, // all three street fronts in relief: cornerCafe.mjs
			{ a: [120.5, 118.4], b: [139.6, 125.6], relief: 1, bays: [0, 1, 2, 3].map(i => ({ t: 'arch', kind: 'food', name: i === 2 ? 'Popeyes' : '', look: 'dark', door: i === 2 })) }],
	},
	// ---- the block east to Gogol Street (Mardanov Brothers' south of it), from public 360° photos of 2018, 2021 and 2026 ----
	{ // LC Waikiki: five tall arches between rusticated piers; relief: tallArches.mjs, on phones nizamiEast.mjs draws the upper part
		at: [263, 196], keep: 1, grand: 14.6, relief: 'tall', low: 13.2,
		walls: [{ a: [275.5, 217.5], b: [246.4, 208.4], bays: [0, 1, 2, 3, 4].map(i => ({ t: 'arch', kind: 'clothes', name: 'LC WAIKIKI', look: 'blue', door: i === 2 })) }],
	},
	{ // the corner house of 1890: three storeys, iron balconies; relief: cutCorner.mjs, which cuts its corner off
		at: [293, 207], relief: 'cut', low: 13.3, h: 14.5, col: '#d9cfb8', win: [1.25, 2.3],
		faces: [
			{ at: [291.1, 222.9], alone: 1, rows: ['.........', 'rfrrfrrfr', 'rfrrfrrfr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 4, 5], ['balcony', 1, 7, 8], ['balcony', 2, 1, 2], ['balcony', 2, 4, 5], ['balcony', 2, 7, 8]] },
			{ at: [310.7, 215.4], alone: 1, rows: ['.......', 'rfrfrfr', 'rfrrrfr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 3, 4], ['balcony', 1, 5, 6], ['balcony', 2, 1, 2], ['balcony', 2, 5, 6]] }],
		walls: [
			{ a: [306.7, 228.2], b: [275.5, 217.5], bays: [shop('shoes', 'DERIMOD', 0), shop('clothes', 'RR Butik', 1), P, shop('jewelry', 'Biju Mall', 1), B, shop('food', 'Central Bazaar', 0, 'wood'), shop('food', 'Central Bazaar', 1, 'wood')] },
			{ a: [314.7, 202.6], b: [306.7, 228.2], bays: [shop('food', 'Namlı Kebap', 0, 'red'), shop('food', 'Namlı Kebap', 1, 'red'), P, B, shop('shoes', 'DERIMOD', 1), shop('shoes', 'DERIMOD', 0)] }],
	},
	{ // the grey house across the open corner, four storeys
		at: [288, 252], h: 17, col: '#8f8d88', win: [1.25, 2.1],
		faces: [
			{ at: [285.2, 242.4], alone: 1, rows: ['........', 'rfrrrfrr', 'rfrrrfrr', 'rrrrrrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 5, 6], ['balcony', 2, 1, 2], ['balcony', 2, 5, 6]] },
			{ at: [295.6, 258.4], alone: 1, rows: ['......', 'rfrrfr', 'rfrrfr', 'rrrrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 4, 5], ['balcony', 2, 1, 2]] }],
		walls: [
			{ a: [271.1, 237.7], b: [299.3, 247.2], bays: [P, shop('food', 'Caravan Baku', 0, 'wood'), shop('food', 'Caravan Baku', 1, 'wood'), shop('food', 'Caravan Baku', 0, 'wood'), shop('clothes', '', 1), shop('clothes', '', 0)] },
			{ a: [299.3, 247.2], b: [291.9, 269.6], bays: [shop('clothes', '', 0), shop('clothes', '', 1), P, shop('food', 'Royal Love', 1, 'red'), shop('food', 'Royal Love', 0, 'red')] }],
	},
	{ // the long two-storey house over the arcade: nothing at the street's edge but its arches (nizamiEast.mjs)
		at: [240, 235], relief: 'arcade', h: 10.9, col: '#d9c7a0', win: [1.15, 2.2], long: 1,
		faces: [
			{ at: [240.8, 220.2], alone: 1, rows: ['.'.repeat(26), 'rrrffrrrrfffrrrrrffrrrrffr'], hang: [['balcony', 1, 3, 5], ['balcony', 1, 9, 12], ['balcony', 1, 17, 19], ['balcony', 1, 23, 25]] },
			{ at: [272.1, 234.7], alone: 1, rows: ['..', 'rr'] }],
		walls: [],
	},
	// ---- past Gogol Street, from public 360° photos of 2020, 2021 and January 2026 (nizamiGogol.mjs draws what is not a plain front) ----
	{ // no. 58, the corner with steps down to its cellar
		at: [340, 236], h: 15.5, col: '#cfc3aa', win: [1.25, 2.1],
		faces: [
			{ at: [338.9, 240], alone: 1, rows: ['..........', 'rfrrfrrfrr', 'rfrrfrrfrr', 'rrrrrrrrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 4, 5], ['balcony', 1, 7, 8], ['balcony', 2, 1, 2], ['balcony', 2, 7, 8]] },
			{ at: [320.8, 232.1], alone: 1, rows: ['.', 'f', 'f', 'r'], hang: [['balcony', 1, 0, 1], ['balcony', 2, 0, 1]] },
			{ at: [322, 223.3], alone: 1, rows: ['....', 'rfrr', 'rfrr', 'rrrr'], hang: [['balcony', 1, 1, 2]] }],
		walls: [
			{ a: [355.9, 246.2], b: [321.9, 233.8], bays: [shop('clothes', 'Unotendenza', 1), shop('pharmacy', 'Azari Parfum', 1), { ...P, name: 'Austin Hotel' }, shop('food', 'Əhli Keyf Baku', 0, 'wood'), shop('food', 'Əhli Keyf Baku', 1, 'wood'), B, shop('food', '', 0), shop('food', 'Pizza House', 0, 'red')] },
			{ a: [321.9, 233.8], b: [319.7, 230.4], bays: [shop('food', 'Pizza House', 1, 'red')] },
			{ a: [319.7, 230.4], b: [324.4, 216.2], bays: [shop('food', 'Pizza House', 0, 'red'), P, B] }],
	},
	{ // the long block with the archway into its yard: four storeys of flats over the shops
		at: [381, 249], h: 18, col: '#d8c69d', win: [1.2, 1.9],
		faces: [
			{ at: [395.3, 260], alone: 1, rows: ['.......', 'rrfrrff', 'rrfrrff', 'rrfrrrr', 'rrrrrrr'], hang: [['balcony', 1, 5, 7], ['balcony', 2, 2, 3], ['balcony', 2, 5, 7], ['balcony', 3, 2, 3]] },
			{ at: [370.3, 251.3], alone: 1, rows: ['.........', 'rrrrrrrfr', 'rrrfrrrfr', 'rrrfrrrfr', 'rrrrrrrrr'], hang: [['balcony', 1, 7, 8], ['balcony', 2, 3, 4], ['balcony', 2, 7, 8], ['balcony', 3, 3, 4]] }],
		walls: [ // the wall bends a little beyond the archway
			{ a: [405.8, 263.5], b: [384.8, 256.4], bays: [shop('clothes', '', 1), shop('shoes', '', 0), shop('houseware', '', 1), shop('clothes', '', 0), { t: 'gate' }] },
			{ a: [384.8, 256.4], b: [355.9, 246.2], bays: [shop('houseware', 'Ulduz Market', 1), { t: 'real', name: 'URFA', look: 'urfa', door: 1 }, { t: 'real', name: 'SOFRASI', look: 'urfa' }, shop('flowers', 'Bahçe Store', 1, 'red'), shop('jewelry', 'Matti Aksesuar', 1), P] }],
	},
	{ // the round-cornered house: carved balconies, a shop under each arch
		at: [340, 262], h: 17, col: '#d6c4a0', win: [1.2, 2.2], round: [[312.3, 251.1], [314.3, 248.6], [316.4, 247.8], [319.8, 247.2]],
		faces: [
			{ at: [346.5, 255.9], alone: 1, rows: ['................', 'rffrrffrrffrrffr', 'rffrrffrrffrrffr', 'rrrrrrrrrrrrrrrr'], hang: [['balcony', 1, 1, 3], ['balcony', 1, 5, 7], ['balcony', 1, 9, 11], ['balcony', 1, 13, 15], ['balcony', 2, 1, 3], ['balcony', 2, 5, 7], ['balcony', 2, 9, 11], ['balcony', 2, 13, 15]] },
			{ at: [308.7, 263], alone: 1, rows: ['.......', 'rfrrrfr', 'rfrrrfr', 'rrrrrrr'], hang: [['balcony', 1, 1, 2], ['balcony', 1, 5, 6], ['balcony', 2, 1, 2]] },
			...[[313.3, 249.85], [315.35, 248.2], [318.1, 247.5]].map(at => ({ at, alone: 1, rows: ['.', 'r', 'r', 'r'] })),
			{ at: [368.3, 279], alone: 1, rows: ['.......', 'r.r.r.r', 'r.r.r.r', 'r.r.r.r'] }],
		walls: [
			{ a: [319.8, 247.2], b: [373.2, 264.5], bays: [['flowers', '', 1], ['clothes', ''], ['clothes', '', 1], ['food', 'Love Lokum & Baklava', 1], ['clothes', ''], ['pharmacy', 'Bargello', 1], ['houseware', '', 1], ['pharmacy', '', 1], ['pharmacy', 'ROZEL', 0, 'rozel'], ['pharmacy', 'ROZEL', 1, 'rozel'], ['clothes', 'TENDENZA', 1], ['clothes', '']].map(([kind, name, door = 0, look = 'dark']) => ({ t: 'arch', kind, name, door, look })) },
			{ a: [305, 275], b: [312.3, 251.1], bays: [B, P, shop('clothes', '', 1), shop('food', 'Shaurma №1', 0, 'red'), shop('food', 'Shaurma №1', 1, 'red')] },
			{ a: [373.2, 264.5], b: [363.3, 293.6], bays: [B, B, B, P, B, B] }],
	},
	{ // across from them: a tall block, its own walls kept, a café with a blue awning below
		at: [124.5, 200], keep: 1,
		walls: [{ a: [119.7, 191.8], b: [133.4, 196.3], bays: [shop('food', 'Kafe', 0, 'green'), shop('food', 'Kafe', 1, 'green'), shop('food', '', 0, 'green')] }],
	},
]
// the ground floor of Nizami 50's whole wing down Rəsul Rza in relief, from the round corner (nizami50Core.mjs' WING)
export const WING_BAYS = (() => { const [romantic, kitab, libraff, flowers] = HOUSES.find(H => H.relief === 'wing').walls[0].bays; return [shop('clothes', '', 0), shop('shoes', '', 1), shop('clothes', '', 0), P, romantic, kitab, libraff, flowers] })()
// café terraces before a front: which wall (a, b as above), from and to along it, how deep, the awning's colour
export const TERRACES = [
	{ a: [122.3, 156.8], b: [105.4, 147.5], from: 0.4, to: 4.6, depth: 4.2, awning: 0x138f86, name: 'Popeyes', box: 0xe2561d, chair: 0x8a5a38 }, // on both sides of the door; how far they reach is a guess
	{ a: [122.3, 156.8], b: [105.4, 147.5], from: 10, to: 18.6, depth: 4.2, awning: 0x138f86, name: 'Popeyes', box: 0xe2561d, chair: 0x8a5a38 },
	{ a: [129.1, 160.4], b: [122.3, 156.8], from: 0.3, to: 3.2, depth: 4, awning: 0x4a443e, name: 'Özsüt', box: 0xcdbf9f, chair: 0xd9a21f, own: 1 }, // own: its roof is sapphireHouses.mjs', but on phones; on both sides of the way in
	{ a: [129.1, 160.4], b: [122.3, 156.8], from: 4.7, to: 7.2, depth: 4, awning: 0x4a443e, name: '', box: 0xcdbf9f, chair: 0xd9a21f, own: 1 },
	{ a: [159, 176.9], b: [143.6, 168.4], from: 7, to: 12.6, depth: 3.85, awning: 0x9d4f22, name: 'Abrau-Durso', box: 0x8d7f63, chair: 0x35403c, own: 1 },
	{ a: [271.1, 237.7], b: [299.3, 247.2], from: 8, to: 20, depth: 3.8, awning: 0x9c2b2e, name: 'Caravan Baku', box: 0x3c4a44, chair: 0x4a2d1a },
	{ a: [384.8, 256.4], b: [355.9, 246.2], from: 8.7, to: 19.4, depth: 4, awning: 0x1f6b52, name: 'Urfa Sofrası', box: 0x33413a, chair: 0x4a2d1a },
	{ a: [355.9, 246.2], b: [321.9, 233.8], from: 13, to: 23, depth: 3.6, awning: 0xe9e4d8, name: 'Əhli Keyf Baku', box: 0x2f5f86, chair: 0x2c4a78 },
	{ a: [377.1, 283], b: [412.7, 294.9], from: 2, to: 20, depth: 5, awning: 0xc9481f, name: '', box: 0xe4e0d6, chair: 0x8a5c36 },
	{ a: [119.7, 191.8], b: [133.4, 196.3], from: 0.6, to: 13.8, depth: 3.8, awning: 0x2589a8, name: '', box: 0x4fa8a0, chair: 0x2f6f8f },
]
// the tiered fountain at the head of the street: lion masks and garlands round its bowl, four dolphins under it
export const LIONS = { at: [120.2, 171.6], r: 4.6 }
// Nərgiz Mall: tall glass between stone piers, a pediment in the middle of many bays, a glazed storey over the cornice.
// top: metres to the cornice and to the roof, read from the photos; bays: w a doorway's width in bays
const glass = (kind, name = '', look = 'dark', more = {}) => ({ kind, name, look, ...more })
export const MALL = {
	at: [62, 117], h: 18.5, ground: 4.9, cornice: 13.2,
	walls: [
		{ a: [35.4, 88.9], b: [100.5, 108.8], bays: [glass('clothes', 'Bershka'), glass('clothes', 'Bershka', 'dark', { ped: 1, door: 1 }), glass('clothes', '', 'dark', { ped: 1 }), glass('clothes', 'ZARA', 'bare', { ped: 1, door: 1 }), glass('clothes', 'ZARA', 'bare', { ped: 1, door: 1 }), glass('clothes', '', 'dark', { ped: 1 }), glass('houseware', 'NARGIZ MALL', 'ink', { door: 1 }), glass('food', "McDonald's", 'bare', { awn: 1, up: "Happy Moon's" }), glass('food', "McDonald's", 'bare', { awn: 1, up: "Happy Moon's" }), glass('food', "McDonald's", 'bare', { awn: 1, up: "Happy Moon's", top: "Frankie's" })] },
		{ a: [100.5, 108.8], b: [89.4, 144.9], bays: [glass('food', "McDonald's", 'bare', { awn: 1 }), glass('food', "McDonald's", 'bare', { awn: 1 }), glass('clothes'), glass('clothes', '', 'dark', { ped: 1 }), glass('shoes'), glass('houseware', 'Nərgiz Mall', 'dark', { ped: 1, door: 1 })] },
		{ a: [89.4, 144.9], b: [24.3, 124.9], bays: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => i === 4 ? glass('houseware', 'Nərgiz Mall', 'dark', { ped: 1, door: 1 }) : glass(['clothes', 'shoes', 'houseware'][i % 3], '', 'dark', i % 2 ? {} : { ped: 1 })) }],
}
// the raised terrace before the mall, in metres along its south wall (u, from the left), out from it (d) and up from
// the wall's foot: the wide flight to the square faces east, a ramp beside it and a marble parapet along the south edge
// (photos of 2017 to 2026; both flights are mapped as steps in OpenStreetMap)
export const TERRACE = { top: 0.6, riser: 0.17, tread: 0.36, west: -1.5, east: 48, d: [5.5, 14.2], ramp: [14.2, 15.2], edge: 15.7,
	shop: { u: [13.6, 40.6], d: 2.6, top: 0.96, doors: [[21.6, 26], [28.4, 32.8]] }, // Zara stands three steps higher
	food: { u: [54.5, 68], d: 4, stairs: [[55.6, 57.9], [58.8, 61.1]], lawn: [61.6, 68] }, // McDonald's: two stairs side by side, a sloping lawn beside them
	hedge: [48.2, 54.4, 4.75, 5.5] } // the low wall before its service window
// the mall's own entrance, set back between two piers: u, how deep, its floor, steps up to it, columns [u, d]. Before it
// Costa Coffee's deck, two steps over the terrace: a steel gate, umbrellas, planters with a gap to walk in by, tables
// (a photo of November 2026)
export const ENTRY = { u: [41.34, 47.15], deep: 3.5, floor: 1.45, steps: [-0.1, -0.46, -0.82], columns: [[42.7, -1.3], [45.8, -1.3]], drum: [44.25, -3.1, 1.1] }
export const COSTA = { u: [40.6, 48], d: 4.3, top: 0.94, gate: 0.95, posts: [41.45, 42.45, 46.05, 47.05], planters: [[40.8, 42.9], [45, 47.9]], at: [3.55, 4.1], umbrellas: [[42, 2.4], [46.5, 2.4]], tables: [[41.75, 2.65], [41.75, 1.6], [46.5, 2.7], [46.5, 1.65]] }
const south = () => { const { a, b } = MALL.walls[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, r: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], L } }
export const onTerrace = (u, d) => { const { a, r } = south(); return [a[0] + r[0] * u + r[1] * d, a[1] + r[1] * u - r[0] * d] }
export const terraceUV = p => { const { a, r } = south(), x = p[0] - a[0], y = p[1] - a[1]; return [x * r[0] + y * r[1], x * r[1] - y * r[0]] }
// its parts as boxes: [u0, u1, d0, d1, top, what]; the ramp in ten slices for the walker (drawn whole)
export function terrace() {
	const T = TERRACE, t = T.top, k = T.riser, w = T.tread, out = [[T.west, T.east, 0, T.edge, t, 'floor'], [T.east, T.food.u[0], 0, T.d[0], t, 'floor'], [T.food.u[0], T.food.u[1], 0, T.food.d, t, 'floor']]
	for (let i = 1; i <= 4; i++) out.push([T.east + (i - 1) * w, T.east + i * w, ...T.d, t - i * k, 'step'], [T.west - i * w, T.west - (i - 1) * w, 0, T.edge, t - i * k, 'step'])
	for (let i = 0; i < 10; i++) out.push([T.east + i * 0.6, T.east + (i + 1) * 0.6, ...T.ramp, t - (i + 1) * 0.085, 'ramp'])
	out.push([T.west, T.east, T.edge - 0.5, T.edge, t + 0.75, 'parapet'])
	const S = T.shop; out.push([...S.u, 0, S.d, S.top, 'floor']); for (const [a, b] of S.doors) out.push([a, b, S.d, S.d + 0.35, t + 0.18, 'step'])
	out.push([...COSTA.u, 0, COSTA.d, COSTA.top, 'deck'], [...COSTA.u, COSTA.d, COSTA.d + w, COSTA.top - k, 'step'], [...T.hedge, t + 0.15, 'cheek'])
	for (const [a, b] of T.food.stairs) { for (let i = 1; i <= 4; i++) out.push([a, b, T.food.d + (i - 1) * w, T.food.d + i * w, t - i * k, 'step']); for (const x of [a - 0.45, b]) out.push([x, x + 0.45, T.food.d, T.food.d + 1.7, t + 0.15, 'cheek']) }
	for (let i = 0; i < 4; i++) out.push([...T.food.lawn, T.food.d + i, T.food.d + i + 1, 0.45 - 0.17 * i, 'lawn'])
	return out
}
// The three rooms to walk into, in the same axes (indoors d is negative). u, d: from wall to wall; top: the ceiling;
// rails [u0, u1, d], stacks, tables, kiosks and dummies [u, d], counters [u0, u1, d0, d1]
export const ROOMS = {
	h: 5.1, // where the floors above begin, from the lowest ground under the mall: that is up to 0.4 m below the rooms' zero
	food: { u: [54.9, 67.8], d: [-2.2, -12.2], floor: 0.6, top: 4.5, door: [56.6, 59], counter: [55.3, 63, -10, -9.4], cafe: [64.2, 67.4, -9.9, -9.3], kiosks: [[60.6, -4.4], [61.7, -4.4], [62.8, -4.4]],
		tables: [[56.2, -5], [56.2, -7.2], [59, -7.4], [61.6, -7], [64, -6.8], [66.6, -3.4], [66.6, -5.4], [66.6, -7.4]], porch: [[60.6, -1.1], [62.9, -1], [65, -1.2], [66.9, -1]] },
	young: { u: [0.6, 13.1], d: [-0.1, -13], floor: 0.6, top: 4.5, doors: [1], counter: [3.2, 7.4, -11.4, -10.7], // Bershka
		rails: [[5.6, 7.8, -3.4], [5.6, 7.8, -5.8], [5.6, 7.8, -8.2], [1.8, 4, -4.6], [1.8, 4, -7]], stacks: [[10.9, -4.8], [10.9, -7.6]], stages: [[1.1, 6.3, -1.6, -0.4]], dummies: [[1.8, -1], [3.1, -1], [4.4, -1], [5.6, -1]] },
	shop: { doors: [3, 4], u: [14.1, 40.3], d: [-0.1, -14], floor: 0.96, top: 4.5, counter: [24.4, 30, -12.4, -11.7],
		rails: [[16.4, 18.6, -4], [16.4, 18.6, -6.4], [16.4, 18.6, -8.8], [20.6, 22.4, -7.6], [32, 33.8, -7.6], [35.8, 38, -4], [35.8, 38, -6.4], [35.8, 38, -8.8]], stacks: [[27.2, -3.4], [25, -6.2], [29.4, -6.2], [27.2, -9]],
		stages: [[14.6, 20, -1.6, -0.4], [34.4, 39.8, -1.6, -0.4]], dummies: [[15.4, -1], [16.8, -1], [18.2, -1], [19.4, -1], [35, -1], [36.3, -1], [37.7, -1], [39.1, -1]] },
}
// what one cannot walk through in them: [u0, u1, d0, d1, top, bottom]; the building's own walls close the rest
export function roomSolids() {
	const { food: M, shop, young } = ROOMS, E = ENTRY, C = COSTA, h = ROOMS.h, out = [], L = south().L, near = (list, r, top) => { for (const [u, d] of list) out.push([u - r, u + r, d - r, d + r, top, -1]) }
	out.push([M.u[0] - 0.4, L, M.d[1], 0, M.floor, -1.5]) // the floor
	out.push([M.u[0] - 0.4, M.door[0], M.d[0] - 0.05, M.d[0] + 0.05, h, 0], [M.door[1], L, M.d[0] - 0.05, M.d[0] + 0.05, h, 0], [L - 0.2, L, M.d[1], M.d[0], h, 0], [L - 0.15, L, M.d[0], 0, M.floor + 0.92, 0])
	out.push([...M.counter, M.floor + 1.06, 0], [...M.cafe, M.floor + 1.4, 0]); near(M.kiosks, 0.3, M.floor + 1.95); near([...M.tables, ...M.porch], 0.38, M.floor + 0.76)
	for (const Z of [shop, young]) {
	out.push([Z.u[0], Z.u[1], Z.d[1], 0, Z.floor, -1.5]); let u = Z.u[0] - 0.5; for (const e of [...shopDoors(Z), [Z.u[1] + 0.5]]) { out.push([u, e[0], -0.2, 0, h, 0]); u = e[1] }
	out.push([...Z.counter, Z.floor + 1.04, 0]); for (const [a, b, d] of Z.rails) out.push([a, b, d - 0.22, d + 0.22, Z.floor + 1.48, 0]); for (const [a, b, c, d] of Z.stages) out.push([a, b, c, d, Z.floor + 1.8, 0]); for (const [a, d] of Z.stacks) out.push([a - 0.8, a + 0.8, d - 0.45, d + 0.45, Z.floor + 0.9, 0])
	}
	E.steps.forEach((d, i) => out.push([...E.u, i < 2 ? E.steps[i + 1] : -E.deep, d, C.top + 0.17 * (i + 1), -1.5])); out.push([...E.u, E.steps[0], 0, C.top, -1.5]); near(E.columns, 0.42, 7); near([[E.drum[0], E.drum[1] + 0.2]], E.drum[2], 4)
	near(C.tables, 0.38, C.top + 0.76); for (const u of C.posts) near([[u, C.gate]], 0.06, 4.68); for (const [a, b] of [C.posts.slice(0, 2), C.posts.slice(2)]) out.push([a, b, C.gate - 0.04, C.gate + 0.04, 4.68, 0]); near(C.umbrellas, 0.05, 3); for (const [a, b] of C.planters) out.push([a, b, ...C.at, C.top + 0.95, 0])
	return out
}
// a shop's doorways: the middle third of a bay
export function shopDoors(Z = ROOMS.shop) { const D = south().L / MALL.walls[0].bays.length; return Z.doors.map(i => { const a = i * D + 0.5, w = (D - 1) / 3; return [a + w, a + 2 * w] }) }
// how high one stands there above the wall's foot, or null off the terrace
export function terraceTop(p) {
	const [u, d] = terraceUV(p); if (u < -4 || u > 69 || d < 0 || d > 16) return null
	let h = null; for (const [a, b, c, e, t, k] of terrace()) if (k !== 'parapet' && k !== 'cheek' && u >= a && u <= b && d >= c && d <= e) h = Math.max(h ?? -9, t)
	return h
}
// a tree of the register that would stand in the wall or on the steps, moved out into the open
export function offSteps(p) {
	const [u, d] = terraceUV(p), T = TERRACE; if (u < -3 || u > 70 || d < -4 || d > 16.5) return p
	if (u > T.food.u[0] - 1) return d < 9 ? onTerrace(u, 9) : p
	if (u > T.east - 1) return d < 16 ? onTerrace(Math.max(u, T.east + 7.5), Math.max(d, 8)) : p
	return onTerrace(Math.max(0, u), Math.min(13.5, Math.max(u > COSTA.u[0] - 1 ? COSTA.d + 1.3 : 4.6, d)))
}
// names read off public street photos and maps of 2018 to 2026, not in OpenStreetMap at the time
export const SEEN = ['Sapphire City Hotel', 'Özsüt', 'Abrau-Durso', 'Entrée', 'Popeyes', 'MARKET', 'ERNO', 'Damat Tween', 'Xaqani Ticarət Mərkəzi', 'Kafeden', 'Çinici', 'Salam Baku', 'Brands', 'Podium', 'Baku Center Inn', 'Unotendenza', 'Azari Parfum', 'Austin Hotel', 'Əhli Keyf Baku', 'Pizza House', 'Ulduz Market', 'URFA', 'SOFRASI', 'Bahçe Store', 'Matti Aksesuar', 'Love Lokum & Baklava', 'Bargello', 'ROZEL', 'TENDENZA', 'Shaurma №1', 'Urfa Sofrası', 'LC WAIKIKI', 'MINISO', 'DERIMOD', 'RR Butik', 'Biju Mall', 'Central Bazaar', 'Namlı Kebap', 'Caravan Baku', 'Royal Love', 'Nizami Center Hostel', 'Chinar Sweet', 'By Hollywood', 'Bambi', 'Tokyo Plaza', 'NARGIZ MALL', 'COSTA COFFEE', 'Khan', "Happy Moon's", "Frankie's"]
// the arcade house's own frame: u along its Nizami front from the west corner, v into the house
export const ARC = { o: [179.5, 198.5], to: [208.4, 208.7], len: 30.65, end: 30.65, depth: 4, arches: 7, wall: 0.5, room: [7.7, 11.4], door: [1.4, 2.7], window: [3.5, 7] }
const R = [(208.4 - 179.5) / 30.65, (208.7 - 198.5) / 30.65]
export const uv = (u, v) => [ARC.o[0] + R[0] * u - R[1] * v, ARC.o[1] + R[1] * u + R[0] * v]
export const west = v => -3.03 - 0.1828 * (v - 1.92) // u of the wall on Rəsul Rza street
// the arcade goes on under the next house, to an arch on the open corner: sixteen bays, a cross-arch at every pier, shops at
// the back, each under an arch of its own (photo: "Gallery on Nizami Küçəsi")
export const LONG = { o: [208.4, 208.7], to: [273.2, 231.8], end: [271.1, 237.7], len: 68.79, arches: 16, depth: 4,
	shops: [['food', ''], ['clothes', '', 1], ['clothes', ''], ['jewelry', '', 1], ['shoes', '', 1], ['clothes', ''], ['optician', '', 1], ['clothes', '', 1], ['food', 'Chinar Sweet', 0], ['food', 'Chinar Sweet', 1], ['clothes', '', 1], ['food', 'By Hollywood', 0], ['food', 'By Hollywood', 1], ['shoes', 'Bambi', 1], ['houseware', 'Tokyo Plaza', 0], ['houseware', 'Tokyo Plaza', 1]] }
const LR = [(LONG.to[0] - LONG.o[0]) / LONG.len, (LONG.to[1] - LONG.o[1]) / LONG.len]
export const longUV = (u, v) => [LONG.o[0] + LR[0] * u - LR[1] * v, LONG.o[1] + LR[1] * u + LR[0] * v]
// Miniso, to walk into: x along the front from its east end (the left as one faces it), z out from it, so indoors z is negative.
// White vaulted rooms with red and blue arches between them, toys on every wall (360° photo inside, January 2026)
export const MINI = { a: [246.4, 208.4], b: [190.1, 190.1], bay: 59.2 / 13, x: [4.75, 13.4], z: [-0.3, -9.4], floor: 0.06, top: 3.9, bays: [1, 2], counter: [5.6, 8.1, -8.5, -7.9],
	bins: [[7.2, -2.9], [7.2, -4.8], [10.3, -4.8]], shelf: 0.5, wall: [-6.7, -6.5], arches: [[5.9, 8.5], [9.6, 12.2]] } // wall: the one across, with its two arches
// Urfa Sofrası, likewise: a grill under a copper hood at the back, tables for two along the walls. Its front is from a photo of
// January 2026; no photo of the inside was found, so the room is a guess
export const URFA = { a: [384.8, 256.4], b: [355.9, 246.2], bay: 30.65 / 6, x: [5.3, 14.9], z: [-0.3, -9.5], floor: 0.06, top: 3.55, bays: [1, 2], door: [6.5, 8.1], counter: [8.9, 14.9, -8.3, -7.6],
	tables: [[10.3, -1.8], [10.3, -3.7], [10.3, -5.6], [13.4, -1.8], [13.4, -3.7], [13.4, -5.6], [6.05, -3.6], [6.05, -6]], turn: i => i < 6 ? Math.PI / 2 : 0 }
// the point x along a room's front and z out from it
export const roomAt = ({ a, b }, x, z) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return [a[0] + r[0] * x + r[1] * z, a[1] + r[1] * x - r[0] * z] }
export const inMini = (x, z) => roomAt(MINI, x, z)
export function urfaSolids() { // as miniSolids
	const M = URFA, [x0, x1] = M.x, [z1, z0] = M.z, [d0, d1] = M.door, out = [[x0, x1, z0, 0, M.floor, -0.6]], add = (...q) => out.push(q)
	add(M.bays[0] * M.bay, d0, z1, 0, GH, -0.6); add(d1, (M.bays[1] + 1) * M.bay, z1, 0, GH, -0.6); add(x0 - 0.2, x0 + 0.05, z0, z1, GH, 0); add(x1 - 0.05, x1 + 0.2, z0, z1, GH, 0); add(x0, x1, z0 - 0.2, z0 + 0.1, GH, 0)
	add(...M.counter, 1.05, 0); add(M.counter[0], M.counter[0] + 0.3, z0, M.counter[2], 1.05, 0); for (const [x, z] of M.tables) add(x - 0.38, x + 0.38, z - 0.38, z + 0.38, 0.76, 0)
	return out
}
export const miniDoor = () => { const x0 = MINI.bays[1] * MINI.bay, c = x0 + MINI.bay / 2; return [c - 0.8, c + 0.8] }
// what one cannot walk through there: [x0, x1, z0, z1, top, bottom]
export function miniSolids() {
	const M = MINI, [x0, x1] = M.x, [z1, z0] = M.z, [d0, d1] = miniDoor(), out = [[x0, x1, z0, 0, M.floor, -0.6]], add = (...q) => out.push(q)
	add(M.bay, d0, z1, 0, GH, -0.6); add(d1, 3 * M.bay, z1, 0, GH, -0.6); add(x0 - 0.2, x0 + M.shelf, z0, z1 - 1.2, 2.4, 0); add(x1 - M.shelf, x1 + 0.2, z0, z1 - 1.2, 2.4, 0); add(x0, x1, z0 - 0.2, z0 + 0.12, GH, 0)
	const [[a0, a1], [b0, b1]] = M.arches; for (const [a, b] of [[x0, a0], [a1, b0], [b1, x1]]) add(a, b, ...M.wall, M.top, 0)
	add(M.counter[1] + 0.45, x1, z0, z0 + M.shelf, 2.4, 0); add(...M.counter, 1.05, 0); for (const [x, z] of M.bins) add(x - 0.55, x + 0.55, z - 0.75, z + 0.75, 0.9, 0)
	return out
}
// the bakery's furniture, [u0, v0, u1, v1, height]
export const COUNTER = [3.6, 9.3, 7.2, 10], TABLES = [[-1.6, 5.7], [-1.9, 8], [0.7, 9.6], [5.2, 6.1], [2.2, 7.4]]
const quad = (u0, v0, u1, v1) => [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)]
// everything solid in the arcade and the bakery: { P (local), bottom, top } from the ground
export function solids() {
	const out = [], W = ARC.end / ARC.arches, add = (q, top, bottom = -0.5) => out.push({ P: q, bottom, top }), d = ARC.wall
	for (let i = 0; i <= ARC.arches; i++) add(quad(Math.max(0, i * W - 0.78), 0, Math.min(ARC.end, i * W + 0.78), d), GH)
	for (let i = 2; i <= ARC.arches; i++) add(quad(i * W - 0.3, 3.5, i * W + 0.3, ARC.depth), GH) // the feet of the cross-arches
	add([[176, 199.3], uv(west(ARC.room[1]), ARC.room[1]), uv(west(ARC.room[1]) + 0.4, ARC.room[1]), uv(west(2) + 0.4, 2.2)], GH) // the wall on Rəsul Rza
	for (const [M, list] of [[MINI, miniSolids()], [URFA, urfaSolids()]]) for (const [a, b, c, d, top, bottom] of list) out.push({ P: [[a, c], [b, c], [b, d], [a, d]].map(p => roomAt(M, ...p)), bottom, top, on: M.a.map((v, i) => (v + M.b[i]) / 2) }) // the height is that of the wall's middle, as it is drawn
	{ // the long arcade: its piers, and the feet of the cross-arches at the back
		const w = LONG.len / LONG.arches, q = (u0, u1, v0, v1) => [longUV(u0, v0), longUV(u1, v0), longUV(u1, v1), longUV(u0, v1)]
		for (let i = 0; i <= LONG.arches; i++) { const u0 = Math.max(0, i * w - 0.78), u1 = Math.min(LONG.len, i * w + 0.78); add(q(u0, u1, 0, d), GH); if (i) add(q(Math.max(0, i * w - 0.3), Math.min(LONG.len, i * w + 0.3), 3.5, LONG.depth), GH) }
	}
	for (const [P, top] of [...laneSolids(), ...wingedSolids(), ...scrollSolids(), ...passageSolids(), ...madoSolids(), ...cafeSolids(), ...ozsutSolids()]) add(P, top)
	const p = ARC.depth
	add([uv(west(p), p), uv(ARC.door[0], p), uv(ARC.door[0], p + 0.2), uv(west(p), p + 0.2)], GH); add(quad(ARC.door[1], p, ARC.room[0], p + 0.2), GH)
	add(quad(...COUNTER), 1.1)
	for (const [u, v] of TABLES) add(quad(u - 0.35, v - 0.35, u + 0.35, v + 0.35), 0.75)
	add(Array.from({ length: 16 }, (_, i) => [LIONS.at[0] + Math.cos(i * Math.PI / 8) * LIONS.r, LIONS.at[1] + Math.sin(i * Math.PI / 8) * LIONS.r]), 0.95)
	for (const t of TERRACES) add(planters(t), 0.95)
	for (const [a, b, c, d, t] of terrace()) out.push({ P: [onTerrace(a, c), onTerrace(b, c), onTerrace(b, d), onTerrace(a, d)], bottom: -1.5, top: t, on: onTerrace(south().L / 2, 0) })
	for (const [a, b, c, d, top, bottom] of roomSolids()) out.push({ P: [onTerrace(a, c), onTerrace(b, c), onTerrace(b, d), onTerrace(a, d)], bottom, top, on: onTerrace(south().L / 2, 0) })
	{ const [x, z] = [KIOSK.w / 2, KIOSK.d / 2]; add([[-x, -z], [x + 0.5, -z], [x + 0.5, z], [-x, z]].map(p => kioskAt(...p)), KIOSK.top) }
	for (const s of street()) add([[-s.r, -s.r], [s.r, -s.r], [s.r, s.r], [-s.r, s.r]].map(([x, y]) => [s.p[0] + x, s.p[1] + y]), s.h)
	return out
}
// the row of planters along a terrace's front, as one outline
export function planters({ a, b, from, to, depth }) {
	const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [r[1], -r[0]], at = (u, d) => [a[0] + r[0] * u + n[0] * d, a[1] + r[1] * u + n[1] * d]
	return [at(from, depth), at(to, depth), at(to, depth + 0.6), at(from, depth + 0.6)]
}
// what stands in the street: lamps in planter boxes, back-to-back benches, the poster column, the fingerpost
// The row along the arcade stands a third of the way over from it (photo of 2017)
export function street() {
	const on = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], out = [], E = [[185.5, 196.6], [239.7, 215.8]], E2 = [[244.4, 217.5], [296.2, 235.9]], E3 = [[328, 247], [400, 270.3]], S = [[180.1, 179.9], [197.6, 152.3]], W = [[164, 190.5], [146, 181.6]], N = [[166.5, 206.5], [156.5, 223]]
	for (const [[a, b], n] of [[E, 4], [E2, 4], [E3, 5], [S, 2], [W, 2], [N, 1]]) for (let i = 0; i < n; i++) {
		const yaw = Math.atan2(b[1] - a[1], b[0] - a[0])
		out.push({ k: 'lamp', p: on(a, b, (i + 0.25) / n), yaw, r: 0.32, h: 4.4 }); if (n > 1) out.push({ k: 'bench', p: on(a, b, (i + 0.7) / n), yaw, r: 0.7, h: 0.8 })
	}
	return [...out, { k: 'column', p: [170, 194.5], yaw: 0, r: 0.75, h: 3.4 }, { k: 'column', p: [308.5, 232.6], yaw: 0, r: 0.75, h: 3.4 }, { k: 'post', p: [303, 241.5], yaw: 0, r: 0.12, h: 3.6 }, ...[[389, 260.9], [395, 263], [401, 265.1], [382, 275], [390, 277.6]].map(p => ({ k: 'trough', p, yaw: 0.33, r: 0.55, h: 0.75 })), ...[[331.4, 249.6], [340.3, 252.5], [353.7, 256.8], [362.6, 259.7]].map(p => ({ k: 'urn', p, yaw: 0, r: 0.35, h: 1.3 })), { k: 'post', p: [181.2, 187.2], yaw: 0, r: 0.12, h: 3.6 },
		...[[108, 163.5], [107.5, 180], [131, 184.5], [108, 138], [101, 125]].map(p => ({ k: 'lamp', p, yaw: 0.33, r: 0.32, h: 4.4 }))]
}
// the street's own paving, wall to wall round the crossing: scales like the square's
export const PAVED = [[97.4, 178], [98.6, 188.6], [115.1, 194.1], [119.7, 191.8], [133.4, 196.3], [138.7, 195.1], [143.1, 186.8], [167.4, 199.7], [161.9, 210], [158.8, 208.4], [150.2, 224.4], [161.6, 224.4], [176, 199.3], [179.5, 198.5], [208.4, 208.7], [273.2, 231.8], [271.1, 237.7], [299.3, 247.2], [312.3, 251.1], [314.3, 248.6], [316.4, 247.8], [319.8, 247.2], [373.2, 264.5], [368.5, 278.3], [377.1, 283], [409.5, 293.8], [415, 278], [405.8, 263.5], [355.9, 246.2], [321.9, 233.8], [319.7, 230.4], CORNER, CUT0, CUT1, [275.5, 217.5], [246.4, 208.4], [190.1, 190.1], [187.1, 188.3], [187.1, 184.6], [195.7, 169.8], [204.6, 153.8], [224.1, 125.2], [214.7, 120.2], ...PASSAGE, ...ONWARD, [148.3, 113.2], [146.3, 108.6], [142.5, 109.5], [136.2, 103.8], [131.3, 103], [119, 97.3], [114.4, 107.9], [113.8, 107.8], [118, 111], [120.5, 118.4], [139.6, 125.6], [140.7, 123.5], ...MADO, ...THROUGH.slice(1), [175.2, 181.7], [169.7, 182.8], [159, 176.9], [143.6, 168.4], [129.1, 160.4], [122.3, 156.8], [105.4, 147.5], [120.5, 118.4], [118, 111], [113.8, 107.8], [101.3, 109.1], [90.2, 145.2], [93.5, 156], [97, 160]]

// Changes the city's documents before anything is built from them: the five houses' upper storeys are laid out like the
// other houses copied from photos (b.ph, fronts), and the arcade house is cut in two, its ground floor without the
// arcade and the bakery. -> how many of the five were found
export function prepare(buildings, fronts, { relief = false } = {}) { // relief: the fronts nizami50.mjs and arcadeHouses.mjs stand before are left blank
	let n = 0; const cut = []
	{ const b = buildings.find(b => !b.mh && b.r.length === 8 && Math.hypot(...toLocal(b.r[0]).map((v, i) => v - [156.9, 129][i])) < 1), two = b && split(b.r.map(toLocal)); if (two) { b.r = [...two[0], two[0][0]].map(toLonLat); buildings.push({ ...b, r: [...two[1], two[1][0]].map(toLonLat) }) } } // the wing on Nizami and the taller part on the lane
	for (const H of HOUSES) {
		const b = buildings.find(b => !b.mh && Math.abs(b.r[0][0] - 49.8395) < 0.003 && Math.abs(b.r[0][1] - 40.3726) < 0.002 && inside(H.at, b.r.slice(0, -1).map(toLocal)))
		if (!b) continue
		n++
		if (H.h) b.h = H.h
		if (H.low && relief) b.h = H.low
		if (H.relief === 'blunt' && relief) { const R = blunted(b.r.slice(0, -1).map(toLocal)).map(toLonLat); b.r = [...R, R[0]] }
		if (H.relief === 'xaqani' && relief) { const R = hollowed(b.r.slice(0, -1).map(toLocal)).map(toLonLat); b.r = [...R, R[0]] }
		if (H.relief === 'winged' && relief) { const low = opened(b.r.slice(0, -1).map(toLocal)); if (low) { for (const R of low) buildings.push({ h: GH, k: 8, r: [...R, R[0]].map(toLonLat) }); b.mh = GH } } // its ground floor on its own, open where the passage and the archway run; the storeys over it
		if (H.relief === 'lane' && relief) { const R = openedLane(b.r.slice(0, -1).map(toLocal)); if (R) { buildings.push({ h: GH, k: 8, r: [...R, R[0]].map(toLonLat) }); b.mh = GH } }
		if (H.relief === 'scroll' && relief) { const R = openedScroll(b.r.slice(0, -1).map(toLocal)); if (R) { buildings.push({ h: GH, k: 8, r: [...R, R[0]].map(toLonLat) }); b.mh = GH } }
		if (H.relief === 'passage' && relief) { const R = openedPassage(b.r.slice(0, -1).map(toLocal)); if (R) { buildings.push({ h: GH, k: 8, r: [...R, R[0]].map(toLonLat) }); b.mh = GH } }
		if (H.relief === 'mado' && relief) { const R = openedMado(b.r.slice(0, -1).map(toLocal)); if (R) { buildings.push({ h: GH, k: 8, r: [...R, R[0]].map(toLonLat) }); b.mh = GH } }
		if (H.relief === 'cut' && relief) { const R = b.r.slice(0, -1), i = R.findIndex(p => Math.hypot(...toLocal(p).map((v, k) => v - CORNER[k])) < 0.6), back = Math.hypot(...toLocal(R.at(i - 1)).map((v, k) => v - CUT0[k])) < Math.hypot(...toLocal(R.at(i - 1)).map((v, k) => v - CUT1[k])); R.splice(i, 1, ...(back ? [CUT0, CUT1] : [CUT1, CUT0]).map(toLonLat)); b.r = [...R, R[0]] }
		if (H.keep) continue
		b.ph = 1
		fronts.push({ name: 'Nizami', at: toLonLat(H.at), kind: 'ashlar', col: H.col, frame: 'white', even: 1, bay: 4, win: H.win, arched: false, faces: H.faces.map(f => ({ ...f, ...(relief && (H.relief || f.front) && !f.yard && { rows: f.rows.map(r => r.replace(/./g, '.')), hang: [] }), at: toLonLat(f.at) })) })
		if (H.long || H.walls.some(w => w.bays.some(b => b.t === 'real'))) cut.push([b, H])
		if (!H.arcade) continue
		const ring = b.r.slice(0, -1).map(toLocal), near = q => ring.findIndex(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6)
		const i = near(ARC.to), j = near([159.5, 228.1]), rest = []
		for (let k = j; ; k = (k + (j === (i + 3) % ring.length ? 1 : -1) + ring.length) % ring.length) { rest.push(ring[k]); if (k === i) break }
		rest.pop() // the arcade is open to the next house's
		const low = [...rest, uv(ARC.end, ARC.depth), uv(ARC.room[0], ARC.depth), uv(ARC.room[0], ARC.room[1]), uv(west(ARC.room[1]), ARC.room[1])]
		buildings.push({ h: GH, k: 8, r: [...low, low[0]].map(toLonLat) })
		b.mh = GH
	}
	const mall = buildings.find(b => !b.mh && Math.hypot(...toLocal(b.r[0]).map((v, i) => v - [35.4, 88.9][i])) < 1)
	if (mall) { // its ground floor on its own, the three rooms and the entrance cut out of it; the floors above over them
		const [a, b, c, d] = mall.r.slice(0, 4).map(toLocal), L = south().L, { food: M, shop: Z, young: Y } = ROOMS, E = ENTRY
		const notch = R => [onTerrace(R.u[0], 0), onTerrace(R.u[0], R.d[1]), onTerrace(R.u[1], R.d[1]), onTerrace(R.u[1], 0)], entry = notch({ u: E.u, d: [0, -E.deep] })
		const low = [a, ...notch(Y), ...notch(Z), ...entry, onTerrace(M.u[0] - 0.4, 0), onTerrace(M.u[0] - 0.4, M.d[1]), onTerrace(L, M.d[1]), c, d]
		const up = [a, ...entry, b, c, d]; mall.r = [...up, a].map(toLonLat)
		mall.h = MALL.h; mall.mh = ROOMS.h; buildings.push({ h: ROOMS.h, k: 8, r: [...low, low[0]].map(toLonLat) }); n++
	}
	for (const [b, H] of cut) { // ground floors of their own: the long arcade left open, the rooms of Miniso and Urfa Sofrası cut out
		const ring = b.r.slice(0, -1).map(toLocal), near = q => ring.findIndex(p => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6), low = []
		if (H.long) { const o = near(LONG.o), to = near(LONG.to); ring.forEach((p, i) => { if (i === o) low.push(longUV(0, LONG.depth)); else if (i === to) low.push(longUV(LONG.len, LONG.depth)); else low.push(p) }) }
		else {
			const M = [MINI, URFA].find(M => near(M.a) >= 0 && near(M.b) >= 0), s0 = M.bays[0] * M.bay, s1 = (M.bays[1] + 1) * M.bay, [f0, f1] = [Math.min(s0, M.x[0]), Math.max(s1, M.x[1])], notch = [[f0, 0], [f0, M.z[0]], [M.x[0], M.z[0]], [M.x[0], M.z[1]], [M.x[1], M.z[1]], [M.x[1], M.z[0]], [f1, M.z[0]], [f1, 0]].map(p => roomAt(M, ...p))
			const mid = ring.findIndex((p, k) => { const q = ring[(k + 1) % ring.length]; return edgeDist(notch[0], [p, q]) < 0.4 }), on = Math.hypot(ring[mid][0] - M.a[0], ring[mid][1] - M.a[1]) < Math.hypot(ring[(mid + 1) % ring.length][0] - M.a[0], ring[(mid + 1) % ring.length][1] - M.a[1])
			ring.forEach((p, k) => { low.push(p); if (k === mid) low.push(...(on ? notch : [...notch].reverse())) })
		}
		buildings.push({ h: GH, k: 8, r: [...low, low[0]].map(toLonLat) }); b.mh = GH
	}
	return n
}
// side streets end where the paving begins: their asphalt would lie over it. -> how many were cut short
export function clearPaving(roads) {
	let n = 0
	for (const w of roads.paths || []) { // the footpath down Rəsul Rza is mapped through the press kiosk: it goes round it, on the mall's side
		const L = w.p.map(toLocal), k = L.findIndex((b, i) => { if (!i) return false; const a = L[i - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.max(0, Math.min(1, ((KIOSK.at[0] - a[0]) * (b[0] - a[0]) + (KIOSK.at[1] - a[1]) * (b[1] - a[1])) / (l * l || 1))); return l < 60 && Math.hypot(a[0] + (b[0] - a[0]) * t - KIOSK.at[0], a[1] + (b[1] - a[1]) * t - KIOSK.at[1]) < 2.5 })
		if (k < 1) continue
		const by = [-2.2, 2.2].map(z => kioskAt(-KIOSK.w / 2 - 1.1, z)); if (Math.hypot(L[k - 1][0] - by[0][0], L[k - 1][1] - by[0][1]) > Math.hypot(L[k - 1][0] - by[1][0], L[k - 1][1] - by[1][1])) by.reverse(); w.p.splice(k, 0, ...by.map(toLonLat))
	}
	for (const w of roads.paths || []) { // and the one down the lane hugs the cafés' wall: it keeps to the middle
		const L = w.p.map(toLocal), k = L.findIndex((b, i) => { if (!i) return false; const a = L[i - 1], [p, q] = [a, b].map(v => Math.abs(v[0] - 139) < 3 && Math.abs(v[1] - 115) < 3 ? 1 : Math.abs(v[0] - 198) < 3 && Math.abs(v[1] - 135) < 3 ? 2 : 0); return p && q && p !== q })
		if (k > 0) w.p.splice(k, 0, ...(L[k][0] > L[k - 1][0] ? [...MIDDLE].reverse() : MIDDLE).map(toLonLat))
	}
	for (const w of roads.minor || []) for (const end of [0, 1]) {
		const P = end ? [...w.p].reverse() : w.p, L = P.map(toLocal); if (Math.abs(L[0][0] - 250) > 250 || !inside(L[0], PAVED)) continue
		const k = L.findIndex(p => !inside(p, PAVED)); if (k < 1) continue
		let a = L[k - 1], b = L[k]; for (let i = 0; i < 20; i++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (inside(m, PAVED)) a = m; else b = m }
		const cut = [toLonLat(b), ...P.slice(k)]; w.p = end ? cut.reverse() : cut; n++
	}
	return n
}
export { toLonLat, toLocal, inside, edgeDist }

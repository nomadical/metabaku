// drop_temporary.mjs — remove buildings that are not really there from data/buildings.json and
// data/buildings_gba.json: anything whose centroid lies inside one of the CLEAR areas; and correct a few
// heights that came out wrong, or mark glass buildings (HEIGHT), or an
// outline that still takes in a part since mapped as a building of its own (OUTLINE).
//
//   node scripts/drop_temporary.mjs data/buildings.json data/buildings_gba.json
//
// It also drops satellite (GBA) footprints that are vehicles, not houses (checked against Esri imagery):
// any lying wholly on the carriageway of a mapped road (data/roads.json, bridges aside), and car-sized
// ones (<= 4.5 m tall, <= 120 m2) in surface car parks. The car parks are OSM's amenity=parking areas:
//   osmium tags-filter raw/city.osm.pbf a/amenity=parking -o raw/parking.osm.pbf --overwrite
//   osmium export raw/parking.osm.pbf -f geojsonseq -o raw/parking.geojsonseq --overwrite
//
// Freedom Square and Neftchilar Avenue in front of the House of Government: OSM (and the satellite
// footprints) carry the Baku City Circuit's temporary F1 pit garages and stands, traced from imagery
// taken during a race. The square is open the rest of the year.
import fs from 'node:fs'
import { orientedBox } from '../src/footprint.mjs'

const CLEAR = [
	{ name: 'Freedom Square (F1 pit lane)', ring: [[49.8511, 40.372949], [49.854549, 40.374121], [49.855554, 40.37238], [49.852106, 40.371208]] },
	// satellite footprints that cut the House of Government and its podium into separate houses
	// (GBA only: the OSM outline there is the building itself)
	// a satellite footprint under the Jafar Jabbarly monument on Station Square (the statue's plinth and
	// flower beds read as a house); GBA only
	// Botanical Garden: a bare earth plot crossed by paths, not a building (Esri imagery)
	{ name: 'Botanical Garden plot', ring: [[49.81595, 40.35650], [49.81633, 40.35650], [49.81633, 40.35690], [49.81595, 40.35690]] },
	// the car park of Pishavari park: the satellite footprints carry a 23 m block there (Esri and Google imagery)
	{ name: 'Pishavari park car park', gbaOnly: true, ring: [[49.8444, 40.3946], [49.8448, 40.3941], [49.8455, 40.3944], [49.8452, 40.3952], [49.8444, 40.3951]] },
	// round the State Property Committee: the block north of it is gone, its plot bare (Google imagery, 2026), and a satellite house cuts
	// the corner of its podium
	{ name: 'plot north of the State Property Committee', gbaOnly: true, ring: [[49.864249, 40.383916], [49.864218, 40.384041], [49.86438, 40.384064], [49.864411, 40.38394]] },
	{ name: 'corner of the State Property Committee', gbaOnly: true, ring: [[49.864622, 40.383529], [49.864604, 40.3836], [49.864673, 40.38361], [49.864691, 40.383539]] },
	// a lawn and a car park by the Port Baku towers: the satellite footprints carry five houses of 7 to 41 m there (Esri
	// and Google imagery)
	{ name: 'lawn by Port Baku', gbaOnly: true, ring: [[49.86488, 40.37674], [49.86544, 40.37674], [49.8653, 40.37745], [49.8648, 40.37738]] },
	{ name: 'car park by Port Baku', gbaOnly: true, ring: [[49.86412, 40.37686], [49.86470, 40.37686], [49.86456, 40.37733], [49.86410, 40.37728]] },
	// a school yard on Narimanov avenue (a 14 m house of 1,450 m2 in the satellite footprints) and the lawn of the park by
	// AF Mall, where the tower's shadow was read as a house (Esri and Google imagery)
	{ name: 'school yard on Narimanov avenue', gbaOnly: true, ring: [[49.82398, 40.37203], [49.82429, 40.37203], [49.82429, 40.37225], [49.82398, 40.37225]] },
	{ name: 'park lawn by AF Mall', gbaOnly: true, ring: [[49.84055, 40.37626], [49.84083, 40.37626], [49.84083, 40.3765], [49.84055, 40.3765]] },
	// the building site on the pier by the Crescent: bare ground in Esri and Google imagery, 22 houses in the satellite
	// footprints
	{ name: 'building site on the pier', gbaOnly: true, ring: [[49.8602, 40.3701], [49.863, 40.3701], [49.863, 40.372], [49.8602, 40.372]] },
	// a building site by Pishavari park (foundations in Esri, bare earth in Google imagery) and an empty walled plot by
	// the Ateshgah
	{ name: 'building site by Pishavari park', ring: [[49.8439, 40.3951], [49.8455, 40.3951], [49.8455, 40.3964], [49.8439, 40.3964]] },
	{ name: 'empty plot by the Ateshgah', gbaOnly: true, ring: [[50.00736, 40.4163], [50.00752, 40.4163], [50.00752, 40.41652], [50.00736, 40.41652]] },
	// Kapital Bank's old head office: a slice of its own east wall and one of its back read as houses (Google imagery)
	{ name: 'yard of the State Migration Service', gbaOnly: true, ring: [[49.84005, 40.42786], [49.84022, 40.42786], [49.84022, 40.42800], [49.84005, 40.42800]] },
	{ name: 'by Kapital Bank', gbaOnly: true, ring: [[49.844514, 40.379176], [49.845011, 40.379306], [49.84494, 40.379467], [49.844443, 40.379338]] },
	{ name: 'Jafar Jabbarly monument', gbaOnly: true, ring: [[49.84772, 40.37918], [49.84814, 40.37918], [49.84814, 40.37947], [49.84772, 40.37947]] },
	{ name: 'House of Government', gbaOnly: true, ring: [[49.851576, 40.373867], [49.853343, 40.374468], [49.853709, 40.373835], [49.851941, 40.373234]] },
]
// National Flag Square: the platform is a model (src/flagSquare.mjs); satellite footprints on and right
// round it are its pavilions and stair towers. GBA only, the outline (data/landmarks.json) grown by 12 %.
{
	const lm = fs.existsSync('data/landmarks.json') ? JSON.parse(fs.readFileSync('data/landmarks.json', 'utf8')) : {}
	const r = lm.flagSquare?.ring
	if (r) {
		const c = r.slice(0, -1).reduce((a, p, _, A) => [a[0] + p[0] / A.length, a[1] + p[1] / A.length], [0, 0])
		CLEAR.push({ name: 'National Flag Square platform', gbaOnly: true, ring: r.map(([x, y]) => [c[0] + (x - c[0]) * 1.12, c[1] + (y - c[1]) * 1.12]) })
	}
}

function pointInRing([x, y], ring) {
	let inside = false
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i], [xj, yj] = ring[j]
		if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
	}
	return inside
}
const cleared = (c, gba = false) => CLEAR.some(a => (gba || !a.gbaOnly) && pointInRing(c, a.ring))

// outlines OSM did not cut back when a part of the house was drawn again as a building of its own, so that part stood
// here twice and its walls flickered: matched by their first vertex and number of corners, r: what is left
const OUTLINE = [
	{ name: 'Əziz Əliyev küç. 1', at: [49.837256, 40.369014], n: 6, r: [[49.837472, 40.36859], [49.837765, 40.36875], [49.837606, 40.368905], [49.837373, 40.368791]] }, // its north-west part rebuilt since 2024 (way 1335110601)
]

// heights (h), glass (g), class (k), roof (rc) or wall colour (wc) that come out wrong: OSM buildings without height tags that took a GlobalBuildingAtlas estimate, or untagged ones,
// matched by the first vertex of their outline
const SPLIT = [
	// OSM draws the old houses round a yard west of the Philharmonic as one block of flats, all at one height. The
	// south-east wing is the tall one (its shadow, GBA and 3D-GloBFP all say about 22 m); the others are low houses,
	// at 3D-GloBFP's heights for the pieces there (rough)
	{ name: 'yard west of the Philharmonic (w152317228)', at: [49.828545, 40.364762], n: 15, parts: [
		{ h: 22.3, r: [[49.828545, 40.364762], [49.828671, 40.364756], [49.828771, 40.365017], [49.828591, 40.365056], [49.828523, 40.364876], [49.828545, 40.364762]] },
		{ h: 12.7, r: [[49.827678, 40.365669], [49.827327, 40.364774], [49.827489, 40.364773], [49.827633, 40.364772], [49.82765, 40.36489], [49.82752, 40.364888], [49.82754, 40.364945], [49.827619, 40.364948], [49.827824, 40.365471], [49.827881, 40.365622], [49.827678, 40.365669]] },
		{ h: 9, r: [[49.828912, 40.365383], [49.827881, 40.365622], [49.827824, 40.365471], [49.828677, 40.365286], [49.828591, 40.365056], [49.828771, 40.365017], [49.828912, 40.365383]] },
	] },
	// the long stone building opposite the Heydar Aliyev Center: its south-eastern half is some 6 m lower (a panorama from
	// the Center, the roofs on Esri imagery)
	{ name: 'opposite the Heydar Aliyev Center', at: [49.863939, 40.39255], n: 10, parts: [
		{ h: 21.7, r: [[49.863939, 40.39255], [49.864077, 40.39245], [49.864393, 40.392219], [49.86457, 40.392361], [49.864117, 40.392692], [49.863939, 40.39255]] },
		{ h: 16, r: [[49.864393, 40.392219], [49.864319, 40.39216], [49.86468, 40.391896], [49.864744, 40.391948], [49.864892, 40.39184], [49.865079, 40.391989], [49.86457, 40.392361], [49.864393, 40.392219]] },
	] },
	// Bulbul avenue 27, once the financial market authority: three storeys on the avenue, a lower wing behind, a columned
	// porch (panoramas and a visitor's photo; heights from the people at the door)
	{ name: 'Bulbul avenue 27', at: [49.843387, 40.374055], n: 13, parts: [
		{ h: 14, k: 8, ph: 1, rc: [0.0, 0.45, 0.5], r: [[49.843437, 40.373946], [49.843236, 40.373893], [49.843089, 40.374213], [49.84329, 40.374267], [49.843437, 40.373946]] },
		{ h: 10, k: 8, ph: 1, rc: [0.0, 0.45, 0.5], r: [[49.843236, 40.373893], [49.842862, 40.373794], [49.842715, 40.374114], [49.843089, 40.374213], [49.843236, 40.373893]] },
		{ h: 6.6, k: 8, ph: 1, rc: [0.1, 0.03, 0.5], r: [[49.84333, 40.37418], [49.84338, 40.374193], [49.843437, 40.374068], [49.843387, 40.374055], [49.84333, 40.37418]] },
	] },
	// the St Petersburg (Northern) bank: two high storeys with a taller corner
	{ name: 'St Petersburg bank', at: [49.840003, 40.369116], n: 8, parts: [
		{ h: 13.5, k: 8, ph: 1, rc: [0.1, 0.02, 0.76], r: [[49.840003, 40.369116], [49.840026, 40.369129], [49.840106, 40.369051], [49.84005, 40.369017], [49.840094, 40.368974], [49.839897, 40.368857], [49.839747, 40.369003], [49.839816, 40.369044], [49.839841, 40.369019], [49.840003, 40.369116]] },
	] },
	// the art nouveau house stands here twice in OSM, the second time at 9.6 m, so its walls flickered: that second outline
	// becomes the bank's corner (dropping it would shift every later building's colour)
	{ name: 'St Petersburg bank, the corner', at: [49.840412, 40.368989], n: 8, parts: [
		{ h: 18, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.84015, 40.369008], [49.840094, 40.368974], [49.84005, 40.369017], [49.840106, 40.369051], [49.84015, 40.369008]] },
	] },
	// the Skobelev brothers' mill (Landmark): a tall gabled block on the street corner, a lower wing going east and one
	// going north; the northern wing passed for a glass building
	{ name: 'Skobelev mill', at: [49.8501, 40.375429], n: 5, parts: [
		{ h: 30, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.8501, 40.375429], [49.850252, 40.375476], [49.850342, 40.375304], [49.85019, 40.375257], [49.8501, 40.375429]] },
		{ h: 22, k: 8, ph: 1, rc: [0.43, 0.25, 0.45], r: [[49.850252, 40.375476], [49.850793, 40.375641], [49.850883, 40.375469], [49.850342, 40.375304], [49.850252, 40.375476]] },
	] },
	{ name: 'Skobelev mill, north wing', at: [49.849935, 40.375776], n: 5, parts: [
		{ h: 22, k: 8, g: undefined, ph: 1, rc: [0.43, 0.25, 0.45], r: [[49.849935, 40.375776], [49.850107, 40.375448], [49.850329, 40.375516], [49.850156, 40.375844], [49.849935, 40.375776]] },
	] },
	// one outline over half the Winter Park hotel and the low houses and mosque west of it (Esri imagery, a photo)
	{ name: 'Winter Park hotel and the low houses', at: [49.837097, 40.375618], n: 5, parts: [
		{ h: 8, k: 8, r: [[49.836914, 40.375587], [49.836989, 40.375375], [49.836808, 40.375336], [49.836731, 40.375556], [49.836914, 40.375587]] },
		{ h: 56, k: 1, wc: [0.1, 0.2, 0.82], r: [[49.837097, 40.375618], [49.83717, 40.375415], [49.836989, 40.375375], [49.836914, 40.375587], [49.837097, 40.375618]] },
	] },
	// the InterContinental: two wings of eight storeys on the street, a lower middle set back between them, and a
	// one-storey entrance in front of it (Esri imagery, the hotel's photo; heights from storeys)
	{ name: 'InterContinental', at: [49.845086, 40.371551], n: 8, parts: [
		{ h: 33, k: 8, ph: 1, rc: [0.49, 0.32, 0.55], r: [[49.845086, 40.371551], [49.845253, 40.37126], [49.845466, 40.371338], [49.845369, 40.371493], [49.845288, 40.371624], [49.845086, 40.371551]] },
		{ h: 33, k: 8, ph: 1, rc: [0.49, 0.32, 0.55], r: [[49.845448, 40.371681], [49.845529, 40.371552], [49.845625, 40.371397], [49.845839, 40.371475], [49.845672, 40.371736], [49.845508, 40.371678], [49.845495, 40.371699], [49.845448, 40.371681]] },
		{ h: 29.5, k: 8, ph: 1, rc: [0.1, 0.04, 0.6], r: [[49.845288, 40.371624], [49.845369, 40.371493], [49.845529, 40.371552], [49.845448, 40.371681], [49.845288, 40.371624]] },
		{ h: 4.4, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.845369, 40.371493], [49.845466, 40.371338], [49.845625, 40.371397], [49.845529, 40.371552], [49.845369, 40.371493]] },
	] },
	// Khagani 47, Musa Naghiyev's house: four storeys with a taller corner (its dome is not modelled); it passed for a
	// glass building of 39 m
	{ name: 'Khagani 47', at: [49.851308, 40.375958], n: 7, parts: [
		{ h: 17.5, k: 8, g: undefined, ph: 1, rc: [0.5, 0.08, 0.5], r: [[49.851308, 40.375958], [49.851462, 40.375705], [49.851396, 40.375685], [49.851426, 40.375636], [49.851039, 40.375517], [49.85096, 40.375666], [49.851236, 40.375751], [49.851152, 40.375909], [49.851308, 40.375958]] },
		{ h: 20.5, k: 8, g: undefined, ph: 1, rc: [0.5, 0.1, 0.42], r: [[49.851492, 40.375656], [49.851426, 40.375636], [49.851396, 40.375685], [49.851462, 40.375705], [49.851492, 40.375656]] },
	] },
	// Azadlıq Palace: a stone tower with two round glass corners on the avenue (Esri imagery, the developer's picture)
	{ name: 'Azadlıq Palace', at: [49.843627, 40.385559], n: 10, parts: [
		{ h: 81, k: 2, g: 1, r: [[49.844376, 40.38571], [49.844366, 40.385734], [49.844339, 40.385749], [49.844307, 40.385749], [49.84428, 40.385734], [49.84427, 40.38571], [49.84428, 40.385686], [49.844307, 40.385671], [49.844339, 40.385671], [49.844366, 40.385686], [49.844376, 40.38571]] },
		{ h: 81, k: 2, g: 1, r: [[49.844592, 40.3852], [49.844582, 40.385224], [49.844555, 40.385239], [49.844523, 40.385239], [49.844496, 40.385224], [49.844486, 40.3852], [49.844496, 40.385176], [49.844523, 40.385161], [49.844555, 40.385161], [49.844582, 40.385176], [49.844592, 40.3852]] },
		{ h: 76.3, k: 1, wc: [0.09, 0.26, 0.56], rc: [0.6, 0.05, 0.35], r: [[49.843627, 40.385559], [49.844337, 40.38573], [49.844354, 40.385691], [49.844438, 40.385492], [49.844525, 40.385287], [49.844566, 40.38519], [49.843844, 40.385001], [49.843689, 40.385395], [49.843679, 40.38543], [49.843627, 40.385559]] },
	] },
	// ten storeys on the corner only (panorama from the park, 2021); the other two wings are lower, their 19 m a guess
	{ name: 'block by Samad Vurgun park', at: [49.856087, 40.380017], n: 13, parts: [
		{ h: 19, k: 1, r: [[49.856087, 40.380017], [49.856143, 40.379902], [49.856282, 40.379615], [49.85642, 40.379655], [49.856295, 40.379941], [49.85629, 40.379953], [49.857217, 40.38019], [49.857239, 40.380195], [49.857189, 40.380314], [49.857166, 40.380308], [49.856087, 40.380017]] },
		{ h: 32, k: 1, wc: [0.58, 0.06, 0.78], r: [[49.857239, 40.380195], [49.857474, 40.379661], [49.857674, 40.379715], [49.857387, 40.380364], [49.857189, 40.380314], [49.857239, 40.380195]] }] },
	// the State Bank workers' house: five storeys on the corner, three along both streets (Commons photos)
	{ name: 'the State Bank house', at: [49.82921, 40.367819], n: 8, parts: [
		{ h: 20, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.829542, 40.367842], [49.829595, 40.367712], [49.829461, 40.367671], [49.829408, 40.367801], [49.829542, 40.367842]] },
		{ h: 12.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.82921, 40.367819], [49.829387, 40.367779], [49.829275, 40.368075], [49.829447, 40.368076], [49.829542, 40.367842], [49.829408, 40.367801], [49.829461, 40.367671], [49.829215, 40.367722], [49.82921, 40.367819]] }] },
	// the Univerium student house: a low northern wing, nine storeys on the eastern one (a panorama and a visitor's photo)
	{ name: 'Univerium', at: [49.844984, 40.390762], n: 7, parts: [
		{ h: 18, k: 8, ph: 1, rc: [0.55, 0.02, 0.6], r: [[49.844984, 40.390762], [49.845598, 40.390899], [49.845617, 40.390712], [49.84505, 40.3906], [49.844984, 40.390762]] },
		{ h: 31, k: 8, ph: 1, rc: [0.55, 0.02, 0.6], r: [[49.845598, 40.390899], [49.845814, 40.390947], [49.846037, 40.39033], [49.845809, 40.390268], [49.845617, 40.390712], [49.845598, 40.390899]] }] },
	// Port Baku Walk: six storeys, stepping down to the west (a visitor's photo; where the steps are is a guess)
	{ name: 'Port Baku Walk', at: [49.862747, 40.378074], n: 8, parts: [
		{ h: 24, k: 8, ph: 1, rc: [0.08, 0.08, 0.66], r: [[49.8632, 40.377962], [49.86342, 40.378006], [49.8635, 40.37779], [49.863725, 40.377833], [49.863573, 40.378251], [49.8632, 40.378171], [49.8632, 40.377962]] },
		{ h: 17, k: 8, ph: 1, rc: [0.08, 0.08, 0.66], r: [[49.863, 40.377923], [49.8632, 40.377962], [49.8632, 40.378171], [49.863, 40.378128], [49.863, 40.377923]] },
		{ h: 13, k: 8, ph: 1, rc: [0.08, 0.08, 0.66], r: [[49.862747, 40.378074], [49.86281, 40.37797], [49.86294, 40.377911], [49.863, 40.377923], [49.863, 40.378128], [49.862747, 40.378074]] }] },
	// 28 May 17 and 15 in one outline: three tall storeys, then four (Commons photos and a panorama; where they meet is approximate)
	{ name: '28 May 17 and 15', at: [49.846237, 40.375969], n: 10, parts: [
		{ h: 15.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.846237, 40.375969], [49.846383, 40.376026], [49.846421, 40.375963], [49.8466, 40.376025], [49.846659, 40.375926], [49.846381, 40.375829], [49.846337, 40.375813], [49.846237, 40.375969]] },
		{ h: 18.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.8466, 40.376025], [49.846804, 40.376096], [49.846765, 40.376161], [49.846855, 40.376192], [49.846953, 40.376028], [49.846659, 40.375926], [49.8466, 40.376025]] }] },
	// the house on Nasimi square: six storeys between two corner towers a storey higher (a visitor's panorama; the towers'
	// depth is a guess)
	{ name: 'the house on Nasimi square', at: [49.841396, 40.37384], n: 11, parts: [
		{ h: 25.3, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.841448, 40.373722], [49.841515, 40.373574], [49.841566, 40.373458], [49.841657, 40.373481], [49.841609, 40.37359], [49.841687, 40.37361], [49.841612, 40.373778], [49.841534, 40.373758], [49.841487, 40.373863], [49.841396, 40.37384], [49.841448, 40.373722]] },
		{ h: 29.4, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.841612, 40.373778], [49.841578, 40.373855], [49.841525, 40.373842], [49.841513, 40.37387], [49.841487, 40.373863], [49.841534, 40.373758], [49.841612, 40.373778]] },
		{ h: 29.4, k: 8, ph: 1, rc: [0.1, 0.05, 0.6], r: [[49.841687, 40.37361], [49.841609, 40.37359], [49.841657, 40.373481], [49.841678, 40.373487], [49.841664, 40.373518], [49.841721, 40.373533], [49.841687, 40.37361]] }] },
	// Odlar Yurdu University: five storeys, the middle of its front a storey higher (a photo of the place; the middle's depth is
	// a guess)
	{ name: 'Odlar Yurdu University', at: [49.857318, 40.397596], n: 10, parts: [
		{ h: 21, k: 8, ph: 1, rc: [0.57, 0.08, 0.5], r: [[49.857318, 40.397596], [49.857769, 40.397975], [49.857961, 40.397842], [49.85789, 40.397782], [49.858031, 40.397685], [49.858102, 40.397746], [49.858294, 40.397613], [49.857835, 40.397227], [49.857674, 40.397338], [49.857986, 40.3976], [49.857881, 40.397672], [49.857785, 40.397739], [49.857481, 40.397483], [49.857318, 40.397596]] },
		{ h: 25.5, k: 8, ph: 1, rc: [0.57, 0.08, 0.5], r: [[49.857961, 40.397842], [49.858102, 40.397746], [49.858031, 40.397685], [49.85789, 40.397782], [49.857961, 40.397842]] }] },
]
const HEIGHT = [
	// The first of the buildings most seen from the streets whose heights were satellite estimates. ph: its fronts are
	// copied from photos (scripts/city_facades.json). UNEC and the school: storeys and cornice measured on the photos
	// against people at the foot of the wall (15.7 m to the school's cornice, + parapet), to about 1.5 m; Neftçilər 67:
	// five storeys, the estimate fits; Nargiz Mall: a shopping centre by its OSM node
	{ name: 'Economic University (UNEC)', at: [49.833019, 40.367656], n: 35, h: 21, ph: 1, rc: [0.58, 0.08, 0.42] },
	{ name: 'School 132-134', at: [49.830296, 40.366382], n: 13, h: 17, k: 4, ph: 1, rc: [0.58, 0.1, 0.42] },
	{ name: 'Neftçilər 67', at: [49.834322, 40.361254], n: 7, k: 8, ph: 1, rc: [0.6, 0.03, 0.6] },
	{ name: 'Nargiz Mall', at: [49.837118, 40.371601], n: 5, k: 2 },
	// The next ones. İstiqlaliyyət 35 (mapped as two, one house under one roof): 14.4 m to the cornice against a passer-by at
	// the corner, and an attic of 3 m. Qərb Universiteti (no. 27): 14.6 m the same way, the estimate fits. The boys'
	// gymnasium: 23 m to the cornice, from the fall of the cornice along the front in a panorama, to about 2 m
	{ name: 'İstiqlaliyyət 35', at: [49.831222, 40.367315], n: 9, h: 14.4, k: 8, ph: 1, rc: [0.58, 0.05, 0.5] },
	{ name: 'İstiqlaliyyət 35, west part', at: [49.830812, 40.367405], n: 5, h: 14.4, k: 8, ph: 1, rc: [0.58, 0.05, 0.5] },
	{ name: 'Qərb Universiteti, İstiqlaliyyət 27', at: [49.83002, 40.365177], n: 20, k: 8, ph: 1, rc: [0.1, 0.06, 0.45] },
	{ name: "Boys' gymnasium", at: [49.84035, 40.378664], n: 12, h: 23, k: 4, ph: 1, rc: [0.4, 0.05, 0.5] },
	// seen in panoramas from the street: the estimates of their heights fit
	{ name: 'Fountains Square, the four storeys by the south-east corner', at: [49.837923, 40.370736], n: 14, k: 8, ph: 1 },
	{ name: 'Zərifə Əliyeva 1', at: [49.83814, 40.368136], n: 7, k: 8, ph: 1, rc: [0.55, 0.05, 0.6] },
	{ name: 'Fountains Square, the arcade', at: [49.837561, 40.370425], n: 9, k: 8, ph: 1, rc: [0.1, 0.06, 0.5] },
	{ name: 'Bank Standard', at: [49.834436, 40.370189], n: 9, k: 2, wc: [0.1, 0.12, 0.62] },
	// the ten after them, from the same kind of panoramas. Əziz Əliyev 6 against its taller neighbour (20.4 m); the three by the
	// Philharmonic and the opera from the angles to their cornices, to about 2 m; the others' estimates fit
	{ name: 'Alimlər evi, the back part', at: [49.833442, 40.361482], n: 13, k: 8, ph: 1, rc: [0.1, 0.06, 0.55] },
	{ name: 'İstiqlaliyyət 19-23, four storeys', at: [49.830811, 40.364618], n: 13, h: 16.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Əziz Əliyev 6', at: [49.837545, 40.368445], n: 9, h: 13, k: 8, ph: 1, rc: [0.08, 0.05, 0.4] },
	{ name: 'Venesiya Plaza', at: [49.830501, 40.36416], n: 10, h: 20.5, k: 8, ph: 1, rc: [0.02, 0.2, 0.6] },
	{ name: 'the house at the lyceum crossing', at: [49.829877, 40.367409], n: 15, k: 8, ph: 1, rc: [0.4, 0.04, 0.6] },
	{ name: 'the house with the belvedere, Füzuli küç.', at: [49.841703, 40.379008], n: 9, k: 8, ph: 1, rc: [0.1, 0.06, 0.6] },
	{ name: 'the school by the opera', at: [49.845776, 40.374816], n: 10, h: 17, k: 8, ph: 1, rc: [0.4, 0.03, 0.75] },
	{ name: 'glass offices north of the garden', at: [49.842169, 40.378973], n: 21, k: 2, g: 1 },
	// the next ten, from panoramas again (four of them have no street view yet and stay as they were). The satellite height of the
	// Nizami küç. block was that of the towers against it; heights here are read against people, buses and neighbours, to about 2 m
	{ name: 'Neftçilər 89', at: [49.836048, 40.364921], n: 5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Neftçilər 91, to its balustrade', at: [49.836705, 40.364935], n: 5, h: 14, k: 8, ph: 1, rc: [0.6, 0.03, 0.72] },
	{ name: 'Əbdülkərim Əlizadə 5', at: [49.838472, 40.369535], n: 10, h: 13, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	{ name: 'Book House', at: [49.83687, 40.371978], n: 13, h: 11, k: 8, ph: 1, rc: [0.05, 0.35, 0.5] },
	{ name: 'the two storeys behind the Fountains Square corner house', at: [49.837935, 40.370291], n: 9, h: 11.5, k: 8, ph: 1, rc: [0.09, 0.08, 0.5] },
	{ name: 'the old block among the towers, Nizami küç.', at: [49.853631, 40.377654], n: 13, h: 15.5, k: 8, ph: 1, rc: [0.6, 0.03, 0.7] },
	// the next ten; 28 May 6 read against a person at its door, the café by the Maiden Tower lawn has one storey
	{ name: '28 May 6', at: [49.844429, 40.375296], n: 8, h: 19.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.65] },
	{ name: 'café by the Maiden Tower lawn', at: [49.837136, 40.365765], n: 5, h: 4.5 },
	{ name: 'Azerenerji, Əlizadə 10', at: [49.839222, 40.369436], n: 12, k: 8, ph: 1, rc: [0.1, 0.05, 0.5] },
	{ name: 'İstiqlaliyyət 41 (1912), scaled from its 30 m front', at: [49.832287, 40.368325], n: 7, h: 16, k: 8, ph: 1, rc: [0.1, 0.04, 0.6] },
	{ name: 'İstiqlaliyyət 39, read against no. 41 beside it', at: [49.831659, 40.368075], n: 8, h: 12, k: 8, ph: 1, rc: [0.1, 0.05, 0.5] },
	// the next ten; heights kept where nothing better could be read, the ÜNS stage is one tall storey
	{ name: 'the long stone building opposite the Heydar Aliyev Center, its tall half', at: [49.863939, 40.39255], n: 6, k: 8, ph: 1, rc: [0.58, 0.04, 0.72] },
	{ name: 'the long stone building opposite the Heydar Aliyev Center, its low half', at: [49.864393, 40.392219], n: 8, k: 8, ph: 1, rc: [0.58, 0.04, 0.72] },
	{ name: 'the block west of the opera, Nizami küç.', at: [49.844671, 40.374299], n: 14, k: 8, ph: 1, rc: [0.1, 0.03, 0.72] },
	{ name: 'the four-storey house by 28 May 9', at: [49.845368, 40.375255], n: 7, k: 8, ph: 1, rc: [0.1, 0.04, 0.55] },
	{ name: 'the old department store (BUM), Rəsulzadə 4', at: [49.837995, 40.368701], n: 6, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	{ name: 'ÜNS stage, Neftçilər 69', at: [49.834264, 40.36158], n: 5, h: 9.5, k: 8, ph: 1, rc: [0.12, 0.08, 0.78] },
	// the next ten, and the Heydar Aliyev Foundation (its six storeys against the cars at its foot, to about 3 m). The hall on
	// the avenue is one tall storey; Nizami 111 has five storeys, level with the old mill across the street
	{ name: 'Heydar Aliyev Foundation', at: [49.834058, 40.362548], n: 8, h: 28.2 },
	{ name: 'Ramazanov house and its neighbour, Neftçilər 5', at: [49.835016, 40.364198], n: 13, k: 8, ph: 1, rc: [0.1, 0.03, 0.7] },
	{ name: 'the low stone hall between Nizami and Xaqani', at: [49.853377, 40.376816], n: 13, h: 7.4, k: 8, ph: 1, rc: [0.08, 0.12, 0.5] },
	{ name: 'Adil İsgəndərov 4', at: [49.833601, 40.361598], n: 5, k: 8, ph: 1, rc: [0.1, 0.04, 0.6] },
	{ name: 'Nizami 111', at: [49.849219, 40.376398], n: 9, h: 21, k: 8, ph: 1, rc: [0.1, 0.03, 0.75] },
	{ name: 'the white block by Sahil', at: [49.843467, 40.371953], n: 10, k: 8, ph: 1, rc: [0.4, 0.04, 0.5] },
	// the next ten. The lawn terrace beside the Heydar Aliyev Center is mapped as a building; no. 15 stands three storeys
	// over the Moorish house next to it; the wedge between two streets is a glass shop on the north, stone on the south
	{ name: 'lawn terrace, Heydar Aliyev Center', at: [49.865693, 40.393239], n: 45, h: 1.8, k: 5, rc: [0.27, 0.42, 0.36], wc: [0.1, 0.04, 0.86] },
	{ name: 'Yusif Məmmədəliyev 15', at: [49.839128, 40.370822], n: 5, h: 28, k: 8, ph: 1, rc: [0.58, 0.2, 0.4] },
	{ name: 'the Moorish house, Yusif Məmmədəliyev', at: [49.839353, 40.370594], n: 10, k: 8, ph: 1, rc: [0.1, 0.03, 0.55] },
	{ name: 'Xaqani 18', at: [49.847381, 40.374102], n: 7, k: 8, ph: 1, rc: [0.1, 0.03, 0.62] },
	{ name: 'corner house across from the Behbudov theatre', at: [49.846684, 40.374963], n: 8, k: 8, ph: 1, rc: [0.1, 0.1, 0.66] },
	{ name: 'glass shop on Natəvan square', at: [49.837373, 40.368791], n: 5, h: 11, k: 2, g: 1 },
	{ name: 'stone wedge behind the glass shop', at: [49.837472, 40.36859], n: 5, h: 14, k: 8, ph: 1, rc: [0.08, 0.06, 0.6] },
	// the next ten. The court has four storeys (a passer-by at its door gives about 17 m); on Xaqani an old house of two
	// storeys stands beside a palace of four, twice its height in the photo
	{ name: '28 May 4', at: [49.844005, 40.375192], n: 9, k: 8, ph: 1, rc: [0.58, 0.05, 0.6] },
	{ name: 'old corner house, Xaqani', at: [49.847293, 40.374317], n: 7, h: 10.5, k: 8, ph: 1, rc: [0.1, 0.04, 0.72] },
	{ name: 'Xaqani 33', at: [49.847293, 40.374317], n: 9, h: 20.5, k: 8, ph: 1, rc: [0.08, 0.05, 0.6] },
	{ name: 'plain block on Nizami street', at: [49.844164, 40.374109], n: 5, k: 8, ph: 1, rc: [0.08, 0.06, 0.6] },
	{ name: 'Court of Grave Crimes', at: [49.841263, 40.376042], n: 5, h: 17, k: 8, ph: 1, rc: [0.58, 0.03, 0.66] },
	// the next ten, and the French embassy with the house across the street: a shop storey and three more on Bulbul avenue,
	// three storeys each on Rasul Rza street (storeys counted on photos, some 4 to 5 m each)
	{ name: 'Bulbul avenue 29', at: [49.842525, 40.374356], n: 14, h: 18, k: 8, ph: 1, rc: [0.1, 0.03, 0.74] },
	{ name: 'French embassy', at: [49.840566, 40.370371], n: 11, h: 15.5, k: 8, ph: 1, rc: [0.58, 0.03, 0.6] },
	{ name: 'across from the French embassy', at: [49.840765, 40.370406], n: 8, h: 15.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.62] },
	// the next ten, and the other corners of the crossing by the St Petersburg bank: the musical theatre, Taghiyev's palace
	// (two high storeys) and an art nouveau house of four, all stone (panoramas; heights from storeys)
	{ name: 'Musical Theatre', at: [49.839838, 40.368339], n: 8, h: 17, k: 8, ph: 1, rc: [0.1, 0.04, 0.6] },
	{ name: "Taghiyev's palace", at: [49.839696, 40.369585], n: 11, h: 13, k: 8, ph: 1, rc: [0.1, 0.03, 0.74] },
	{ name: 'art nouveau corner house', at: [49.840412, 40.368989], n: 10, h: 20, k: 8, ph: 1, rc: [0.1, 0.03, 0.66] },
	{ name: 'its side towards the sea', at: [49.840503, 40.368899], n: 5, h: 20, k: 8, ph: 1, rc: [0.1, 0.03, 0.66] },
	{ name: 'Winter Park hotel, the glass half', at: [49.837428, 40.375886], n: 7, h: 56, k: 2, g: 1 },
	// the long housing block on Pushkin street by the bank: six storeys, not ten (panorama)
	{ name: 'Pushkin street, the long block', at: [49.852861, 40.377709], n: 7, h: 22.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.74] },
	// the next ten: houses of three, four, five and six storeys that passed for taller ones (panoramas, Commons photos,
	// Esri imagery; heights from storeys). The three wings of the Azadlıq avenue house have one roof line
	{ name: 'Nizami street and Bulbul avenue, the corner', at: [49.844164, 40.374109], n: 11, h: 15, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	{ name: 'Elitar gymnasium', at: [49.856255, 40.376709], n: 21, h: 18.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.72] },
	{ name: 'five storeys and a mansard opposite it', at: [49.856617, 40.375875], n: 7, h: 20.5, k: 8, ph: 1, rc: [0.58, 0.1, 0.5] },
	{ name: '28 May 7', at: [49.845197, 40.376009], n: 5, h: 16, k: 8, ph: 1, rc: [0.58, 0.08, 0.6] },
	{ name: '28 May 5', at: [49.845053, 40.376195], n: 11, h: 16, k: 8, ph: 1, rc: [0.58, 0.08, 0.6] },
	{ name: 'Azadlıq avenue house, the corner', at: [49.845175, 40.377729], n: 9, h: 22.5, k: 8, ph: 1, rc: [0.6, 0.03, 0.72] },
	{ name: 'Azadlıq avenue house, the avenue', at: [49.84533, 40.377329], n: 6, h: 22.5, k: 8, ph: 1, rc: [0.6, 0.03, 0.72] },
	{ name: 'Azadlıq avenue house, the east wing', at: [49.845708, 40.377809], n: 5, h: 22.5 },
	// the next ten: the corner house on 28 May street by the Nizami cinema, one house over two outlines, and six storeys
	// of flats by the funicular (panoramas, Commons photos; heights from storeys)
	{ name: '28 May street, the corner by the Nizami cinema', at: [49.844844, 40.375715], n: 12, h: 16, k: 8, ph: 1, rc: [0.58, 0.08, 0.6] },
	// the next ten: Nizami street by the Landau house, 28 May 8, Rasul Rza 11 and 13, the department store's corner
	// (panoramas, Commons photos; heights from storeys)
	{ name: '28 May 8, five storeys', at: [49.844914, 40.375247], n: 13, h: 20.3, k: 8, ph: 1, rc: [0.58, 0.05, 0.62] },
	// the next ten: Yusif Mammadaliyev 9 and, round the old New Europe hotel, Taghiyev street (Commons photos, panoramas;
	// heights from storeys)
	{ name: 'Yusif Mammadaliyev, the white house beside the Moorish one', at: [49.839539, 40.370415], n: 10, h: 14.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	// the next ten: Yusif Mammadaliyev 18 to 24 and the corner of Bunyad Sardarov street (Commons photos; heights from storeys)
	{ name: 'Yusif Mammadaliyev 24, four storeys', at: [49.839521, 40.370632], n: 7, h: 17.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	{ name: 'Yusif Mammadaliyev 18 to 22', at: [49.839682, 40.370465], n: 8, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Bunyad Sardarov 3, the corner', at: [49.829499, 40.367496], n: 9, h: 14, k: 8, ph: 1, rc: [0.08, 0.1, 0.5] },
	{ name: 'Bunyad Sardarov 3', at: [49.829187, 40.367561], n: 5, h: 14, k: 8, ph: 1, rc: [0.08, 0.1, 0.5] },
	// the next ten: Tafakkur University, the pink corner on Istiglaliyyat, the crossing of Yusif Mammadaliyev and Alizade
	// streets (a panorama, Commons photos, Esri imagery; heights from storeys)
	{ name: 'Tafakkur University, two tall storeys (the tower is the house behind it)', at: [49.852612, 40.389122], n: 7, h: 11, k: 8, ph: 1, rc: [0.1, 0.05, 0.5] },
	{ name: 'Istiglaliyyat 11', at: [49.829485, 40.362266], n: 9, h: 17, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Yusif Mammadaliyev 11', at: [49.839741, 40.37019], n: 10, h: 16.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.65] },
	{ name: 'Yusif Mammadaliyev 14', at: [49.840065, 40.370263], n: 6, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.5] },
	{ name: 'Yusif Mammadaliyev 16', at: [49.839682, 40.370465], n: 9, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	// the next ten: the Marine Academy, the ibis with the blue tower beside it (visitors' photos; heights from storeys) and
	// the roof between the towers of the Holiday Inn, in deep shade like the one beside it (Esri and Google imagery)
	{ name: 'the Marine Academy', at: [49.84338, 40.370433], n: 6, h: 20.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'ibis, a ground floor and six', at: [49.874439, 40.382793], n: 7, h: 25, k: 8, ph: 1, rc: [0.08, 0.05, 0.6] },
	{ name: 'the blue tower beside the ibis', at: [49.873994, 40.382654], n: 10, g: 1 },
	{ name: 'the roof between the Holiday Inn towers', at: [49.858479, 40.376104], n: 5, h: 15.2 },
	// the next ten: Port Baku Walk's low restaurant row, the low wings behind the Hilton (70 m
	// before, from the leaning tower in the satellite picture), and two houses by Əlizadə and Yusif
	// Mammadaliyev streets with the ones beside them (panoramas, Commons and visitors' photos; heights from storeys)
	{ name: "Port Baku Walk's restaurant row", at: [49.862694, 40.378087], n: 13, h: 6.5, k: 8, ph: 1, rc: [0.07, 0.15, 0.25] },
	{ name: 'Əlizadə 8', at: [49.839059, 40.369338], n: 5, h: 15.2, ph: 1 },
	{ name: 'Əlizadə 8, its corner', at: [49.838933, 40.369264], n: 6, h: 15.2, ph: 1 },
	{ name: 'the Hilton, its low southern wing', at: [49.849577, 40.371708], n: 11, h: 13, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the Hilton, its low rear wing', at: [49.849428, 40.372239], n: 9, h: 13, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Yusif Mammadaliyev 6', at: [49.840609, 40.369835], n: 7, h: 12.6, ph: 1 },
	{ name: 'Yusif Mammadaliyev 8', at: [49.840323, 40.369896], n: 7, h: 12.4, ph: 1 },
	// the next ten: the shop arcade by the Ateshgah, and two houses opposite the History Museum (visitors' panoramas)
	{ name: 'the arcade by the Ateshgah', at: [50.009244, 40.416388], n: 13, k: 8, ph: 1, rc: [0.1, 0.2, 0.66] },
	{ name: 'Taghiyev 5', at: [49.839879, 40.369236], n: 7, ph: 1 },
	{ name: 'the house with the atlantes, beside it', at: [49.839747, 40.369365], n: 6, h: 14.6, ph: 1 },
	// the next ten: the blue mansard roof by the Old City wall, and three neighbours on 28 May street (visitors' panoramas,
	// Commons photos; heights from storeys)
	{ name: 'the blue mansard roof by the Old City wall', at: [49.83236, 40.367418], n: 5, k: 8, ph: 1, rc: [0.57, 0.5, 0.42] },
	{ name: 'School 23, 28 May street', at: [49.846506, 40.376619], n: 10, h: 21.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: '28 May 31 to 37', at: [49.846824, 40.376605], n: 5, h: 19, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the five storeys opposite the Kapellhaus', at: [49.847826, 40.376479], n: 6, h: 19, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	// the next ten: the wings of the house on Nasimi square, the Officers' House, a block and a tower with balconies
	// (visitors' panoramas and photos; heights from storeys)
	{ name: 'the house on Nasimi square, its northern wing', at: [49.841396, 40.37384], n: 5, h: 21.2, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the house on Nasimi square, its southern wing', at: [49.841515, 40.373574], n: 5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: "the Officers' House", at: [49.843294, 40.372443], n: 15, h: 12.6, k: 8, ph: 1, rc: [0.33, 0.25, 0.4] },
	{ name: 'the six storeys on Dilara Aliyeva street', at: [49.845445, 40.377077], n: 6, h: 22, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the six storeys on Dilara Aliyeva street, their corner', at: [49.845406, 40.377161], n: 5, h: 22, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the tower with the rounded balconies, Samad Vurgun street', at: [49.841808, 40.384553], n: 5, k: 8, ph: 1, rc: [0.1, 0.03, 0.6] },
	// the next ten: 28 May 7 and its neighbour, Nizami 118, the seaport's offices, Afiyaddin Jalilov 5
	// (visitors' panoramas and photos; heights from storeys)
	{ name: '28 May 7', at: [49.845798, 40.376213], n: 12, h: 19, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the three storeys between 28 May 7 and School 23', at: [49.846193, 40.376198], n: 6, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'the offices of the Baku seaport', at: [49.861818, 40.376884], n: 13, h: 13.5, k: 8, ph: 1, rc: [0.1, 0.04, 0.55] },
	{ name: 'Nizami 118', at: [49.8614, 40.378748], n: 5, h: 18.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.62] },
	{ name: 'Afiyaddin Jalilov 5', at: [49.865554, 40.378253], n: 8, h: 18.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.62] },
	// the next ten: a five-storey block on Khagani street, the pavilion in the lawn by the Heydar Aliyev Center, and the
	// Iranian embassy beside one of them (panoramas and Commons photos; heights from storeys)
	{ name: 'the five storeys on Khagani by Keykab Safaraliyeva street', at: [49.857643, 40.377058], n: 7, h: 17.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.6] },
	{ name: 'the low pavilion in the lawn by the Heydar Aliyev Center', at: [49.867274, 40.398571], n: 7, h: 5.5, k: 5, rc: [0.1, 0.02, 0.5] },
	{ name: 'the Iranian embassy, Bunyad Sardarov 4', at: [49.830615, 40.367646], n: 7, h: 12.5, k: 8, ph: 1, rc: [0.57, 0.2, 0.45] },
	{ name: 'the old New Europe hotel (Lukoil), seven storeys', at: [49.838833, 40.369714], n: 10, h: 28, k: 8, ph: 1, rc: [0.55, 0.04, 0.6] },
	{ name: 'Taghiyev 17', at: [49.838889, 40.370129], n: 13, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Taghiyev 11', at: [49.838901, 40.36961], n: 7, h: 14.5, k: 8, ph: 1, rc: [0.0, 0.4, 0.42] },
	{ name: 'Taghiyev 10', at: [49.839236, 40.370035], n: 5, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Taghiyev 14', at: [49.838919, 40.370308], n: 12, h: 14, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Aliyarbeyov 8, the round corner', at: [49.838471, 40.369728], n: 8, h: 14, k: 8, ph: 1, rc: [0.05, 0.25, 0.38] },
	{ name: '28 May street, the corner of Azadliq side', at: [49.845622, 40.375652], n: 7, h: 20, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Nizami street, the arcade: its Samad Vurgun side', at: [49.842444, 40.373349], n: 10, h: 21, k: 8, ph: 1, rc: [0.1, 0.03, 0.75] },
	{ name: 'Nizami street, the arcade', at: [49.842422, 40.373398], n: 9, h: 21.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.6] },
	{ name: 'Khagani 19', at: [49.842477, 40.372844], n: 10, h: 21.5, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	{ name: 'Rasul Rza 11, with its three bay windows', at: [49.839947, 40.371105], n: 8, h: 17.5, k: 8, ph: 1, rc: [0.1, 0.02, 0.8] },
	{ name: 'Rasul Rza 13', at: [49.840247, 40.370782], n: 5, h: 18, k: 8, ph: 1, rc: [0.1, 0.05, 0.55] },
	{ name: 'Alizade 3', at: [49.837814, 40.368893], n: 10, h: 14, k: 8, ph: 1, rc: [0.58, 0.05, 0.62] },
	{ name: 'the same block on the square', at: [49.83738, 40.369346], n: 10, h: 14, k: 8, ph: 1, rc: [0.58, 0.05, 0.62] },
	{ name: 'four storeys opposite Burizza', at: [49.844768, 40.379952], n: 9, h: 17, k: 1 },
	{ name: 'its northern half', at: [49.844485, 40.375817], n: 9, h: 16, k: 8, ph: 1, rc: [0.58, 0.08, 0.6] },
	{ name: 'house 22-28, six storeys', at: [49.828268, 40.36164], n: 5, h: 22.5, k: 8, ph: 1, rc: [0.1, 0.03, 0.72] },
	// Həsən Seyidzadə street: Shaig Agayev's 3D Warehouse models of these five-storey panel blocks stood here until
	// they were taken out for the city's own Soviet blocks (same outline, walls and balconies as their neighbours):
	// each block's height measured on its model (with the roof) instead of the GBA guesses (8-16 m); wc (HSL, working
	// colour space): the colour covering most of the model's walls, white panels (no. 24: beige), at the city's own
	// white-panel lightness (the photos' white is overexposed)
	{ name: 'Həsən Seyidzadə block 28', at: [49.812441, 40.417915], n: 5, h: 15.1, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 31', at: [49.812228, 40.417657], n: 5, h: 16.1, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 24', at: [49.813945, 40.418145], n: 5, h: 12.8, wc: [0.097, 0.166, 0.496] },
	{ name: 'Həsən Seyidzadə block 27', at: [49.812558, 40.417531], n: 5, h: 16.2, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 30', at: [49.812641, 40.418739], n: 6, h: 14.9, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 22', at: [49.813631, 40.417396], n: 5, h: 16.2, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 26', at: [49.813185, 40.41789], n: 5, h: 16.1, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 32', at: [49.811781, 40.418384], n: 5, h: 15, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 48', at: [49.811183, 40.417938], n: 5, h: 15.5, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 35', at: [49.811448, 40.417391], n: 5, h: 16.1, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 19', at: [49.813842, 40.416376], n: 5, h: 14.9, wc: [0.08, 0.04, 0.5] },
	{ name: 'Həsən Seyidzadə block 23', at: [49.812617, 40.416162], n: 5, h: 14.6, wc: [0.08, 0.04, 0.5] },
	// Botanical Garden (Esri imagery): the glass house (south) and the white barrel-vaulted greenhouse
	// (north) are single-storey halls, not 9 m houses; the 17 m crescent in the south is the garden's
	// semicircular pergola
	{ name: 'Botanical Garden glass house', at: [49.813013, 40.356622], n: 5, h: 7, g: 1, rc: [0.55, 0.18, 0.55] },
	{ name: 'Botanical Garden greenhouse', at: [49.813266, 40.357422], n: 5, h: 7, k: 3, rc: [0.1, 0.05, 0.86] },
	{ name: 'Botanical Garden pergola', at: [49.814171, 40.355926], n: 16, h: 4, k: 3 },
	// Port Baku Mall (w286020273): untagged, GBA gives it 48 m, the height of the apartment block it
	// interlocks with, so the two read as one slab. It is a 3-storey mall (the sibling outline w152991868
	// by the South Tower is tagged 3 levels).
	// (both mall outlines are glazed all round, white fins: g gives them the curtain-wall facade, not flats')
	{ name: 'Port Baku Mall', at: [49.859392, 40.37511], n: 24, h: 16, g: 1 },
	{ name: 'Port Baku Mall, west wing', at: [49.858554, 40.375389], n: 9, g: 1 },
	// w307000322: untagged 381 m L-shaped outline; on Esri imagery the podium of a shopping
	// complex (glass dome, pyramid and atrium skylights), not flats: k 3 for mostly blank cladding (the commercial class draws a full window grid)
	{ name: 'shopping podium (w307000322)', at: [49.853932, 40.414373], n: 33, k: 3 },
	// w188605208: the railway station's one-storey concourse hall behind the old station (flat roof with
	// skylights on imagery); untagged class gave it flats' windows at 3.2 m: a tall plain hall
	{ name: 'railway station concourse (w188605208)', at: [49.84967, 40.38082], n: 9, h: 8, k: 3 },
	// Baku Central Railway Station's main hall (r3983639) and 28 Mall (w188605211): glazed fronts and
	// atria on imagery and photos, not the commercial class's punched window grid; the hall is ~14 m, not 2 x 3.2
	{ name: 'railway station hall (r3983639)', at: [49.848985, 40.380646], n: 15, h: 14, g: 1 },
	{ name: '28 Mall (w188605211)', at: [49.846002, 40.379337], n: 23, g: 1 },
	// the Bibi-Heybat Mosque's courtyard galleries (w291299391): untagged, low and long, so the shed rule took it;
	// on the imagery cream stone under terracotta tiles. `rc`: its roof colour (HSL)
	{ name: 'Bibi-Heybat galleries (w291299391)', at: [49.820201, 40.308388], n: 13, k: 4, rc: [0.03, 0.5, 0.3] },
	// the Landmark office complex on Nizami Street: blue curtain-wall towers, not flats
	{ name: 'Landmark III (w200195772)', at: [49.850714, 40.37606], n: 8, g: 1 },
	{ name: 'Landmark I (w200195781)', at: [49.849935, 40.375776], n: 5, g: 1 },
	{ name: 'Landmark tower east', at: [49.851308, 40.375958], n: 7, g: 1 },
	// SOCAR Tower annex (w357399623): the 6-storey podium at the tower's foot is a glass building; g marks it
	// for the curtain-wall facade (isGlass in src/palette.mjs)
	{ name: 'SOCAR Tower annex', at: [49.883219, 40.4057], n: 24, g: 1 },
	// glass towers seen in street panoramas (scripts/style_seen.json); untyped towers under 90 m are drawn as housing otherwise
	{ name: 'glass tower on Heydər Əliyev pr. (w669648025)', at: [49.903525, 40.414388], n: 5, g: 1 },
	{ name: 'glass tower by the Ana Harayı memorial (w389885586)', at: [49.873564, 40.38263], n: 5, g: 1 },
	{ name: 'blue glass offices west of Port Baku (w152193798)', at: [49.858304, 40.375745], n: 5, g: 1 },
	// their downloaded models went (docs/realism-plan.md, list A); the map does not say what they are: schools and an office, not flats
	{ name: 'school 225', at: [49.818682, 40.367329], n: 9, k: 4 },
	{ name: 'school 141', at: [49.975151, 40.3956], n: 19, k: 4 },
	{ name: 'kindergarten in Yasamal', at: [49.817941, 40.368245], n: 9, k: 4 },
	{ name: 'Neftqaztikinti trust', at: [49.95379, 40.353803], n: 5, k: 2 },
	{ name: 'Neftqaztikinti trust, its low wing', at: [49.953447, 40.354006], n: 5, k: 2 },
	{ name: 'Neftqaztikinti trust, its tall end', at: [49.953818, 40.35383], n: 7, k: 2 },
]

// local metres (x east, z south)
const KX = Math.cos(40.375 * Math.PI / 180) * 111320, KY = 110540
const m = ([lon, lat]) => [(lon - 49.85) * KX, -(lat - 40.375) * KY]
// (P: footprint in metres, h: height) -> a vehicle, not a building?
function vehicleTest() {
	// carriageway half-widths as src/streets.mjs draws them (lanes x lane width)
	const LANE_W = [3.75, 3.5, 3.5, 3.25], TWO = [6, 4, 4, 2], ONE = [3, 3, 2, 1]
	const hw = r => r.n ? 2.6 : (r.l || (r.o ? ONE[r.k] : r.t ? 2 : TWO[r.k])) * LANE_W[r.k] / 2
	const C = 40, grid = new Map(), K = (i, j) => (i + 50000) * 100000 + (j + 50000), segs = []
	const roads = fs.existsSync('data/roads.json') ? JSON.parse(fs.readFileSync('data/roads.json', 'utf8')).roads : []
	for (const r of roads) { if (r.b) continue; const P = r.p.map(m), w = hw(r); for (let i = 0; i + 1 < P.length; i++) segs.push([P[i], P[i + 1], w]) }
	segs.forEach(([a, b], n) => {
		for (let i = Math.floor(Math.min(a[0], b[0]) / C); i <= Math.floor(Math.max(a[0], b[0]) / C); i++)
			for (let j = Math.floor(Math.min(a[1], b[1]) / C); j <= Math.floor(Math.max(a[1], b[1]) / C); j++) { const k = K(i, j); let A = grid.get(k); if (!A) grid.set(k, A = []); A.push(n) }
	})
	const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) }
	const onRoad = p => (grid.get(K(Math.floor(p[0] / C), Math.floor(p[1] / C))) || []).some(n => segD(p, segs[n][0], segs[n][1]) < segs[n][2] - 0.3)
	const pip = (p, P) => { let s = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > p[1]) !== (P[b][1] > p[1]) && p[0] < (P[b][0] - P[a][0]) * (p[1] - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) s = !s; return s }
	const lots = []
	if (fs.existsSync('raw/parking.geojsonseq')) for (const l of fs.readFileSync('raw/parking.geojsonseq', 'utf8').split('\n')) {
		if (!l.trim()) continue
		const f = JSON.parse(l.replace(/^\x1e/, '')), t = f.properties
		if (!/Polygon/.test(f.geometry.type) || t.building || /multi-storey|underground|rooftop/.test(t.parking || '')) continue
		for (const r of f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map(p => p[0])) {
			const P = r.map(m); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
			for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
			lots.push({ P, x0, x1, z0, z1 })
		}
	} else console.warn('raw/parking.geojsonseq missing: car parks not checked')
	const area = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1] }); return Math.abs(a) / 2 }
	return (P, h) => {
		const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])
		if (onRoad(c) && P.every(onRoad)) return true
		return h <= 4.5 && area(P) <= 120 && lots.some(L => c[0] >= L.x0 && c[0] <= L.x1 && c[1] >= L.z0 && c[1] <= L.z1 && pip(c, L.P))
	}
}

const [osmPath, gbaPath] = process.argv.slice(2)
const osm = JSON.parse(fs.readFileSync(osmPath, 'utf8'))
// (P: footprint in metres) -> does a main road run through it? Satellite houses across the carriageway of a
// primary, secondary or tertiary street (not on a bridge; tunnels are not in roads.json) were pulled down
// when the street was widened: at least 30 % of the footprint, and 40 m2, under the carriageway. Not used
// on OSM buildings: where one meets a road, the road is the one drawn too wide.
function acrossRoadTest() {
	const LANE_W = [3.75, 3.5, 3.5, 3.25], TWO = [6, 4, 4, 2], ONE = [3, 3, 2, 1]
	const hw = r => r.n ? 2.6 : (r.l || (r.o ? ONE[r.k] : r.t ? 2 : TWO[r.k])) * LANE_W[r.k] / 2
	const C = 40, grid = new Map(), K = (i, j) => (i + 50000) * 100000 + (j + 50000), segs = []
	const roads = JSON.parse(fs.readFileSync('data/roads.json', 'utf8')).roads
	for (const r of roads) { if (r.b || r.k > 2) continue; const P = r.p.map(m), w = hw(r); for (let i = 0; i + 1 < P.length; i++) segs.push([P[i], P[i + 1], w]) }
	segs.forEach(([a, b], n) => {
		for (let i = Math.floor(Math.min(a[0], b[0]) / C); i <= Math.floor(Math.max(a[0], b[0]) / C); i++)
			for (let j = Math.floor(Math.min(a[1], b[1]) / C); j <= Math.floor(Math.max(a[1], b[1]) / C); j++) { const k = K(i, j); let A = grid.get(k); if (!A) grid.set(k, A = []); A.push(n) }
	})
	const segD = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) }
	const onRoad = p => (grid.get(K(Math.floor(p[0] / C), Math.floor(p[1] / C))) || []).some(n => segD(p, segs[n][0], segs[n][1]) < segs[n][2] - 0.5)
	const pip = (p, P) => { let s = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > p[1]) !== (P[b][1] > p[1]) && p[0] < (P[b][0] - P[a][0]) * (p[1] - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) s = !s; return s }
	return P => {
		let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
		for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
		let n = 0, on = 0
		for (let x = x0 + 0.5; x < x1; x += 1) for (let z = z0 + 0.5; z < z1; z += 1) if (pip([x, z], P)) { n++; if (onRoad([x, z])) on++ }
		return on >= 40 && on >= 0.3 * n
	}
}
const across = acrossRoadTest()
const n0 = osm.buildings.length
osm.buildings = osm.buildings.filter(b => {
	const P = b.r.slice(0, -1), c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0])
	if (cleared(c)) return false
	return true
})
// one outline round several buildings: the first part takes its place in the list, the rest go to its end (a
// building's colours follow its place)
for (const s of SPLIT) {
	const i = osm.buildings.findIndex(b => b.r.length === s.n && b.r[0][0] === s.at[0] && b.r[0][1] === s.at[1])
	if (i < 0 || s.parts.every(p => osm.buildings.some(b => JSON.stringify(b.r) === JSON.stringify(p.r)))) continue // the second: split by an earlier run
	const parts = s.parts.map(p => ({ ...osm.buildings[i], ...p }))
	osm.buildings[i] = parts[0]; osm.buildings.push(...parts.slice(1))
	console.log('split:', s.name, 'into', parts.length)
}
let fixed = 0
for (const b of osm.buildings) for (const f of OUTLINE) if (b.r.length - 1 === f.n && b.r[0][0] === f.at[0] && b.r[0][1] === f.at[1]) { b.r = [...f.r, f.r[0]]; fixed++ }
for (const b of osm.buildings) for (const f of HEIGHT) {
	if (b.r.length !== f.n || b.r[0][0] !== f.at[0] || b.r[0][1] !== f.at[1]) continue
	if (f.h && b.h !== f.h) { b.h = f.h; fixed++ }
	if (f.ph && !b.ph) { b.ph = 1; fixed++ }
	if (f.g && !b.g) { b.g = 1; fixed++ }
	if (f.k !== undefined && b.k !== f.k) { b.k = f.k; fixed++ }
	if (f.rc) { b.rc = f.rc; fixed++ }
	if (f.wc) { b.wc = f.wc; fixed++ }
}
// untagged (class 0) low buildings that are long, or long and thin, are not flats: on Esri imagery they are
// rows of shops and garages along roads, market stalls, depot and warehouse sheds. Class 3 (industrial:
// a few scattered windows) instead of the apartment facade. Two-storey housing blocks (~60 x 12 m) stay.
let sheds = 0
for (const b of osm.buildings) {
	if (b.k !== 0 || b.h > 8 || b.g) continue
	const box = orientedBox(b.r.slice(0, -1).map(m))
	if (!box) continue
	const L = box.hl * 2, W = box.hs * 2
	if (L >= 80 || (L >= 40 && L / W >= 7)) { b.k = 3; sheds++ }
}
console.log('long low untagged buildings made sheds (class 3):', sheds)
// the oil-boom centre round the Old City (scripts/old_centre.json): its low and mid-rise houses, flats and
// shops (up to ~5 storeys, 7-20 m) are the 1870s-1910s stone buildings: class 8, the stone-house facade.
// Taller blocks there are Soviet or new; the Old City keeps its own houses; flagged glass stays glass.
{
	const oc = JSON.parse(fs.readFileSync(new URL('./old_centre.json', import.meta.url)))
	let stone = 0
	for (const b of osm.buildings) {
		if (b.k > 2 || b.g || b.h < 7 || b.h > 20) continue
		const n = b.r.length - 1, c = b.r.slice(0, n).reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n], [0, 0])
		if (pointInRing(c, oc.centre) && !pointInRing(c, oc.oldCity)) { b.k = 8; stone++ }
	}
	console.log('old-centre stone houses (class 8):', stone)
	// inside the walls: the Old City's own low limestone houses (untyped, residential or shops, up to 16 m)
	let old = 0
	for (const b of osm.buildings) {
		if (b.k > 2 || b.g || b.h > 16) continue
		const n = b.r.length - 1, c = b.r.slice(0, n).reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n], [0, 0])
		if (pointInRing(c, oc.oldCity)) { b.k = 9; old++ }
	}
	console.log('Old City houses (class 9):', old)
}
// small tall buildings standing against a glass tower (within 6 m) are its annexes, stair and lift cores,
// mapped as separate outlines: the tower's curtain wall (g), not a sliver of flats between glass towers
{
	const glassy = b => b.g || b.h >= 45
	const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.min(Math.max(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0), 1) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) }
	const ringD = (A, B) => { let d = Infinity; for (const p of A) for (let i = 1; i < B.length; i++) d = Math.min(d, segD(p, B[i - 1], B[i])); return d }
	const towers = osm.buildings.filter(glassy).map(b => { const P = b.r.map(m); return { P, c: P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]) } })
	let annexes = 0
	for (const b of osm.buildings) {
		if (glassy(b) || b.h < 15 || b.k > 2) continue
		const P = b.r.map(m)
		let a = 0; for (let i = 1; i < P.length; i++) a += P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1]
		if (Math.abs(a / 2) > 120) continue // a core or annex, ~10 x 10 m at most (a block of flats beside a tower stays flats)
		const c = P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0])
		if (towers.some(t => Math.hypot(t.c[0] - c[0], t.c[1] - c[1]) < 150 && Math.min(ringD(P, t.P), ringD(t.P, P)) < 6)) { b.g = 1; annexes++ }
	}
	console.log('small buildings against glass towers glazed:', annexes)
}
fs.writeFileSync(osmPath, JSON.stringify(osm))
console.log('OSM buildings dropped:', n0 - osm.buildings.length, '· buildings fixed:', fixed)

if (gbaPath) {
	const gba = JSON.parse(fs.readFileSync(gbaPath, 'utf8')), [cx, cy] = gba.center, q = gba.q
	const g0 = gba.buildings.length
	gba.buildings = gba.buildings.filter(a => {
		let x = 0, y = 0, sx = 0, sy = 0, n = 0
		for (let i = 1; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; sx += x; sy += y; n++ }
		return !cleared([cx + sx / n * q, cy + sy / n * q], true)
	})
	// satellite houses of a wrong height: a flat-roofed low house in the old quarter by Suleyman Rahimov street, read as
	// 33.5 m (no walls in view on Esri imagery, while its 29 m neighbour shows them; the height a guess at two storeys)
	const LOW = [{ at: [49.840822, 40.379476], h: 7 }, { at: [49.84332, 40.376941], h: 5 },
		// low roofs behind the ÜNS stage, 19 and 20 m before (as high as the stage, an estimate from imagery)
		{ at: [49.834308, 40.361368], h: 9.5 }, { at: [49.833971, 40.361377], h: 9.5 }, { at: [49.83406, 40.361518], h: 9.5 },
		// the two-storey houses at Shamil Azizbekov 157 and 159 (Commons photos) and the low ones across the street
		{ at: [49.841005, 40.380169], h: 9 }, { at: [49.840504, 40.379466], h: 8 }]
	for (const a of gba.buildings) for (const f of LOW) if (Math.abs(cx + a[1] * q - f.at[0]) < 1e-6 && Math.abs(cy + a[2] * q - f.at[1]) < 1e-6 && a[0] !== f.h * 10) { console.log('GBA height:', a[0] / 10, '->', f.h); a[0] = f.h * 10 }
	const g1 = gba.buildings.length
	const vehicle = vehicleTest()
	gba.buildings = gba.buildings.filter(a => {
		let x = 0, y = 0; const P = []
		for (let i = 1; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; P.push(m([cx + x * q, cy + y * q])) }
		return !vehicle(P, a[0] / 10) && !(a[0] < 100 && across(P)) // satellite houses: only low ones (taller ones there are over arches or the road is drawn off)
	})
	console.log('GBA vehicles and houses across main roads dropped:', g1 - gba.buildings.length)
	// satellite slivers against a glass tower (small, tall, within 10 m): a piece of the tower (a core, a
	// setback or roof plant) traced as its own house, drawn as a thin block of flats between the towers
	{
		const glassy = osm.buildings.filter(b => b.g || b.h >= 45).map(b => { const P = b.r.map(m); return { P, c: P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]) } })
		const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.min(Math.max(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0), 1) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) }
		const ringD = (A, B) => { let d = Infinity; for (const p of A) for (let i = 1; i < B.length; i++) d = Math.min(d, segD(p, B[i - 1], B[i])); return d }
		const g2 = gba.buildings.length
		gba.buildings = gba.buildings.filter(a => {
			if (a[0] < 150) return true // under 15 m
			let x = 0, y = 0; const P = []
			for (let i = 1; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; P.push(m([cx + x * q, cy + y * q])) }
			let ar = 0; for (let i = 1; i < P.length; i++) ar += P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1]
			if (Math.abs(ar / 2) > 150) return true
			const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0])
			return !glassy.some(t => Math.hypot(t.c[0] - c[0], t.c[1] - c[1]) < 150 && Math.min(ringD(P, t.P), ringD(t.P, P)) < 10)
		})
		console.log('GBA slivers against glass towers dropped:', g2 - gba.buildings.length)
	}
	fs.writeFileSync(gbaPath, JSON.stringify(gba))
	console.log('GBA houses dropped:', g0 - gba.buildings.length)
}

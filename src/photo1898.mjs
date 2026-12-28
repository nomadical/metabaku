// Stepping into an old photograph: the camera stands where the photographer did, with his lens, and the picture lies
// over the scene, to be faded into it. Only sums here, no three.js (scripts/test_photo1898.mjs).
// at: where he stood, lon and lat, read off the plan and fitted by eye; aim: what the picture is lined up on, and its column in the
// picture (aimX); f: focal length, in the picture's pixels, a guess that sets how far off he stood (the Maiden Tower's size gives only the two together); cx: the picture's
// middle column; horizon: the row of eye level (the lens was level: walls stand upright in it); eye: m over the ground, from the heads and feet of the people near and far
export const PHOTOS = [{
	id: 'naberezhnaya', img: './data/photos/naberezhnaya-1898.webp', w: 956, h: 566,
	at: [49.835964, 40.364025], aim: [49.83725, 40.36617], aimX: 502, f: 1055, cx: 478, horizon: 361, eye: 2.2,
	title: 'Alexandrovskaya embankment, 1898', by: 'A. Michon',
	source: 'https://commons.wikimedia.org/wiki/File:%D0%91%D0%B0%D0%BA%D1%83._%D0%90%D0%BB%D0%B5%D0%BA%D1%81%D0%B0%D0%BD%D0%B4%D1%80%D0%BE%D0%B2%D1%81%D0%BA%D0%B0%D1%8F_%D0%BD%D0%B0%D0%B1%D0%B5%D1%80%D0%B5%D0%B6%D0%BD%D0%B0%D1%8F.%D0%A4%D0%BE%D1%82%D0%BE%D0%B3%D1%80%D0%B0%D1%84_%D0%90.%D0%9C%D0%B8%D1%88%D0%BE%D0%BD_1898.JPG',
}]

// from, aim: [x, z] in the scene; W, H: the window, px. The camera looks level, so eye level is the window's middle row
// and the picture is set by its own horizon. Returns the look's direction [x, z], the vertical field of view (degrees)
// and the picture's box on the screen
export function fitPhoto(p, from, aim, W, H, margin = 12) {
	const s = Math.min((H / 2 - margin) / Math.max(p.horizon, p.h - p.horizon), (W / 2 - margin) / Math.max(p.cx, p.w - p.cx))
	const toAim = Math.atan2(aim[0] - from[0], -(aim[1] - from[1])) // bearing: 0 north (-z), clockwise
	const b = toAim - Math.atan2(p.aimX - p.cx, p.f)
	return { dir: [Math.sin(b), -Math.cos(b)], fov: 2 * Math.atan(H / 2 / (p.f * s)) * 180 / Math.PI, box: { left: W / 2 - p.cx * s, top: H / 2 - p.horizon * s, width: p.w * s, height: p.h * s } }
}

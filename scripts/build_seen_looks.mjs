#!/usr/bin/env node
// Writes src/seenLooks.mjs, the buildings drawn in the style and colour street photos show, from scripts/look_ledger.json
// (only what was seen with high confidence) and data/buildings.json. Run after a change to either:
//   node scripts/build_seen_looks.mjs          (write)
//   node scripts/build_seen_looks.mjs --check  (exit 1 if the file is out of date)
import fs from 'node:fs'
const here = f => new URL('../' + f, import.meta.url), J = f => JSON.parse(fs.readFileSync(here(f), 'utf8'))
const mid = r => { const n = r.length - 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += r[i][0] / n; y += r[i][1] / n } return x.toFixed(6) + ',' + y.toFixed(6) }
// the colours by eye, in the tones of palette.mjs (the scene's light is bluish and strong: they are darker and warmer than they look)
const COL = { 'light grey sand': [0.088, 0.22, 0.46], 'light grey': [0.085, 0.09, 0.46], 'light sand': [0.09, 0.32, 0.5], 'brown sand': [0.08, 0.36, 0.38], 'dark beige': [0.085, 0.28, 0.4], 'pale blue green': [0.48, 0.12, 0.44], 'cream yellow': [0.115, 0.4, 0.51], 'grey-beige': [0.085, 0.21, 0.42], 'grey-brown': [0.08, 0.15, 0.35], 'beige-pink': [0.062, 0.29, 0.45], 'pinkish brown': [0.045, 0.27, 0.38], 'dusty pink': [0.03, 0.26, 0.44], 'pale pink': [0.045, 0.24, 0.48], 'dark red': [0.02, 0.38, 0.29], 'red-brown': [0.03, 0.34, 0.33], 'dark blue': [0.58, 0.32, 0.24], beige: [0.092, 0.29, 0.45], sand: [0.088, 0.4, 0.44], ochre: [0.095, 0.48, 0.42], cream: [0.1, 0.33, 0.52], terracotta: [0.04, 0.42, 0.37], orange: [0.06, 0.46, 0.41], white: [0.09, 0.13, 0.53], pink: [0.03, 0.28, 0.46], blue: [0.57, 0.3, 0.3], black: [0.6, 0.1, 0.13], grey: [0.085, 0.08, 0.38], red: [0.02, 0.38, 0.33] }
const names = Object.keys(COL).sort((a, b) => b.length - a.length)
// the colour named first is the wall's; at the same place the longer name wins ("light grey sand", not "light grey")
const colour = s => { const hit = names.map(n => [s.indexOf(n), n]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0] || b[1].length - a[1].length)[0]; if (!hit) throw new Error('no colour for "' + s + '"'); return COL[hit[1]] }
const STYLES = ['glass', 'tower', 'soviet-high', 'soviet-low', 'soviet-office', 'stalin', 'old-stone', 'new-stone', 'civic-new', 'low']

const B = new Map(J('data/buildings.json').buildings.map(b => [mid(b.r), b])), seen = J('scripts/look_ledger.json').seen, rows = [], left = []
for (const [k, s] of Object.entries(seen)) {
	if (s.sure !== 'high') continue
	if (!STYLES.includes(s.style)) throw new Error('unknown style ' + s.style)
	const b = B.get(k)
	if (!b) { left.push(`${k}: not an OpenStreetMap building`); continue }
	if (b.oc || b.ph || b.wc || b.g || b.k === 9) { left.push(`${k}: has a look of its own already`); continue }
	rows.push(`\t'${b.r[0].join()},${b.h}': ['${s.style}', ${colour(s.col).join(', ')}],`)
}
const text = `// Written by scripts/build_seen_looks.mjs from scripts/look_ledger.json: do not edit. Buildings drawn as street photos show them
// (Mapillary, mostly of 2015, and Google panoramas, looked at and not copied): style, and the wall's colour by eye (HSL).
// By the outline's first corner and the height, as in stoneStyle.mjs. No three.js here.
const LOOKS = {
${rows.sort().join('\n')}
}
export const seenCount = Object.keys(LOOKS).length
const STONE = { stalin: 13, 'new-stone': 14 }
// Marks a building with what was seen, before its style is chosen: lc its colour (palette.mjs), ls its stone style or 0 for
// none (stoneStyle.mjs), g and k its class. Heights stay as they are. Returns the style's name, or nothing.
export function seenLook(b) {
	const v = LOOKS[b.r[0].join() + ',' + b.h]
	if (!v) return
	const [style, ...lc] = v
	b.lc = lc; b.ls = STONE[style] || 0
	if (style === 'glass') b.g = 1
	else if (style === 'tower' || style === 'soviet-high' || style === 'soviet-low') b.k = 1
	else if (style === 'old-stone') b.k = 8
	else if (style === 'civic-new') b.k = 4
	else if (style === 'soviet-office') b.k = b.h < 45 ? 2 : 4 // commercial ones of 45 m and more are drawn as glass
	else if (STONE[style] && b.k === 8) b.k = 0
	return style
}
`
if (process.argv.includes('--check')) { if (fs.readFileSync(here('src/seenLooks.mjs'), 'utf8') !== text) { console.log('stale: src/seenLooks.mjs'); process.exit(1) } console.log('src/seenLooks.mjs is up to date') }
else { fs.writeFileSync(here('src/seenLooks.mjs'), text); console.log(`${rows.length} buildings written; left out:\n  ${left.join('\n  ')}`) }

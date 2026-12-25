#!/usr/bin/env node
// build_metro_ridership.mjs — how many people go into each metro station on a day -> data/metro_ridership.json
//
// "Metro stansiyaları üzrə gündəlik sərnişin gedişlərinin sayı" (opendata.az, "Bakı Metropoliteni" QSC, CC BY):
// one row per station and day, the passes through the entry turnstiles (no exits, no hours). Two files, a year
// each, with the stations spelt differently in each: NAMES below leads both spellings to the names of
// data/metro.json. A spelling it does not know stops the build.
// Out: { stations: { name: [Mon, Tue, ... Sun] } }, the mean entries on that day of the week.
//
//   for i in 0 1; do curl -sL -o raw/metro_passengers_$i.csv "$(curl -s 'https://admin.opendata.az/api/3/action/package_show?id=stansiyalar-uzre-gundelik-sernisin-gedislerinin-sayi' | node -pe "JSON.parse(fs.readFileSync(0)).result.resources[$i].url")"; done
//   node scripts/build_metro_ridership.mjs raw/metro_passengers_0.csv raw/metro_passengers_1.csv
import fs from 'node:fs'

const files = process.argv.slice(2)
if (!files.length) { console.error('usage: build_metro_ridership.mjs <passengers.csv>...'); process.exit(2) }

// the station in data/metro.json <- as the files spell it
const NAMES = {
	'20 Yanvar': ['20 Yanvar'],
	'28 May': ['28 May', '28-May'],
	'8 Noyabr': ['8 Noyabr'],
	'Ahmadli': ['Əhmədli', 'Akhmedli'],
	'Avtovağzal': ['Avtovağzal', 'Avtovaghzal'],
	'Azadlıq prospekti': ['Azadlıq prospekti', 'Azadlig Prospekti'],
	'Bakmil': ['Bakmil'],
	'Darnagul': ['Dərnəgül', 'Darnagul'],
	'Elmler Akademiyasi': ['Elmlər Akademiyası', 'Elmlar Akademiyasi'],
	'Ganjlik': ['Gənclik', 'Ganjlik'],
	'Gara Garayev': ['Qara Qarayev', 'Gara Garayev'],
	'Halglar Dostlugu': ['Xalqlar Dostluğu', 'Khalglar Dostlughu'],
	'Hazi Aslanov': ['Həzi Aslanov', 'Hazi Aslanov'],
	'Icherisheher': ['İçərişəhər', 'Icherisheher'],
	'Inshaatchilar': ['İnşaatçılar', 'Inshaatchilar'],
	'Jafar Jabbarly': ['Cəfər Cabbarlı', 'Jafar Jabbarli'],
	'Koroglu': ['Koroglu', 'Koroghlu', 'Koroğlu'],
	// the second hall, on the other line, is the same stop in data/metro.json
	'Memar Ajami': ['Memar Əcəmi', 'Memar Ajami', 'Memar Əcəmi-2', 'Memar Ajami 2'],
	'Nariman Narimanov': ['Nəriman Nərimanov', 'Nariman Narimanov'],
	'Nasimi': ['Nəsimi', 'Nasimi'],
	'Neftchilar': ['Neftçilər', 'Neftchilar'],
	'Nizami': ['Nizami'],
	'Sahil': ['Sahil'],
	'Shah Ismail Khatai': ['Xətai', 'Khatai'],
	'Ulduz': ['Ulduz'],
	// open, but not on the lines of data/metro.json: counted, not written
	'': ['Xocəsən', 'Khocasen'],
}
const stationOf = new Map(Object.entries(NAMES).flatMap(([to, from]) => from.map(f => [f, to])))
const metro = JSON.parse(fs.readFileSync(new URL('../data/metro.json', import.meta.url), 'utf8'))
const known = new Set(metro.lines.flatMap(l => l.stops.map(s => s.name)))
for (const to of Object.keys(NAMES)) if (to && !known.has(to)) { console.error(`NAMES leads to "${to}", which data/metro.json does not have`); process.exit(1) }

// a row: date;station;count or "date",station,count — the date as 2025-01-01 00:00:00,000 (its comma inside quotes)
const days = new Map() // station -> Map(date -> entries)
let first = '9', last = '0', left = 0
for (const f of files) {
	const text = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''), rows = text.split(/\r?\n/).slice(1).filter(Boolean)
	for (const row of rows) {
		const m = row.match(/^"?(\d{4}-\d\d-\d\d)[^;"]*"?[;,]"?([^";,]+)"?[;,](\d+)\s*$/)
		if (!m) { console.error(`${f}: cannot read "${row}"`); process.exit(1) }
		const [, date, name, n] = m, to = stationOf.get(name.trim())
		if (to === undefined) { console.error(`${f}: station "${name}" is not in NAMES`); process.exit(1) }
		if (date < first) first = date
		if (date > last) last = date
		if (!to) { left += +n; continue }
		if (!days.has(to)) days.set(to, new Map())
		days.get(to).set(date, (days.get(to).get(date) || 0) + +n)
	}
}

const stations = {}
let total = 0
for (const name of [...days.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
	const sum = Array(7).fill(0), n = Array(7).fill(0)
	for (const [date, v] of days.get(name)) { const d = (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7; sum[d] += v; n[d]++; total += v }
	stations[name] = sum.map((s, i) => Math.round(s / Math.max(n[i], 1)))
}
const missing = [...known].filter(k => !stations[k])
if (missing.length) { console.error(`no rows for ${missing.join(', ')}`); process.exit(1) }

const out = new URL('../data/metro_ridership.json', import.meta.url)
fs.writeFileSync(out, JSON.stringify({
	source: '"Bakı Metropoliteni" QSC, "Metro stansiyaları üzrə gündəlik sərnişin gedişlərinin sayı" (opendata.az), CC BY',
	note: 'Mean passes through the entry turnstiles on each day of the week, Monday first. Entries only; no hours.',
	from: first, to: last,
	stations,
}))
const busy = Object.entries(stations).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b) / 7)]).sort((a, b) => b[1] - a[1])
console.log(`${Object.keys(stations).length} stations, ${first} to ${last}, ${(total / 1e6).toFixed(1)} million entries (${(left / 1e6).toFixed(1)} million more at stations not on the map) -> data/metro_ridership.json`)
console.log(`busiest ${busy.slice(0, 3).map(b => `${b[0]} ${b[1]}`).join(', ')}; quietest ${busy.slice(-2).map(b => `${b[0]} ${b[1]}`).join(', ')} a day`)

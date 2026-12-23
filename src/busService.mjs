// When the buses run and how often: each route's headway at the busiest hour, its first and last departure, and the
// share of that timetable that runs at each hour of Baku's day.
// The route data has no timetables (OSM's relations carry no interval or opening_hours here, nor does the local
// file), so these are estimates from what a route is: its number's range, its carrier. A route that does say
// (`headwayMin`: minutes at the peak; `service`: [first, last] departure in hours, last < first for past midnight)
// is taken at its word. The one published timetable used: the H1 airport express runs round the clock, every
// 20 minutes by day and 45 at night (airport.az).
// busSim.mjs departs a trip every headway and asks keepTrip for each: no three.js, no state, the same for everyone.
const BAKU_UTC = 4 * 3600 // no daylight saving
const hash01 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296 }

// share of the peak timetable that runs, by hour: both rush hours full, two thirds at midday, thinning through the
// evening; the night's value only matters to routes that run then
const SHARE = [0.44, 0.44, 0.44, 0.44, 0.44, 0.44, 0.55, 0.9, 1, 0.9, 0.7, 0.65, 0.65, 0.65, 0.65, 0.7, 0.85, 1, 1, 0.85, 0.65, 0.5, 0.42, 0.4]
export function shareAt(hour) {
	const h = ((hour % 24) + 24) % 24, i = Math.floor(h), f = h - i
	return SHARE[i] + (SHARE[(i + 1) % 24] - SHARE[i]) * f
}

// what kind of route a number is: 0 express and airport, 1 city, 2 outer districts, 3 the settlements of Absheron
export function routeKind(number) {
	const s = String(number), n = parseInt(s, 10)
	if (!(n > 0)) return 0 // H1, E1, M1...
	return n < 100 ? 1 : n < 400 ? 2 : 3
}

function estimate(route) {
	const number = String(route.number), kind = routeKind(number), own = hash01(number + '/h')
	if (number === 'H1') return { headway: 20, first: 0, last: 24 } // airport.az: round the clock
	const bakuBus = /bakubus/i.test(route.carrier || '')
	// minutes at the peak: the city's own fleet runs its trunk routes closest together
	const base = [10, bakuBus ? 7 : 9, 12, 18][kind]
	const headway = Math.max(4, Math.round(base * (0.8 + 0.5 * own)))
	// the first bus about six; the last from the terminus later in town than out to the settlements
	const first = 6 + (hash01(number + '/f') - 0.5) / 3
	const last = [23.5, 23, 22, 21.5][kind] + hash01(number + '/l')
	return { headway, first, last: last % 24 }
}

// the route's timetable, worked out once: { headway (min at the peak), first, last (hours), offset }
export function serviceOf(route) {
	if (route._service) return route._service
	const e = estimate(route)
	if (route.headwayMin > 0) e.headway = route.headwayMin
	if (Array.isArray(route.service) && route.service.length === 2) { e.first = route.service[0] % 24; e.last = route.service[1] % 24 }
	e.always = e.first === e.last || (e.first === 0 && e.last === 24)
	e.offset = Math.floor(hash01(String(route.number) + '/o') * 1000)
	return route._service = e
}
export const headwayOf = route => serviceOf(route).headway

// does a departure at this hour of the day fall within the route's service
export function inService(route, hour) {
	const s = serviceOf(route)
	if (s.always) return true
	return s.first <= s.last ? hour >= s.first && hour <= s.last : hour >= s.first || hour <= s.last
}

// the share added up from midnight to an hour of the day (hours of full timetable), and over a whole day
const CUM = [0]
for (let i = 0; i < 24; i++) CUM.push(CUM[i] + (SHARE[i] + SHARE[(i + 1) % 24]) / 2)
const DAY = CUM[24]
const cumAt = hour => { const i = Math.min(23, Math.floor(hour)), f = hour - i; return CUM[i] + SHARE[i] * f + (SHARE[(i + 1) % 24] - SHARE[i]) * f * f / 2 }
// how many departures the route has made by a moment (Baku seconds since 1970), at its share of the peak timetable
const madeBy = (s, t) => (Math.floor(t / 86400) * DAY + cumAt((t % 86400) / 3600)) * 60 / s.headway + s.offset / 1000

// busSim's keep(route, departure in epoch seconds, k): does trip k run. Within the service hours, the share of the
// peak timetable's departures that the hour asks for, spread evenly: a slot runs when the count of departures due
// by then has passed a whole number since the slot before. Not a random pick, so the gaps stay regular (9, 9, 18
// minutes on a 9-minute route at two thirds), also while the share is changing.
export function keepTrip(route, depSec) {
	const s = serviceOf(route), t = depSec + BAKU_UTC
	if (!inService(route, (((t % 86400) + 86400) % 86400) / 3600)) return false
	return Math.floor(madeBy(s, t)) !== Math.floor(madeBy(s, t - s.headway * 60))
}

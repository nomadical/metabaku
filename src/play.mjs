// The bodies one can have besides one's own: at the wheel (drive.mjs), a pigeon (bird.mjs), a cat (cat.mjs). This keeps the
// hands they share (keys, mouse, thumb), the line of text at the bottom, getting in and out of cars, and the jobs (jobs.mjs).
// cinematic.mjs switches between them like any other camera mode.
import * as THREE from 'three'
import { createDrive } from './drive.mjs?v=1'
import { createBird } from './bird.mjs?v=1'
import { createCat } from './cat.mjs?v=1'
import { createJobs } from './jobs.mjs?v=1'

const HELP = {
	drive: '<b>click to take the wheel</b><br>WASD or arrows drive · Space handbrake · mouse looks<br>C view · H horn · J job · B back on the road · E get out',
	bird: '<b>click to fly</b><br>mouse or A/D bank · W/S down and up · Space beat · Shift dive<br>come down slowly to land · J rings · E coo',
	cat: '<b>click to be a cat</b><br>WASD move · mouse looks · Shift run · Space leap and climb<br>C creep · J supper · E miaow',
}

// env: { night(), wet(), starts(x, z), paved(x, z) }
export function createPlay({ scene, camera, canvas, world, walk, ground, sound, toast, onMode, onHelp, proj, places, oldCity, env }) {
	// the panels come back with the help, whenever the mouse is let go
	const help = html => { onHelp(html); document.body.classList.toggle('playing', !!mode && !html) }
	const keys = new Set(), stick = { x: 0, y: 0 }, moved = { x: 0, y: 0 }
	let mode = null, locked = false, drag = false, touch = false, pending = null, leaving = null, big = '', small = ''
	const input = {
		stick, has: c => keys.has(c), axis: (a, b) => keys.has(a) || keys.has(b) ? 1 : 0,
		mouse() { const m = { x: moved.x, y: moved.y }; moved.x = moved.y = 0; return m },
	}
	const status = { set(a, b) { big = a; small = b }, blow: v => jobs.blow(v) }
	const jobs = createJobs({ scene, world, ground, proj, places, oldCity, walk, sound, toast })
	const kit = { scene, camera, world, walk, ground, input, sound, toast, status, env }, make = { drive: createDrive, bird: createBird, cat: createCat }, bodies = {}
	const body = m => bodies[m] ??= make[m](kit)
	const el = document.createElement('div')
	el.id = 'play'; el.hidden = true
	el.innerHTML = '<div class="job" hidden><i></i><span></span><small></small></div><div class="dial"><b></b><small></small></div>'
	document.body.append(el)
	const [elJob, elDial] = el.children, [arrow, line, far] = elJob.children, [num, note] = elDial.children
	const prompt = document.createElement('div'); prompt.id = 'prompt'; prompt.hidden = true; document.body.append(prompt)

	canvas.addEventListener('click', () => {
		if (!mode || locked || touch) return
		const fall = () => { drag = true; help(null) }
		try { const r = canvas.requestPointerLock(); if (r?.catch) r.catch(fall) } catch { fall() }
	})
	document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (mode && !drag) { help(locked ? null : HELP[mode]); if (!locked) keys.clear() } })
	document.addEventListener('mousemove', e => { if (!mode || (!locked && !(drag && e.buttons))) return; moved.x += e.movementX * 0.0022; moved.y += e.movementY * 0.0022 })
	const typing = e => e.target.closest?.('input, select, textarea') || e.metaKey || e.altKey
	addEventListener('keydown', e => {
		if (typing(e)) return
		if (!mode) {
			if (e.code === 'KeyE' && !e.repeat && !prompt.hidden && near) { pending = { by: near }; onMode('drive') }
			return
		}
		if (/^(Key[WASDCE]|Arrow|Space|Shift|Control)/.test(e.code)) { keys.add(e.code); e.preventDefault() }
		if (e.repeat) return
		if (e.code === 'KeyJ') { jobs.begin(mode, body(mode).at); return }
		if (e.code === 'KeyE' && mode === 'drive') { if (body('drive').at.speed > 4) toast('slow down first'); else { leaving = body('drive').door(); onMode('walk') } return }
		body(mode).key(e.code)
	})
	addEventListener('keyup', e => keys.delete(e.code))
	addEventListener('blur', () => keys.clear())

	let near = null, look = 0
	const dir = new THREE.Vector3()
	return {
		has: m => m in make, jobs, get mode() { return mode }, get at() { return mode ? body(mode).at : null }, body,
		enter(m, from) {
			mode = m; keys.clear(); moved.x = moved.y = 0; prompt.hidden = true
			body(m).enter({ ...from, by: m === 'drive' ? pending?.by : null }); pending = null
			el.hidden = false; el.dataset.mode = m; 
			help(locked || touch ? null : HELP[m])
		},
		exit() { jobs.stop(); body(mode).exit(); mode = null; keys.clear(); el.hidden = true; help(null); drag = false; if (locked && !leaving) document.exitPointerLock() },
		// on foot again: beside the car one got out of
		stepOut(m) { if (m === 'walk' && leaving) walk.place(leaving.x, leaving.y, leaving.z, leaving.yaw); leaving = null },
		ahead: v => body(mode).ahead(v),
		update(dt) {
			dt = Math.min(dt, 0.05)
			body(mode).update(dt)
			camera.getWorldDirection(dir)
			const j = jobs.update(dt, mode, body(mode).at, Math.atan2(dir.x, -dir.z))
			if (num.textContent !== big) num.textContent = big
			if (note.textContent !== small) note.textContent = small
			elJob.hidden = !j.line; if (j.line !== line.textContent) line.textContent = j.line
			arrow.hidden = j.arrow === null; if (j.arrow !== null) { arrow.style.transform = `rotate(${j.arrow.toFixed(2)}rad)`; if (far.textContent !== j.far) far.textContent = j.far } else if (far.textContent) far.textContent = ''
		},
		// on foot: is there a car to get into?
		foot(dt, on) {
			if (!on) { near = null; if (!prompt.hidden) prompt.hidden = true; return }
			if ((look -= dt) > 0) return
			look = 0.2; const p = walk.at; near = world().carBy(p.x, p.z, p.y + 0.3, 1.6)
			prompt.hidden = !near; if (near && !prompt.innerHTML) prompt.innerHTML = '<kbd>E</kbd> drive'
		},
		// touchPad.mjs, as walk.mjs has them
		setTouch(on) { touch = on; stick.x = stick.y = 0; keys.clear(); if (mode && on) help(null) }, stick(x, y) { stick.x = x; stick.y = y }, look(dx, dy) { moved.x += dx; moved.y += dy }, press(c, on) { if (on && mode) keys.add(c); else keys.delete(c) },
		get player() { return mode === 'drive' ? body('drive').at : null }, get bus() { return mode === 'drive' ? body('drive').bus : null },
	}
}

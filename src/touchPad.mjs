// Walk and fly by touch (walk.mjs has the body): the left half of the picture is a stick that starts wherever the
// thumb lands, the right half looks around, and the few keys that matter are buttons at the bottom right.

export const STICK_R = 56 // px from the stick's middle to full speed
export const LOOK = 0.0055 // radians per px: half a phone's width turns you about a quarter round
const DEAD = 0.14, LEAST = 0.22 // a resting thumb doesn't creep; past it, never slower than friction lets you go (walk.mjs)

// how far the thumb is from where it landed (px, y down) -> the stick: x right, y forward, length 0..1
export function stickAt(dx, dy, R = STICK_R) {
	const d = Math.hypot(dx, dy) / R
	if (d < DEAD) return { x: 0, y: 0 }
	const m = LEAST + (1 - LEAST) * Math.min(1, (d - DEAD) / (1 - DEAD))
	return { x: dx / (d * R) * m, y: -dy / (d * R) * m }
}

// `walk` from createWalk; onMode('walk' | 'fly' | 'free') for the buttons; onStart() when the pad comes up on entering;
// coarse: a touch screen is the main pointer, so the pad is there from the start, else from the first touch
export function createTouchPad({ canvas, walk, onMode, onStart, coarse }) {
	const el = document.createElement('div')
	el.id = 'pad'; el.hidden = true
	el.innerHTML = `<div class="stick"><i></i></div>
		<div class="top"><button data-do="free">map</button><button data-do="fly">fly</button><button data-do="walk">land</button></div>
		<div class="keys"><button data-do="fast" aria-pressed="false">fast</button><button data-key="KeyQ">down</button><button data-key="KeyE">up</button><button data-key="Space">jump</button></div>`
	document.body.append(el)
	const base = el.querySelector('.stick'), knob = base.firstElementChild, fast = el.querySelector('[data-do="fast"]')
	let mode = 'free', stick = null, look = null // stick, look: the touches that hold them

	function drop() {
		stick = look = null
		walk.stick(0, 0)
		for (const b of el.querySelectorAll('[data-key]')) letGo(b)
		base.classList.remove('held'); base.style.left = base.style.top = knob.style.transform = ''
	}
	const letGo = b => { b.classList.remove('held'); walk.press(b.dataset.key, false) }
	function setFast(on) { fast.setAttribute('aria-pressed', String(on)); walk.press('ShiftLeft', on) }
	function show(on) {
		const was = !el.hidden
		if (!on && !was) return
		drop(); setFast(false)
		el.hidden = !on
		document.body.classList.toggle('padded', on)
		walk.setTouch(on)
		if (on && !was) onStart?.()
	}
	// the camera's mode changed
	function setMode(m) {
		mode = m
		el.dataset.mode = m
		el.dataset.body = String(['walk', 'fly', 'drive', 'bird', 'cat'].includes(m))
		const first = m === 'walk' || m === 'fly' || m === 'drive' || m === 'bird' || m === 'cat'
		show(first && (coarse || !el.hidden))
	}

	canvas.addEventListener('pointerdown', e => {
		if (el.dataset.body !== 'true') return
		if (e.pointerType === 'mouse') { show(false); return } // back to the mouse and keys
		if (el.hidden) show(true)
		const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
		if (x < r.width / 2 && !stick) {
			stick = { id: e.pointerId, x: e.clientX, y: e.clientY }
			base.style.left = x + 'px'; base.style.top = y + 'px'; base.classList.add('held')
		} else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }
		else return
		try { canvas.setPointerCapture(e.pointerId) } catch { /* the touch is already over */ }
	})
	canvas.addEventListener('pointermove', e => {
		if (e.pointerId === stick?.id) {
			const dx = e.clientX - stick.x, dy = e.clientY - stick.y, k = Math.min(1, STICK_R / (Math.hypot(dx, dy) || 1)), s = stickAt(dx, dy)
			walk.stick(s.x, s.y)
			knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`
		} else if (e.pointerId === look?.id) {
			walk.look((e.clientX - look.x) * LOOK, (e.clientY - look.y) * LOOK)
			look.x = e.clientX; look.y = e.clientY
		}
	})
	// iOS: no magnifier, selection or double-tap zoom under a thumb held on the picture; the pointer events still come
	canvas.addEventListener('touchstart', e => { if (!el.hidden && e.cancelable) e.preventDefault() }, { passive: false })
	const up = e => {
		if (e.pointerId === stick?.id) {
			stick = null; walk.stick(0, 0)
			base.classList.remove('held'); base.style.left = base.style.top = knob.style.transform = ''
		} else if (e.pointerId === look?.id) look = null
	}
	canvas.addEventListener('pointerup', up)
	canvas.addEventListener('pointercancel', up)

	for (const b of el.querySelectorAll('[data-key]')) {
		b.addEventListener('pointerdown', e => { b.classList.add('held'); walk.press(b.dataset.key, true); try { b.setPointerCapture(e.pointerId) } catch { /* over already */ } })
		for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => letGo(b))
	}
	for (const b of el.querySelectorAll('[data-do]')) b.addEventListener('click', () => {
		if (b === fast) setFast(fast.getAttribute('aria-pressed') !== 'true')
		else onMode(b.dataset.do)
	})
	el.addEventListener('contextmenu', e => e.preventDefault()) // a long press
	// a call, another app: no touch may stay down
	addEventListener('blur', () => { if (!el.hidden) drop() })
	document.addEventListener('visibilitychange', () => { if (document.hidden && !el.hidden) drop() })
	return { setMode }
}

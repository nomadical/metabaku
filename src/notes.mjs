// Map notes: pin a remark to a spot (P, or the ✎ button). Each keeps the spot, the view, the map's time and a
// picture, stays in this browser (IndexedDB), and can be copied as text or downloaded with the pictures, to
// hand over as a list of things to fix. Nothing is sent anywhere.
import { notesText, pictureName, viewHash, zip } from './notesCore.mjs?v=1'

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }

function openStore() {
	const db = new Promise((ok, no) => {
		const r = indexedDB.open('metabaku-notes', 1)
		r.onupgradeneeded = () => r.result.createObjectStore('notes', { keyPath: 'n' })
		r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
	})
	db.catch(() => {}) // reported by whoever uses it
	const run = async (mode, f) => {
		const tx = (await db).transaction('notes', mode), r = f(tx.objectStore('notes'))
		return new Promise((ok, no) => { tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error) })
	}
	return { all: () => run('readonly', s => s.getAll()), put: n => run('readwrite', s => s.put(n)), remove: n => run('readwrite', s => s.delete(n)) }
}

// look(x, y): the spot under a screen point, or null for the sky -> { at, up, view, mode, weather, what, picture: Promise<Blob> }
// pin(note, element): puts the note's pin on the map, returns what takes it off
// show(view): moves the camera to a view; arm(on): the next click on the map places a note
export function createNotes({ panel, editor, button, look, pin, show, toast, onArm, onOpen }) {
	const notes = new Map(), pins = new Map(), urls = new Map()
	let store = null, armed = false, draft = null, turn = 0
	const base = () => location.origin + location.pathname + location.search
	const save = p => p.catch(() => toast('This browser did not save the note: copy or download it before you leave'))

	// --- the editor ---
	const what = el('p', { className: 'what' }), text = el('textarea', { rows: 3, maxLength: 4000, placeholder: 'what should change here?' })
	text.setAttribute('aria-label', 'note')
	const ok = el('button', { textContent: 'save', className: 'main', onclick: () => finish() }), no = el('button', { textContent: 'cancel', onclick: () => close() })
	const head = el('h2')
	editor.append(head, what, text, el('div', { className: 'acts' }, ok, no))
	// typing must not drive the map; Escape and Ctrl/Cmd + Enter end it
	for (const k of ['keydown', 'keyup']) editor.addEventListener(k, e => {
		e.stopPropagation()
		if (k !== 'keydown' || e.isComposing) return
		if (e.key === 'Escape') close()
		if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); finish() }
	})
	function edit(n) {
		arm(false)
		draft = n
		head.textContent = 'Note ' + n.n
		what.textContent = n.what || ''
		text.value = n.text
		editor.hidden = false
		text.focus()
	}
	function close() { draft = null; turn++; editor.hidden = true; text.blur() }
	async function finish() {
		const n = draft, t = text.value.trim(), my = ++turn
		if (!n) return
		if (!t) { text.focus(); return }
		const fresh = !notes.has(n.n)
		if (n.picture instanceof Promise) { const b = await n.picture.catch(() => null); if (my !== turn) return; n.picture = b }
		n.text = t
		notes.set(n.n, n)
		close()
		if (fresh) place(n)
		list()
		await save(store.put(n))
		if (fresh) toast(`Note ${n.n} saved in this browser`)
	}

	// --- placing ---
	function arm(on) { if (on === armed) return; armed = on; onArm(on) }
	function placeAt(x, y) {
		const s = look(x, y)
		if (!s) { toast('Only sky there: pick a spot on the city'); return }
		const n = Math.max(0, ...notes.keys()) + 1
		edit({ n, text: '', made: Date.now(), ...s })
	}
	function place(n) {
		const b = el('button', { className: 'notePin', textContent: n.n, title: n.text, onclick: () => edit(notes.get(n.n)) })
		b.setAttribute('aria-label', `note ${n.n}`)
		pins.set(n.n, { b, off: pin(n, b) })
	}

	// --- the list ---
	const rows = el('ol'), empty = el('p', { textContent: 'No notes yet. Pin one, click a spot in the city, and write what should change there.' })
	const add = el('button', { className: 'main', textContent: 'pin a note', title: 'P', onclick: () => arm(true) })
	const copy = el('button', { textContent: 'copy as text' }), load = el('button', { textContent: 'download with pictures' })
	const out = el('div', { className: 'acts' }, copy, load)
	const shut = el('button', { textContent: '×', title: 'close', onclick: () => open(false) }); shut.setAttribute('aria-label', 'close notes')
	panel.append(el('div', { className: 'head' }, el('h2', { textContent: 'Map notes' }), shut), el('p', { textContent: 'Kept in this browser only.' }), el('div', { className: 'acts' }, add), empty, rows, out)
	const sorted = () => [...notes.values()].sort((a, b) => a.n - b.n)
	const saidOn = (b, said) => { const was = b.dataset.was ??= b.textContent; b.textContent = said; setTimeout(() => { b.textContent = was }, 1500) }
	const copyText = async (b, t) => { try { await navigator.clipboard.writeText(t); saidOn(b, 'copied') } catch { saidOn(b, 'copy failed') } }
	copy.onclick = () => copyText(copy, notesText(sorted(), base()))
	load.onclick = async () => {
		const all = sorted(), files = [{ name: 'notes.md', data: new TextEncoder().encode(notesText(all, base(), true)) }]
		for (const n of all) if (n.picture) files.push({ name: pictureName(n), data: new Uint8Array(await n.picture.arrayBuffer()) })
		const url = URL.createObjectURL(new Blob([zip(files)], { type: 'application/zip' }))
		el('a', { href: url, download: 'metabaku-notes.zip' }).click()
		setTimeout(() => URL.revokeObjectURL(url), 60000)
	}
	function remove(n) {
		notes.delete(n.n)
		pins.get(n.n)?.off(); pins.delete(n.n)
		if (urls.has(n.n)) { URL.revokeObjectURL(urls.get(n.n)); urls.delete(n.n) }
		if (draft === n) close()
		list()
		store.remove(n.n).catch(() => toast('This browser did not delete the note: it will be back on the next visit'))
	}
	function list() {
		rows.replaceChildren(...sorted().map(n => {
			if (n.picture && !urls.has(n.n)) urls.set(n.n, URL.createObjectURL(n.picture))
			const link = el('button', { textContent: 'copy link' }), del = el('button', { textContent: 'delete' })
			link.onclick = () => copyText(link, base() + viewHash(n.view))
			del.onclick = () => { if (del.dataset.sure) return remove(n); del.dataset.sure = 1; del.textContent = 'sure?'; setTimeout(() => { delete del.dataset.sure; del.textContent = 'delete' }, 3000) }
			const go = el('button', { className: 'go', title: 'show this view', onclick: () => show(n.view) }, ...(n.picture ? [el('img', { src: urls.get(n.n), alt: '' })] : []), el('span', { textContent: `${n.n}. ${n.text}` }))
			return el('li', {}, go, el('div', { className: 'acts' }, el('button', { textContent: 'edit', onclick: () => edit(n) }), link, del))
		}))
		for (const [k, p] of pins) p.b.title = notes.get(k).text
		empty.hidden = notes.size > 0; out.hidden = !notes.size
	}
	function open(on = panel.hidden) { panel.hidden = !on; button.setAttribute('aria-pressed', String(on)); onOpen(on) }
	button.addEventListener('click', () => open())

	store = openStore()
	const ready = store.all().then(all => { for (const n of all) if (!notes.has(n.n)) { notes.set(n.n, n); place(n) } }, () => {}).then(list)
	return { arm, placeAt, open, ready, get armed() { return armed }, get editing() { return !!draft }, get notes() { return sorted() } }
}

/* copy links, choosing references, and the PDF order. Loaded before site.js, which hands over its tools */
window.Order = kit => {
'use strict';
const { $, $$, el, say, clamp } = kit, NS = 'http://www.w3.org/2000/svg', KEY = 'my-references', MAX = 20;
const HOME = window.PREVIEW ? 'https://mohamedyousefvx.github.io/' : location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
const link = p => `${HOME}v/${encodeURIComponent(p.id)}/`, ar = v => /[\u0600-\u06ff]/.test(v), all = () => kit.data().projects.filter(p => p.status !== 'draft'), find = id => all().find(p => p.id === id);
const ICON = { copy: 'M9.500 14.500l5-5M8 11l-2 2a3.500 3.500 0 0 0 5 5l2-2M16 13l2-2a3.500 3.500 0 0 0-5-5l-2 2', add: 'M12 5.500v13M5.500 12h13', done: 'M5.500 12.500l4.300 4.300L18.500 8' };
const icon = k => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', true); p.setAttribute('d', ICON[k]); s.append(p); return s; };
let picks = []; try { picks = JSON.parse(localStorage.getItem(KEY)) || []; } catch {} if (!Array.isArray(picks)) picks = [];
/* a video is chosen once, in every folder that shows it, also if it was added to the website twice */
const same = (a, b) => a === b || (!!kit.data() && (find(a)?.youtube || a) === (find(b)?.youtube || b));
const has = id => picks.some(x => same(x.id, id)), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch {} };

/* ---------- small message ---------- */
let tt; const toast = (m, act, fn) => { let t = $('.note2'); if (!t) { t = el('p', 'note2'); t.setAttribute('role', 'status'); } const top = [...$$('dialog')].filter(d => d.open).at(-1) || document.body; top.append(t); t.textContent = m; if (act) { const b = el('button', '', act); b.type = 'button'; b.addEventListener('click', () => { t.classList.remove('in'); fn(); }); t.append(b); } t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('in'), act ? 6000 : 2800); };
function clear() { const was = picks; picks = []; keep(); sync(); if ($('#order').open) $('#order').close(); toast(say('or.cleared'), say('or.undo'), () => { picks = was; keep(); sync(); }); }
async function copy(p) {
  const u = link(p); let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch { const i = el('textarea'); i.value = u; i.style.cssText = 'position:fixed;opacity:0'; ([...$$('dialog')].filter(d => d.open).at(-1) || document.body).append(i); i.select(); try { ok = document.execCommand('copy'); } catch {} i.remove(); }
  toast(ok ? say('or.copied') + (window.PREVIEW ? '. It works once the website is online.' : '') : u);
}

/* ---------- the two buttons on every video ---------- */
function acts(p, wide) {
  const a = el('div', wide ? 'pacts' : 'acts'), c = el('button', 'act'), k = el('button', 'act pick'); c.type = k.type = 'button'; c.append(icon('copy')); k.dataset.id = p.id; if (wide) c.append(el('span', '', say('or.copy'))); else { c.setAttribute('aria-label', `${say('or.copy')}: ${p.title}`); c.title = say('or.copy'); }
  c.addEventListener('click', () => copy(p)); k.addEventListener('click', () => toggle(p, k)); a.append(c, k); mark(k, wide); return a;
}
function mark(k, wide = k.parentNode?.classList.contains('pacts')) { const on = has(k.dataset.id), l = say(on ? 'or.added' : 'or.add'); k.setAttribute('aria-pressed', on); k.replaceChildren(icon(on ? 'done' : 'add')); if (wide) k.append(el('span', '', l)); else { k.append(el('span', 'lg', l), el('span', 'sm', on ? l : say('or.adds'))); k.setAttribute('aria-label', l); } }
function toggle(p, k) {
  if (has(p.id)) picks = picks.filter(x => !same(x.id, p.id)); else { if (picks.length >= MAX) return toast(`You can choose up to ${MAX} videos.`); picks.push({ id: p.id, note: '' }); }
  keep(); sync(); const card = k.closest('.cell')?.querySelector('.card'); if (has(p.id) && card && !kit.calm()) kit.genie({ bmp: kit.shot(card), back: true, up: true, from: () => { const r = tray.getBoundingClientRect(); return { x: r.left + 46, y: r.top + r.height * .5, w: 40 }; }, to: () => card.getBoundingClientRect(), ms: 640, done: () => { tray.animate([{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); } });
}
/* the buttons are part of the picture that flies, so they never pop in after it lands */
const paths = Object.fromEntries(Object.entries(ICON).map(([k, d]) => [k, new Path2D(d)]));
const ink = (c, a, ox, oy) => $$('.act', a).forEach((b, i) => {
  const r = b.getBoundingClientRect(), on = b.getAttribute('aria-pressed') === 'true', v = $('svg', b).getBoundingClientRect(), s = v.width / 24, x = r.left - ox, y = r.top - oy, t = [...$$('span', b)].find(e => e.offsetWidth);
  c.beginPath(); c.roundRect(x, y, r.width, r.height, r.height / 2); c.fillStyle = on ? '#FEE08D' : i ? 'rgba(9,38,46,.74)' : 'rgba(9,38,46,.62)'; c.fill(); c.save(); c.translate(v.left - ox, v.top - oy); c.scale(s, s); c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = on ? '#0F343D' : '#FFF7E0'; c.stroke(paths[i ? (on ? 'done' : 'add') : 'copy']); c.restore();
  if (t) { const f = getComputedStyle(t), q = t.getBoundingClientRect(); c.save(); c.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.direction = 'ltr'; c.fillStyle = on ? '#0F343D' : '#FFF7E0'; c.fillText(t.textContent, q.left - ox, q.top - oy + q.height / 2 + .5); c.restore(); }
  if (i && on) { const k = a.parentNode.querySelector('.card'), w = k.offsetWidth, h = k.offsetHeight, R = parseFloat(getComputedStyle(k).borderRadius) || 28; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, R - 2); c.lineWidth = 4; c.strokeStyle = '#FEE08D'; c.stroke(); }
});

/* ---------- the tray that holds the chosen videos ---------- */
const tray = el('div', 'tray'); tray.id = 'tray'; tray.hidden = true; document.body.append(tray);
const small = p => { const i = el('img'); i.alt = ''; i.src = p.thumb || `https://i.ytimg.com/vi/${encodeURIComponent(p.youtube)}/mqdefault.jpg`; i.onerror = () => i.remove(); return i; };
function sync() {
  if (!kit.data()) return; picks = picks.filter(x => find(x.id)); $$('.pick').forEach(k => mark(k)); const n = picks.length; tray.hidden = !n; document.documentElement.classList.toggle('hastray', !!n); if (!n) return;
  const pile = el('span', 'pile'); pile.append(...picks.slice(-3).map(x => small(find(x.id)))); const no = el('button', 'tno', say('or.clear')); no.type = 'button'; no.addEventListener('click', clear); const go = el('button', 'tgo', say('or.send')); go.type = 'button'; go.addEventListener('click', () => show('form')); tray.replaceChildren(pile, el('b', '', say(n === 1 ? 'or.one' : 'or.many', n)), no, go);
}
addEventListener('storage', e => { if (e.key !== KEY) return; try { picks = JSON.parse(e.newValue) || []; } catch { picks = []; } sync(); });
{ const t = $('.timeline'); if (t) new IntersectionObserver(([e]) => tray.classList.toggle('lift', e.isIntersecting)).observe(t); }

/* ---------- the order window ---------- */
const dlg = el('dialog', 'order'); dlg.id = 'order'; dlg.setAttribute('aria-label', 'Your references'); document.body.append(dlg); let F = { name: '', type: '', when: '', msg: '' }, made = null, job = 0;
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener('close', () => { job++; document.body.append(kit.cursor); free(); });
const free = () => { if (made) { URL.revokeObjectURL(made.url); made.shots.forEach(URL.revokeObjectURL); made = null; } };
const btn = (t, c, fn) => { const b = el('button', c, t); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const field = (l, i) => { const b = el('label', '', l); i.dir = 'auto'; b.append(i); return b; };
function frame(title, text, ...kids) { const box = el('div', 'obox glass'), h = el('div', 'oh'), x = btn('', 'ox', () => dlg.close()), t = el('div'); x.setAttribute('aria-label', 'Close'); t.append(el('h2', '', title), el('p', '', text)); h.append(t, x); box.append(h, ...kids); dlg.replaceChildren(box); if (!dlg.open) { dlg.append(kit.cursor); dlg.showModal(); } else dlg.append(kit.cursor); }
function show(v) { v === 'form' ? form() : send(v); }
function form() {
  const list = el('div', 'olist'), f = el('form', 'oform'), rows = () => { list.replaceChildren(...picks.map(x => { const p = find(x.id), r = el('div', 'orow'), b = btn('', 'oth', () => kit.open(p)), t = el('div', 'ot'), i = el('input'); b.setAttribute('aria-label', `Play ${p.title}`); b.append(small(p)); i.value = x.note || ''; i.maxLength = 160; i.placeholder = say('or.note'); i.setAttribute('aria-label', `${say('or.note')}: ${p.title}`); i.dir = 'auto'; i.addEventListener('input', () => { x.note = i.value; keep(); }); const n = el('b', '', p.title); n.dir = 'auto'; t.append(n, i); const d = btn('', 'ox', () => { picks = picks.filter(y => y !== x); keep(); sync(); picks.length ? rows() : dlg.close(); }); d.setAttribute('aria-label', `Remove ${p.title}`); r.append(b, t, d); return r; })); };
  rows(); const name = el('input'); name.required = true; name.maxLength = 60; name.autocomplete = 'name'; name.value = F.name; const when = el('input'); when.maxLength = 60; when.value = F.when; const msg = el('textarea'); msg.rows = 3; msg.maxLength = 600; msg.value = F.msg;
  const types = [...Object.values(kit.data().sections).map(s => s.label), say('or.both')], ty = el('div', 'chips'), fs = el('fieldset'); const tys = () => ty.replaceChildren(...types.map(t => { const b = btn(t, '', () => { F.type = F.type === t ? '' : t; tys(); }); b.setAttribute('aria-pressed', F.type === t); return b; })); tys(); fs.append(el('legend', '', say('or.type')), ty);
  const go = btn(say('or.make'), 'ogo'); go.type = 'submit'; f.append(field(say('or.name'), name), fs, field(say('or.when'), when), field(say('or.msg'), msg), go);
  f.addEventListener('submit', e => { e.preventDefault(); F = { ...F, name: name.value.trim(), when: when.value.trim(), msg: msg.value.trim() }; if (!F.name) { name.focus(); return; } send({ ...F, refs: picks.map(x => ({ ...x })), at: new Date().toLocaleDateString('en-CA') }); });
  const w = el('div', 'ocols'), side = el('div', 'oside'); side.append(list, btn(say('or.clear'), 'tno', clear)); w.append(side, f); frame(say('or.h'), say('or.p'), w);
}
/* the whole order travels inside the link itself, after the #, so no server ever stores it */
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([1, o.name, o.type, o.when, o.msg, o.at, ...o.refs.map(r => r.note ? [r.id, r.note] : r.id)])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function unpack(s) { try { const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), t = (v, n) => String(v ?? '').slice(0, n); if (a[0] !== 1) return null; const refs = a.slice(6, 6 + MAX).map(r => Array.isArray(r) ? { id: t(r[0], 40), note: t(r[1], 160) } : { id: t(r, 40), note: '' }).filter(r => find(r.id)); return refs.length ? { name: t(a[1], 60), type: t(a[2], 60), when: t(a[3], 60), msg: t(a[4], 600), at: /^\d{4}-\d\d-\d\d$/.test(a[5]) ? a[5] : '', refs } : null; } catch { return null; } }
async function send(o, incoming) {
  const id = ++job, left = el('div', 'opages'), right = el('div', 'osend'); left.append(el('p', 'owait', 'Making the PDF...')); const w = el('div', 'ocols two'); w.append(left, right); frame(incoming ? `${o.name}` : say('or.ready'), incoming ? `${o.refs.length} references${o.when ? ', needed: ' + o.when : ''}` : say('or.hint'), w);
  free(); const url = `${HOME}#order=${pack(o)}`; let r; try { r = await pdf(o, url); } catch (e) { console.error(e); } if (id !== job) return; if (!r) { left.replaceChildren(el('p', 'owait', 'The PDF could not be made on this device. The message below still carries your references.')); }
  else { made = { ...r, url: URL.createObjectURL(r.blob), shots: r.pages.map(b => URL.createObjectURL(b)) }; left.replaceChildren(...made.shots.map((s, i) => { const m = el('img'); m.src = s; m.alt = `Page ${i + 1} of the PDF`; return m; })); }
  const A = (t, c, h) => { const a = el('a', c, t); a.href = h; a.target = '_blank'; a.rel = 'noopener'; return a; }, c = kit.data().contacts, file = `References ${o.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'order'}.pdf`, dl = () => { const a = A(say('or.dl'), 'osec', made.url); a.download = file; a.removeAttribute('target'); return a; };
  if (incoming) { if (made) { const a = dl(); a.className = 'ogo'; right.append(a); } right.append(...o.refs.map(x => { const p = find(x.id), b = btn('', 'oplay', () => kit.open(p)), t = el('span'), n = el('b', '', p.title); n.dir = 'auto'; t.append(n); if (x.note) { const s = el('small', '', x.note); s.dir = 'auto'; t.append(s); } b.append(small(p), t); return b; })); return; }
  const head = `${say('or.hi')}\n`, info = [o.name && `Name: ${o.name}`, o.type && `I need: ${o.type}`, o.when && `When: ${o.when}`, o.msg].filter(Boolean).join('\n'), items = l => o.refs.map((x, i) => { const p = find(x.id); return `${i + 1}. ${p.title}${x.note ? ` (${x.note})` : ''}${l ? '\n' + link(p) : ''}`; }).join('\n'), end = `\n\nOpen or download the PDF:\n${url}`;
  const wa = String(c.whatsapp || '').replace(/\D/g, ''); if (wa) right.append(A(say('or.wa'), 'ogo', `https://wa.me/${wa}?text=${encodeURIComponent(`${head}\n${info}\n\n${items(true)}${end}`)}`));
  if (c.email) { const sub = encodeURIComponent(`References from ${o.name}`); let b = encodeURIComponent(`${head}\n${info}\n\n${items(false)}${end}`); if (b.length > 1800) b = encodeURIComponent(`${head}${end}`); const a = A(say('or.em'), 'ogo alt', `mailto:${c.email}?subject=${sub}&body=${b}`); a.removeAttribute('target'); right.append(a); }
  if (made) { const f = new File([made.blob], file, { type: 'application/pdf' }); if (navigator.canShare && matchMedia('(pointer:coarse)').matches && navigator.canShare({ files: [f] })) right.append(btn(say('or.share'), 'osec', () => navigator.share({ files: [f], title: file }).catch(() => {}))); right.append(dl()); }
  right.append(btn(say('or.back'), 'osec', form));
}

/* ---------- the PDF: same look as the quotation, drawn page by page, with real links on top ---------- */
const day = v => { const d = new Date(v + 'T12:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const BL = '#0F343D', YE = '#FEE08D', CR = '#FFF7E0', PX = 8, OUT = [297, 283];
const picture = async p => { const y = n => `i.ytimg.com/vi/${encodeURIComponent(p.youtube)}/${n}.jpg`, n = p.format === 'wide' ? ['maxresdefault', 'hqdefault'] : ['oardefault', 'hqdefault'], tryit = (u, x) => new Promise(ok => { const i = new Image(), t = setTimeout(() => ok(null), 4000); if (x) i.crossOrigin = 'anonymous'; i.onload = () => { clearTimeout(t); ok(i.naturalWidth > 120 ? i : null); }; i.onerror = () => { clearTimeout(t); ok(null); }; i.src = u; });
  if (p.thumb) { const i = await tryit(p.thumb); if (i) return i; } if (window.PREVIEW) return null; for (const k of n) { const i = await tryit(`https://wsrv.nl/?url=${encodeURIComponent(y(k))}&w=480&output=jpg`, true); if (i) return i; } return null; };
async function pdf(o, url) {
  await Promise.all([...['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 20px Alexandria`, 'Ab')), document.fonts.load('600 20px Alexandria', 'أب')]).catch(() => {}); const ims = await Promise.all(o.refs.map(r => picture(find(r.id)))), pages = [], logo = $$('#my path').map(p => new Path2D(p.getAttribute('d'))); let c, L, y;
  const pt = v => v * .3528, F2 = (w, s) => c.font = `${w} ${pt(s)}px Alexandria, system-ui, sans-serif`, rr = (x, t, w, h, r, f) => { c.beginPath(); c.roundRect(x, t, w, h, r); c.fillStyle = f; c.fill(); };
  const mark2 = (x, t, w, col, al = 1) => { c.save(); c.globalAlpha = al; c.translate(x, t); c.scale(w / 818, w / 818); c.translate(-551, -213); c.fillStyle = col; logo.forEach(p => c.fill(p)); c.restore(); };
  const lines = (s, w, max) => { const out = []; for (const para of String(s).split('\n')) { let l = ''; for (const q of para.split(/\s+/)) { const t = l ? l + ' ' + q : q; if (c.measureText(t).width > w && l) { out.push(l); l = q; } else l = t; } out.push(l); } if (out.length > max) { let e = out[max - 1]; while (e && c.measureText(e + '…').width > w) e = e.slice(0, -1); out.length = max; out[max - 1] = e + '…'; } return out.map(l => { while (c.measureText(l).width > w && l.length > 3) l = l.slice(0, -2) + '…'; return l; }); };
  const text = (s, x, t, w, col, a = 'start') => { const r = ar(s); c.direction = r ? 'rtl' : 'ltr'; c.fillStyle = col; c.textBaseline = 'alphabetic'; if (a === 'left') { c.textAlign = 'left'; c.fillText(s, x, t); } else if (a === 'end') { c.textAlign = 'right'; c.fillText(s, x + w, t); } else if (a === 'mid') { c.textAlign = 'center'; c.fillText(s, x + w / 2, t); } else { c.textAlign = r ? 'right' : 'left'; c.fillText(s, r ? x + w : x, t); } };
  const card = (t, h) => { c.save(); c.shadowColor = 'rgba(15,52,61,.17)'; c.shadowBlur = 13 * PX; c.shadowOffsetY = 5 * PX; const g = c.createLinearGradient(15, t, 195, t + h); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#FFFBEF'); rr(15, t, 180, h, 8, g); c.restore(); c.beginPath(); c.roundRect(15.2, t + .2, 179.6, h - .4, 8); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .4; c.stroke(); };
  const page = first => {
    const e = el('canvas'); e.width = 210 * PX; e.height = 297 * PX; c = e.getContext('2d'); c.scale(PX, PX); L = []; pages.push({ e, L }); c.fillStyle = CR; c.fillRect(0, 0, 210, 297); const H = first ? 108 : 34;
    c.save(); c.beginPath(); c.roundRect(0, -1, 210, H + 1, [0, 0, 0, first ? 32 : 16]); c.clip(); c.fillStyle = BL; c.fillRect(0, 0, 210, H); [[40, first ? 20 : 0, 120, '62,135,144', .75], [190, H, 90, '254,224,141', .34]].forEach(([x, t, r, k, a]) => { const g = c.createRadialGradient(x, t, 0, x, t, r); g.addColorStop(0, `rgba(${k},${a})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(0, 0, 210, H); }); mark2(first ? 112 : 160, first ? -6 : -10, first ? 120 : 60, YE, .13); c.restore();
    mark2(15, first ? 14 : 10, first ? 22 : 16, YE); F2(700, first ? 15 : 12); text('Mohamed Yousef', first ? 43 : 36, first ? 22.5 : 17, 90, CR); F2(400, first ? 9.5 : 8.5); text('Video Editor & Motion Graphics Designer', first ? 43 : 36, first ? 28.5 : 22, 100, CR);
    F2(400, 9); text('Crafting Viral Visions, One Frame At A Time', 15, 290, 110, BL); text(HOME.replace(/^https?:\/\/|\/$/g, ''), 100, 290, 95, BL, 'end'); L.push([100, 285, 95, 8, HOME]);
    if (first) { F2(700, 58); text(say('pdf.t'), 15, 60, 180, YE); const cells = [['Client', o.name], ['Videos', String(o.refs.length)], ['When', o.when || 'Not set'], ['Date', day(o.at)]], ws = [58, 26, 52, 34]; const g = c.createLinearGradient(15, 71, 195, 91); g.addColorStop(0, 'rgba(255,255,255,.24)'); g.addColorStop(.5, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,.14)'); rr(15, 71, 180, 20, 8, g); c.beginPath(); c.roundRect(15.15, 71.15, 179.7, 19.7, 8); c.strokeStyle = 'rgba(255,247,224,.3)'; c.lineWidth = .3; c.stroke(); let x = 21; cells.forEach(([k, v], i) => { F2(400, 8.5); text(k, x, 78.5, ws[i], '#C2B47C'); F2(600, 12); const s = lines(v, ws[i] - 4, 1)[0]; c.direction = ar(s) ? 'rtl' : 'ltr'; c.textAlign = 'left'; c.fillStyle = CR; c.fillText(s, x, 85.5); x += ws[i]; }); y = 98; } else y = 42;
  };
  page(true); const RH = 29; let i = 0;
  while (i < o.refs.length) {
    const fit = Math.max(1, Math.floor((OUT[1] - 4 - y) / RH)), n = Math.min(fit, o.refs.length - i); card(y, n * RH + 4);
    for (let k = 0; k < n; k++, i++) {
      const r = o.refs[i], p = find(r.id), t = y + 2 + k * RH, im = ims[i], u = link(p); if (k) { c.fillStyle = 'rgba(15,52,61,.14)'; c.fillRect(22, t, 166, .25); }
      c.save(); c.beginPath(); c.roundRect(20, t + 2.500, 34, 24, 4.500); c.clip(); c.fillStyle = '#1C5361'; c.fillRect(20, t + 2.500, 34, 24); if (im) { const s = Math.max(34 / im.naturalWidth, 24 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; c.drawImage(im, 20 + (34 - w) / 2, t + 2.500 + (24 - h) / 2, w, h); } else mark2(27, t + 7, 20, YE, .25); c.restore();
      c.beginPath(); c.arc(37, t + 14.5, 5, 0, 7); c.fillStyle = 'rgba(15,52,61,.72)'; c.fill(); c.beginPath(); c.moveTo(35.500, t + 12); c.lineTo(39.500, t + 14.500); c.lineTo(35.500, t + 17); c.closePath(); c.fillStyle = YE; c.fill();
      F2(600, 13.5); const T = lines(p.title, 88, r.note ? 1 : 2); let ty = t + (r.note ? 8.500 : T.length > 1 ? 10.500 : 13.500); T.forEach(l => { text(l, 60, ty, 88, BL, 'left'); ty += 5.800; }); F2(400, 9.5); text([kit.data().sections[p.section]?.label, kit.cat(p)].filter(Boolean).join(', '), 60, ty, 88, '#3E6B74'); if (r.note) { F2(500, 10); lines(r.note, 86, 2).forEach((l, q) => text(l, 60, ty + 5.800 + q * 4.800, 86, BL, 'left')); }
      rr(157, t + 9, 32, 11, 5.500, BL); F2(600, 10.5); text('Watch', 157, t + 15.9, 32, YE, 'mid'); L.push([16, t, 178, RH, u]);
    } y += n * RH + 4 + 6; if (i < o.refs.length) page(false);
  }
  if (o.msg) { F2(400, 11.5); const M = lines(o.msg, 164, 24), h = 17 + M.length * 6.200; if (y + h > OUT[1]) page(false); card(y, h); F2(600, 13); text('Details', 23, y + 10, 100, BL); F2(400, 11.5); M.forEach((l, k) => text(l, 23, y + 18 + k * 6.200, 164, BL)); y += h + 6; }
  if (y + 17 > OUT[1]) page(false); rr(15, y, 180, 17, 8.500, YE); if (o.type) { F2(700, 16); text(lines(o.type, 78, 1)[0], 23, y + 10.8, 78, BL, 'left'); } F2(600, 10.5); const go = lines(say('pdf.open'), 76, 1)[0], gw = c.measureText(go).width + 14; rr(192 - gw, y + 3, gw, 11, 5.500, BL); text(go, 192 - gw, y + 9.9, gw, YE, 'mid'); L.push([15, y, 180, 17, url]);
  const jpg = await Promise.all(pages.map(p => new Promise((ok, no) => { try { p.e.toBlob(b => b ? ok(b) : no(new Error('no image')), 'image/jpeg', .9); } catch (e) { no(e); } }))); return { pages: jpg, blob: await write(pages, jpg, o.name) };
}
async function write(pages, jpg, name) {
  const enc = new TextEncoder(), out = [], at = [0]; let len = 0; const put = b => { const v = typeof b === 'string' ? enc.encode(b) : b; out.push(v); len += v.length; }, obj = (n, ...b) => { at[n] = len; put(`${n} 0 obj\n`); b.forEach(put); put('\nendobj\n'); }, K = 72 / 25.4, N = pages.length, f = v => v.toFixed(2), hex = s => '<FEFF' + [...s].flatMap(ch => ch.length > 1 ? [ch.charCodeAt(0), ch.charCodeAt(1)] : [ch.charCodeAt(0)]).map(v => v.toString(16).padStart(4, '0')).join('') + '>';
  put('%PDF-1.5\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`); obj(3, `<</Title${hex(`References, ${name}`)}/Author${hex('Mohamed Yousef website')}>>`);
  for (let i = 0; i < N; i++) { const b = new Uint8Array(await jpg[i].arrayBuffer()), n = 4 + i * 3, s = 'q 595.28 0 0 841.89 0 0 cm /I Do Q', an = pages[i].L.map(([x, y, w, h, u]) => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${f(x * K)} ${f(841.89 - (y + h) * K)} ${f((x + w) * K)} ${f(841.89 - y * K)}]/A<</S/URI/URI(${u.replace(/[\\()]/g, '\\$&')})>>>>`).join('');
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R/Annots[${an}]>>`); obj(n + 1, `<</Length ${s.length}>>stream\n${s}\nendstream`); obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${pages[i].e.width}/Height ${pages[i].e.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`, b, '\nendstream'); }
  const x = len, T = 4 + N * 3; put(`xref\n0 ${T}\n0000000000 65535 f \n${at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${T}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(out, { type: 'application/pdf' });
}

/* ---------- links that open something ---------- */
function arrive() {
  sync(); const v = new URLSearchParams(location.search).get('v'), m = location.hash.match(/^#order=([\w-]+)$/), clean = () => { try { history.replaceState(null, '', location.pathname); } catch {} };
  if (v) { const p = find(v); clean(); if (p) { kit.open(p); $('#player').addEventListener('close', () => $('#work').scrollIntoView({ behavior: 'smooth' }), { once: true }); } } else if (m) { const o = unpack(m[1]); if (o) send(o, true); else toast('This order link is not complete. Ask for it again.'); }
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#order=')) arrive(); });
return { acts, ink, sync, arrive, tray, link };
};

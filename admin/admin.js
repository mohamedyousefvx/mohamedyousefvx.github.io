(() => {
'use strict';
const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const PATH = 'data/site.json', KEY = 'my-dashboard';
let S = null, D = null, demo = false, cur = null, F = {}, fsec = 'all', cover = null;

/* where this site lives: works out of the box on <account>.github.io */
const host = location.hostname.match(/^([\w-]+)\.github\.io$/i), first = location.pathname.split('/')[1];
const guess = { owner: host ? host[1] : 'mohamedyousefvx', repo: host ? (first && first !== 'admin' ? first : host[0]) : 'mohamedyousefvx.github.io' };
const store = { get() { for (const s of ['sessionStorage', 'localStorage']) try { const v = JSON.parse(window[s].getItem(KEY)); if (v) return v; } catch {} return null; }, set(v, keep) { try { (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(v)); } catch {} }, clear() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch {} } };

/* ---------- GitHub ---------- */
async function gh(path, opt = {}) {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(S.owner)}/${encodeURIComponent(S.repo)}${path}`, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${S.token}`, 'X-GitHub-Api-Version': '2022-11-28' } });
  if (!r.ok) { const e = new Error(({ 401: 'GitHub did not accept this token. It may be wrong or expired.', 403: 'This token is not allowed to change the website. Give it Contents: Read and write.', 404: 'The repository was not found. Check its name, and that the token can open it.' })[r.status] || `GitHub answered with error ${r.status}. Try again in a minute.`); e.status = r.status; throw e; }
  return r.json();
}
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };
const read = async () => { const f = await gh(`/contents/${PATH}`); return { sha: f.sha, data: JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0)))) }; };
/* every save starts from the newest copy, so two devices never erase each other's work */
async function commit(change, message, ...images) {
  if (demo) { change(D); return; }
  for (const image of images.filter(Boolean)) { let sha; try { sha = (await gh(`/contents/${image.path}`)).sha; } catch (e) { if (e.status !== 404) throw e; } await gh(`/contents/${image.path}`, { method: 'PUT', body: JSON.stringify({ message: `${/^v\//.test(image.path) ? 'Link page' : 'Image'}: ${message}`, content: b64(image.bytes), sha }) }); }
  for (let n = 0; ; n++) {
    const { sha, data } = await read(); change(data);
    try { await gh(`/contents/${PATH}`, { method: 'PUT', body: JSON.stringify({ message, sha, content: b64(new TextEncoder().encode(JSON.stringify(data, null, 1))) }) }); D = data; await bake(data); return; }
    catch (e) { if ((e.status !== 409 && e.status !== 422) || n > 2) throw e; }
  }
}
/* the page itself also gets the new words, so search engines and WhatsApp previews see them. The website works without this step, so a failure here never blocks a save */
const safe = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), quot = v => safe(v).replace(/"/g, '&quot;');
function rewrite(h, t) {
  for (const [k, v] of Object.entries(t || {})) if (typeof v === 'string') h = h.replace(new RegExp(`(<[^<>]*\\bdata-t="${k.replace(/\./g, '\\.')}"[^<>]*>)[^<]*`, 'g'), (m, a) => a + safe(v));
  if (t?.['seo.title']) h = h.replace(/<title>[^<]*/, () => '<title>' + safe(t['seo.title'])).replace(/(<meta property="og:title" content=")[^"]*/, (m, a) => a + quot(t['seo.title']));
  if (t?.['seo.desc']) h = h.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, (m, a) => a + quot(t['seo.desc'])); return h;
}
async function bake(d) {
  try { const f = await gh('/contents/index.html'), h = new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), c => c.charCodeAt(0))), n = rewrite(h, d.text); if (n !== h && n.length > h.length * .7) await gh('/contents/index.html', { method: 'PUT', body: JSON.stringify({ message: 'Update the words on the page', sha: f.sha, content: b64(new TextEncoder().encode(n)) }) }); } catch {}
}
/* the small page behind each video's copy link */
function sharePage(p) { const t = quot(p.title), d = quot(p.description || 'Watch it on the website of Mohamed Yousef.'); return { path: `v/${p.id}/index.html`, bytes: new TextEncoder().encode(`<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t} | Mohamed Yousef</title>\n<meta name="description" content="${d}"><meta property="og:type" content="website"><meta property="og:title" content="${t} | Mohamed Yousef"><meta property="og:description" content="${d}"><meta property="og:image" content="https://i.ytimg.com/vi/${p.youtube}/hqdefault.jpg">\n<meta name="robots" content="noindex"><script>location.replace('../../?v=${p.id}')</`+`script></head>\n<body style="background:#0F343D;color:#FFF7E0;font-family:sans-serif;padding:24px"><a style="color:#FEE08D" href="../../?v=${p.id}">Watch ${t}</a></body></html>\n`) }; }
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 6000); };
async function run(b, fn, ok) { b.disabled = true; try { await fn(); toast(demo ? 'Done. This is the demo, so the website did not change.' : ok); return true; } catch (e) { toast(e instanceof TypeError ? 'No connection to GitHub. Check your internet and try again.' : e.message); return false; } finally { b.disabled = false; } }
const LIVE = 'Saved. The website updates in a minute or two.';

/* ---------- sign in ---------- */
$('#owner').value = guess.owner; $('#repo').value = guess.repo;
const enter = () => { $('#login').hidden = true; $('#app').hidden = false; $('#demonote').hidden = !demo; blank(); all(); };
$('#lf').addEventListener('submit', async e => {
  e.preventDefault(); const er = $('#lerr'); er.hidden = true; S = { owner: $('#owner').value.trim(), repo: $('#repo').value.trim(), token: $('#token').value.trim() };
  const b = e.target.querySelector('.go'); b.disabled = true;
  try { D = (await read()).data; store.set(S, $('#keep').checked); $('#token').value = ''; enter(); } catch (x) { er.textContent = x instanceof TypeError ? 'No connection to GitHub. Check your internet and try again.' : x.message; er.hidden = false; } finally { b.disabled = false; }
});
$('#demo').addEventListener('click', async () => { demo = true; D = await (await fetch('../' + PATH)).json(); enter(); });
$('#out').addEventListener('click', () => { store.clear(); location.reload(); });
const saved = store.get(); if (saved) { S = saved; read().then(r => { D = r.data; enter(); }).catch(e => { const er = $('#lerr'); er.textContent = e.message; er.hidden = false; }); }

/* ---------- views ---------- */
document.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-v]').forEach(x => { x === b ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); $('#v-' + x.dataset.v).hidden = x !== b; }); view(b.dataset.v); }));
const chip = (label, on, fn) => { const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', on); b.addEventListener('click', fn); return b; };
const secs = () => Object.entries(D.sections), cname = p => (D.sections[p.section]?.categories.find(c => c.id === p.category) || {}).label || 'No category';
const yt = (id, n) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${n}.jpg`;
function thumb(p, big) { const i = el('img'), l = [p.thumb && (/^(blob|data):/.test(p.thumb) ? p.thumb : '../' + p.thumb), p.youtube && yt(p.youtube, big ? 'oardefault' : 'mqdefault'), big && p.youtube && yt(p.youtube, 'hqdefault')].filter(Boolean); let n = 0; i.alt = ''; i.loading = 'lazy'; i.onerror = () => { if (n < l.length) i.src = l[n++]; else i.replaceWith(el('span', 'ph')); }; if (big) i.onload = () => { if (i.naturalWidth <= 120) i.onerror(); }; i.onerror(); return i; }
const icon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 16 16'); p.setAttribute('d', d); s.append(p); return s; };
function rows() {
  $('#fsec').replaceChildren(...[['all', 'All'], ...secs().map(([k, s]) => [k, s.label])].map(([k, l]) => chip(`${l} (${D.projects.filter(p => k === 'all' || p.section === k).length})`, fsec === k, () => { fsec = k; rows(); })));
  const q = $('#q').value.trim().toLowerCase(), list = D.projects.filter(p => (fsec === 'all' || p.section === fsec) && p.title.toLowerCase().includes(q));
  $('#rows').replaceChildren(...list.map((p, i) => {
    const r = el('div', 'row'), t = el('div', 't'), n = el('b', '', p.title), d = p.status === 'draft'; n.dir = 'auto'; t.append(n, el('small', d ? 'dr' : '', d ? 'Hidden' : `${D.sections[p.section]?.label || ''}, ${cname(p)}`));
    const up = el('button', 'ib'); up.append(icon('M8 13V3M4 7l4-4 4 4')); up.title = 'Move up'; up.setAttribute('aria-label', `Move ${p.title} up`); up.disabled = !i;
    up.addEventListener('click', () => { const above = list[i - 1].id; run(up, () => commit(x => { const a = x.projects, f = a.findIndex(z => z.id === p.id), [m] = a.splice(f, 1); a.splice(a.findIndex(z => z.id === above), 0, m); }, `Move ${p.title}`), LIVE).then(() => { readShow(); rows(); }); });
    const e = el('button', 'edit', 'Edit'); e.setAttribute('aria-label', `Edit ${p.title}`); e.addEventListener('click', () => { edit(p); $('#ed').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    r.append(thumb(p), t, up, e); return r;
  }));
  if (!list.length) $('#rows').append(el('p', '', 'No projects here yet.'));
}
$('#q').addEventListener('input', rows);

/* ---------- project form ---------- */
const mmss = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, secsOf = v => { const m = v.trim().match(/^(?:(\d+):)?(\d{1,3})$/); return m ? (+m[1] || 0) * 60 + +m[2] : null; };
const vid = u => { u = u.trim(); const m = u.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(u) ? u : null; };
function draw() {
  $('#f-sec').replaceChildren(...secs().map(([k, s]) => chip(s.label, F.section === k, () => { F.section = k; F.category = s.categories[0]?.id; draw(); })));
  $('#f-cat').replaceChildren(...(D.sections[F.section]?.categories || []).map(c => chip(c.label, F.category === c.id, () => { F.category = c.id; draw(); })));
  $('#f-fmt').replaceChildren(...[['vertical', 'Vertical'], ['wide', 'Wide'], ['square', 'Square']].map(([k, l]) => chip(l, F.format === k, () => { F.format = k; draw(); })));
  const txt = $('#f-cover').value.trim() || $('#f-title').value.trim() || 'Project name', r = { vertical: .5625, wide: 4 / 3, square: 1 }[F.format] || .5625, long = Math.max(...txt.split(/\s+/).map(w => w.length)), b = $('#cov b');
  $('#cov').style.setProperty('--r', r); $('#cov .cap').dir = /[\u0600-\u06ff]/.test(txt) ? 'rtl' : 'ltr'; [...b.children].forEach(x => x.textContent = txt); b.style.setProperty('--fs', Math.min(128 / long, (txt.length < 15 ? 12.4 : txt.length < 26 ? 10.4 : 8.8) * (r > 1 ? .86 : 1)) + 'cqw'); $('#pc').textContent = D.sections[F.section]?.label || '';
  $('#save span').textContent = $('#f-draft').checked ? 'Save as hidden' : cur ? 'Save changes' : 'Publish to website';
}
const pic = () => { const p = { youtube: F.youtube, thumb: cover ? cover.url : F.thumb }; $('#pic').replaceChildren(...(p.youtube || p.thumb ? [thumb(p, true)] : [])); };
function fill(p) {
  F = { ...p }; cover = null; $('#f-img').value = ''; $('#f-url').value = p.youtube ? `https://youtu.be/${p.youtube}` : ''; $('#f-title').value = p.title || ''; $('#f-desc').value = p.description || ''; $('#f-cover').value = p.cover || ''; $('#f-aiw').value = p.aiPart?.what || ''; $('#f-aia').value = p.aiPart ? mmss(p.aiPart.from) : ''; $('#f-aib').value = p.aiPart ? mmss(p.aiPart.to) : ''; $('#f-draft').checked = p.status === 'draft';
  $('#edh').textContent = cur ? 'Edit project' : 'New project'; $('#cancel').hidden = $('#del').hidden = !cur; $('#del').textContent = 'Delete project'; $('#f-url').setCustomValidity(''); draw(); pic();
}
const blank = () => { cur = null; const [k, s] = secs()[0]; fill({ section: F.section && D.sections[F.section] ? F.section : k, category: F.category || s.categories[0]?.id, format: 'vertical' }); }, edit = p => { cur = p.id; fill(p); };
$('#new').addEventListener('click', () => { blank(); $('#f-url').focus(); }); $('#cancel').addEventListener('click', blank);
$('#f-title').addEventListener('input', draw); $('#f-cover').addEventListener('input', draw); $('#f-draft').addEventListener('change', draw);
$('#f-url').addEventListener('input', e => {
  const id = vid(e.target.value); e.target.setCustomValidity(id || !e.target.value ? '' : 'Paste a YouTube video link.'); if (!id || id === F.youtube) return; F.youtube = id; if (!cover) delete F.thumb; pic();
  const i = new Image(), done = f => { if (F.youtube === id) { F.format = f; draw(); } }; i.onload = () => done(i.naturalWidth <= 120 ? 'wide' : i.naturalHeight > i.naturalWidth ? 'vertical' : i.naturalHeight === i.naturalWidth ? 'square' : 'wide'); i.onerror = () => done('wide'); i.src = yt(id, 'oardefault');
});
$('#f-img').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const bm = await createImageBitmap(f), k = Math.min(1, 1000 / Math.max(bm.width, bm.height)), c = el('canvas'); c.width = bm.width * k; c.height = bm.height * k; c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); cover = { bytes: new Uint8Array(await b.arrayBuffer()), url: URL.createObjectURL(b) }; pic(); }
  catch { toast('This image could not be opened. Try a JPG or PNG.'); e.target.value = ''; }
});
$('#ed').addEventListener('submit', async e => {
  e.preventDefault(); const id = vid($('#f-url').value); if (!id) { toast('Paste a YouTube video link first.'); return; }
  if (D.projects.some(p => p.youtube === id && p.id !== cur)) { toast('This video is already on the website. Edit it from the list.'); return; }
  const p = { ...F, id: cur || id, youtube: id, title: $('#f-title').value.trim(), description: $('#f-desc').value.trim(), status: $('#f-draft').checked ? 'draft' : 'published' };
  const cover2 = $('#f-cover').value.trim(); if (cover2) p.cover = cover2; else delete p.cover;
  delete p.ai; delete p.aiPart; const w = $('#f-aiw').value.trim(), a = $('#f-aia').value, b = $('#f-aib').value;
  if (w || a || b) { const from = secsOf(a), to = secsOf(b); if (from == null || to == null || to <= from) { toast('For the AI part, write when it starts and ends, like 0:12 and 0:18. Or leave all three empty.'); return; } p.aiPart = { from, to, what: w }; }
  let image; if (!cover && !p.thumb && !demo) { const g = await grab(p); if (g) { image = g; p.thumb = g.path; } } if (cover) { const path = `assets/uploads/${p.id}-${Date.now().toString(36)}.jpg`; image = { path, bytes: cover.bytes }; p.thumb = demo ? cover.url : path; }
  const was = cur;
  if (await run($('#save'), () => commit(d => { const i = d.projects.findIndex(x => x.id === p.id); i < 0 ? d.projects.unshift(p) : d.projects[i] = p; }, `${was ? 'Edit' : 'Add'} ${p.title}`, image, p.status === 'draft' ? null : sharePage(p)), LIVE)) { readShow(); blank(); rows(); }
});
$('#del').addEventListener('click', async e => { const b = e.target; if (b.textContent === 'Delete project') { b.textContent = 'Press again to delete'; return; } const id = cur; if (await run(b, () => commit(d => { d.projects = d.projects.filter(p => p.id !== id); }, 'Delete project'), LIVE)) { readShow(); blank(); rows(); } });

/* ---------- categories, about, contacts ---------- */
/* a live copy of the website beside the form */
const WITH = { show: 1, text: 1, about: 'about', contacts: 'contact', clients: 'clients' }; let fr = null, pvw = 390, now = 'projects', pvs = 'home', pt = 0;
const draftOf = () => { const d = structuredClone(D); d.text = { ...TXT }; d.about = { ...A, title: $('#a-title').value, text: $('#a-text').value, since: $('#a-since').value || A.since }; d.contacts = K; d.clients = L.map(c => ({ ...c, logo: c.url || c.logo })); d.hide = hides(); applyShow(d); return d; };
const hides = () => ['skills', 'about'].filter(k => !$('#s-' + k).checked);
const site = () => { try { return fr?.contentWindow?.SITE; } catch { return null; } };
const push = () => { clearTimeout(pt); pt = setTimeout(() => { const s = site(); if (s && D) { s.paint(draftOf()); s.show(pvs); if (now === 'show' && stab === 'open') s.at(.95); } }, 120); };
function fitpv() { const b = $('#pvb'), w = b.clientWidth, h = b.clientHeight; if (!fr || !w) return; const k = Math.min(1, w / pvw); fr.style.width = pvw + 'px'; fr.style.height = h / k + 'px'; fr.style.transform = `translateX(${Math.max(0, (w - pvw * k) / 2)}px) scale(${k})`; }
function view(v) {
  now = v; const on = !!WITH[v]; $('#pv').hidden = $('#pvt').hidden = !on; document.body.classList.remove('seepv'); $('#pvt').textContent = 'See preview'; if (typeof WITH[v] === 'string') pvs = WITH[v]; if (v === 'show') { shows(); } if (v === 'text') { pvs = PLACE[tpage] || 'about'; } if (v === 'text') document.querySelectorAll('#tgroups textarea').forEach(tall); if (v === 'backup') versions(); scrollTo(0, 0); if (!on) return;
  if (!fr) { fr = el('iframe'); fr.title = 'Preview of the website'; fr.tabIndex = -1; let n = 0; const wait = setInterval(() => { if (site()) { clearInterval(wait); setTimeout(push, 500); } else if (++n > 40) { clearInterval(wait); $('#pvb').replaceChildren(el('p', '', 'The preview could not open here. Your changes still save normally.')); } }, 250); fr.src = '../index.html'; $('#pvb').append(fr); } else push(); fitpv();
}
addEventListener('resize', () => { fitpv(); document.querySelectorAll('#tgroups textarea').forEach(tall); });
document.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-w]').forEach(x => x.setAttribute('aria-pressed', x === b)); pvw = +b.dataset.w; fitpv(); setTimeout(push, 200); }));
$('#pvt').addEventListener('click', () => { const on = document.body.classList.toggle('seepv'); $('#pvt').textContent = on ? 'Back to editing' : 'See preview'; fitpv(); push(); });

/* ---------- website text ---------- */
let TXT = {}, tpage = FIELDS[0][0], dirty = false; const PLACE = { 'Home': 'home', 'Try what I do': 'skills', 'Work': 'work', 'Orders': 'work', 'Google and sharing': 'home' };
const unsaved = v => { dirty = v; $('#tun').hidden = !v; }; addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
const tall = a => { a.style.height = 'auto'; if (a.scrollHeight) a.style.height = a.scrollHeight + 2 + 'px'; };
function texts() {
  const q = $('#tq').value.trim().toLowerCase(), pages = [...new Set(FIELDS.map(f => f[0]))]; $('#tpages').hidden = !!q;
  $('#tpages').replaceChildren(...pages.map(p => chip(p, p === tpage, () => { tpage = p; pvs = PLACE[p] || 'about'; texts(); push(); })));
  const out = FIELDS.filter(f => q || f[0] === tpage).map(([p, g, l]) => {
    const fs = l.filter(([k, n]) => !q || n.toLowerCase().includes(q) || (TXT[k] || '').toLowerCase().includes(q)); if (!fs.length) return null; const at = g === 'End of the page' ? 'contact' : g === 'Clients' ? 'clients' : PLACE[p] || 'about';
    const c = el('div', 'tg'); c.append(el('h2', '', q ? `${p}, ${g}` : g), ...fs.map(([k, n, long, free]) => {
      const b = el('label', '', n), i = el(long ? 'textarea' : 'input'); i.dir = 'auto'; i.value = TXT[k] ?? ''; i.required = !free; if (long) i.rows = 2;
      i.addEventListener('focus', () => { if (pvs !== at) { pvs = at; push(); } }); i.addEventListener('input', () => { TXT[k] = i.value; unsaved(true); if (long) tall(i); i.classList.toggle('bad', !free && !i.value.trim()); push(); }); b.append(i); if (free) b.append(el('small', '', 'You can leave this empty to hide it.')); return b;
    })); return c;
  }).filter(Boolean);
  $('#tgroups').replaceChildren(...(out.length ? out : [el('p', '', 'Nothing matches this word.')])); document.querySelectorAll('#tgroups textarea').forEach(tall);
}
$('#tq').addEventListener('input', texts);
$('#savetext').addEventListener('click', async e => {
  const miss = FIELDS.flatMap(([p, , l]) => l.filter(([k, , , free]) => !free && !(TXT[k] || '').trim()).map(f => [p, f[1]]))[0]; if (miss) { tpage = miss[0]; $('#tq').value = ''; texts(); toast(`"${miss[1]}" is empty. Write something in it first.`); return; }
  const t = Object.fromEntries(Object.entries(TXT).map(([k, v]) => [k, v.replace(/\s*\n\s*/g, ' ').trim()])); if (await run(e.target, () => commit(d => { d.text = { ...d.text, ...t }; }, 'Update website text'), LIVE)) { TXT = { ...D.text }; unsaved(false); }
});

/* ---------- what appears where ---------- */
const OPEN0 = 'vN5LNhzC-u0,Tu4_A2wopR4,dhMqki8jFhQ,cXQw1fm4q4k,KIhPuBRUa28'.split(','); const BEST0 = '1cbTfmaClNM,SJXk4T8e3BE,cXQw1fm4q4k,dhMqki8jFhQ,Tu4_A2wopR4,NszzKQ-rObI,KIhPuBRUa28,2BjAethdaac,HFLxbfY4I5M,vN5LNhzC-u0,A12uZT_Ho3Q,uDUuwNYxqDk'.split(','); let V = { order: [], off: new Set(), folders: {}, opening: [], best: [] }, stab = 'order', ssec = '', slot = 0, sdirty = false;
const sun = v => { sdirty = v; $('#shun').hidden = !v; }; addEventListener('beforeunload', e => { if (sdirty) e.preventDefault(); }); const pj = id => D.projects.find(p => p.id === id);
const bestName = () => TXT['win.best'] || D.text?.['win.best'] || "Director's Cut", folds = () => secs().flatMap((s, i) => i ? [s] : [s, ['best', { label: bestName() }]]);
const readShow = () => { const live = id => D.projects.some(p => p.id === id); V = { order: D.projects.map(p => p.id), off: new Set(D.projects.filter(p => p.status === 'draft').map(p => p.id)), best: (D.best || BEST0).filter(live), folders: Object.fromEntries(folds().map(([k]) => { const a = (D.folders?.[k] || []).filter(live), rest = (k === 'best' ? (D.best || BEST0).filter(live).map(pj) : D.projects.filter(p => p.section === k)).filter(p => !a.includes(p.id)).map(p => p.id); return [k, [...a, ...rest].slice(0, 2)]; })), opening: OPEN0.map((o, i) => live(D.opening?.[i]) ? D.opening[i] : live(o) ? o : D.projects[i]?.id) }; slot = 0; sun(false); };
/* anything added from another device while this page was open keeps its place at the top */
const applyShow = d => { const at = new Map(V.order.map((id, i) => [id, i])); d.projects.sort((a, b) => (at.get(a.id) ?? -1) - (at.get(b.id) ?? -1)); d.projects.forEach(p => { if (at.has(p.id)) p.status = V.off.has(p.id) ? 'draft' : 'published'; }); d.folders = structuredClone(V.folders); d.opening = [...V.opening]; d.best = [...V.best]; };
const chg = () => { sun(true); push(); };
function shows() {
  $('#shtabs').replaceChildren(...[['order', 'Order of the videos'], ['best', bestName()], ['fold', 'Blurred pages'], ['open', 'Opening animation']].map(([k, l]) => chip(l, stab === k, () => { stab = k; slot = 0; shows(); push(); }))); pvs = stab === 'open' ? 'home' : 'work';
  if (!folds().some(([k]) => k === ssec) || (stab === 'order' && ssec === 'best')) ssec = secs()[0][0];
  $('#shp').textContent = { best: 'The folder in the middle of the laptop: your best work, chosen by you. Drag to order it, and add any video from the list below. Its name is in Website text, under the work page.', order: 'Drag a video to move it. The ones at the top are what people see first. Switch one off and it leaves the website, but stays here.', fold: 'The front page in each folder is always its real page, with the first videos in their order. These are the two blurred pages behind it, so they only set its colors. Press a place, then press the video you want in it.', open: 'The website opens with these five pictures before they turn into your logo. Press a place, then press the video you want in it.' }[stab];
  $('#shsec').hidden = stab === 'open' || stab === 'best'; $('#shsec').replaceChildren(...(stab === 'order' ? secs() : folds()).map(([k, s]) => [k, s.label]).map(([k, l]) => chip(l, ssec === k, () => { ssec = k; slot = 0; shows(); }))); stab === 'order' || stab === 'best' ? orderList() : pickList();
}
function orderList() {
  const box = el('div', 'sort'), mine = stab === 'best', ids = mine ? V.best.filter(pj) : V.order.filter(id => pj(id)?.section === ssec);
  const put = list => { if (mine) { V.best = list; chg(); return; } let n = 0; const own = new Set(list); V.order = V.order.map(id => own.has(id) ? list[n++] : id); chg(); }, now2 = () => [...box.children].map(r => r.dataset.id);
  const num = () => [...box.children].forEach((r, i) => r.querySelector('.no').textContent = i + 1);
  box.append(...ids.map(id => {
    const p = pj(id), r = el('div', 'row sr'), g = el('button', 'grip'), t = el('div', 't'), n = el('b', '', p.title), s = el('label', 'sw'), c = el('input'), top = el('button', 'edit', 'To top'); r.dataset.id = id; n.dir = 'auto'; g.type = top.type = 'button'; g.setAttribute('aria-label', `Move ${p.title}. Use the arrow keys or drag.`); g.append(icon('M3 5h10M3 8h10M3 11h10')); t.append(n, el('small', '', `${D.sections[p.section]?.label || ''}, ${cname(p)}`)); c.type = 'checkbox'; c.checked = !V.off.has(id); c.setAttribute('aria-label', `Show ${p.title} on the website`); r.classList.toggle('off', !c.checked);
    c.addEventListener('change', () => { c.checked ? V.off.delete(id) : V.off.add(id); r.classList.toggle('off', !c.checked); chg(); }); s.append(c, el('i')); top.addEventListener('click', () => { box.prepend(r); num(); put(now2()); });
    g.addEventListener('keydown', e => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); const o = d < 0 ? r.previousElementSibling : r.nextElementSibling; if (!o) return; d < 0 ? o.before(r) : o.after(r); g.focus(); num(); put(now2()); });
    g.addEventListener('pointerdown', e => {
      e.preventDefault(); g.setPointerCapture(e.pointerId); r.classList.add('drag'); let y = e.clientY, id2 = 0, moved = false; const step = () => { const edge = y < 90 ? y - 90 : y > innerHeight - 130 ? y - innerHeight + 130 : 0; if (edge) scrollBy(0, edge * .22); let o = r.previousElementSibling; while (o && y < o.getBoundingClientRect().top + o.offsetHeight / 2) { o.before(r); moved = true; o = r.previousElementSibling; } o = r.nextElementSibling; while (o && y > o.getBoundingClientRect().top + o.offsetHeight / 2) { o.after(r); moved = true; o = r.nextElementSibling; } id2 = requestAnimationFrame(step); }; id2 = requestAnimationFrame(step);
      const mv = e => y = e.clientY, end = () => { cancelAnimationFrame(id2); r.classList.remove('drag'); g.removeEventListener('pointermove', mv); ['pointerup', 'pointercancel'].forEach(k => g.removeEventListener(k, end)); if (moved) { num(); put(now2()); } }; g.addEventListener('pointermove', mv); ['pointerup', 'pointercancel'].forEach(k => g.addEventListener(k, end));
    });
    if (mine) { const x = el('button', 'link', 'Remove'); x.type = 'button'; x.setAttribute('aria-label', `Remove ${p.title} from ${bestName()}`); x.addEventListener('click', () => { V.best = V.best.filter(i => i !== id); orderList(); chg(); }); r.append(g, el('span', 'no'), thumb(p), t, top, x); return r; }
    r.append(g, el('span', 'no'), thumb(p), t, top, s); return r;
  })); num(); if (mine) return $('#shbody').replaceChildren(ids.length ? box : el('p', '', 'This folder is empty, so the website hides it. Add a video from the list.'), ...adder()); const all2 = el('div', 'two l'); all2.append(...[['Show all', false], ['Hide all', true]].map(([l, off]) => { const b = el('button', 'link', l); b.type = 'button'; b.addEventListener('click', () => { ids.forEach(id => off ? V.off.add(id) : V.off.delete(id)); orderList(); chg(); }); return b; })); $('#shbody').replaceChildren(all2, box);
}
const adder = () => {
  const q = el('input'), grid = el('div', 'pgrid'), fillq = () => { const s = q.value.trim().toLowerCase(); grid.replaceChildren(...V.order.map(pj).filter(p => p && !V.off.has(p.id) && !V.best.includes(p.id) && p.title.toLowerCase().includes(s)).map(p => { const b = el('button', 'pk'), n = el('b', '', p.title); n.dir = 'auto'; b.type = 'button'; b.setAttribute('aria-label', `Add ${p.title}`); b.append(thumb(p), n); b.addEventListener('click', () => { const w = scrollY, h = $('#shbody').offsetHeight, v = q.value; V.best.push(p.id); orderList(); chg(); const q2 = $('#shbody input[type=search]'); q2.value = v; q2.dispatchEvent(new Event('input')); scrollTo(0, w + Math.max(0, $('#shbody').offsetHeight - h)); toast(`${p.title} was added to ${bestName()}`); }); return b; })); };
  q.type = 'search'; q.placeholder = 'Search for a video to add'; q.setAttribute('aria-label', 'Search for a video to add'); q.addEventListener('input', fillq); fillq(); return [el('h2', '', 'Add a video'), q, grid];
};
function pickList() {
  const open = stab === 'open', get = () => open ? V.opening : V.folders[ssec], list = V.order.map(pj).filter(p => p && (open || (ssec === 'best' ? V.best.includes(p.id) : p.section === ssec)) && !V.off.has(p.id)), slots = el('div', 'slots' + (open ? ' five' : '')), grid = el('div', 'pgrid'), q = el('input'); q.type = 'search'; q.placeholder = 'Search by name'; q.setAttribute('aria-label', 'Search the videos');
  const draw2 = () => {
    slots.replaceChildren(...get().map((id, i) => { const b = el('button', 'slot'), p = pj(id); b.type = 'button'; b.setAttribute('aria-pressed', i === slot); b.setAttribute('aria-label', `Place ${i + 1}: ${p?.title || 'empty'}`); if (p) b.append(thumb(p)); b.append(el('span', '', i + 1)); b.addEventListener('click', () => { slot = i; draw2(); }); return b; }));
    const s = q.value.trim().toLowerCase(); grid.replaceChildren(...list.filter(p => p.title.toLowerCase().includes(s)).map(p => { const b = el('button', 'pk'), at = get().indexOf(p.id), n = el('b', '', p.title); n.dir = 'auto'; b.type = 'button'; b.setAttribute('aria-pressed', at >= 0); b.append(thumb(p), n); if (at >= 0) b.append(el('span', '', at + 1)); b.addEventListener('click', () => { const a = get(); if (at >= 0) { if (at !== slot) [a[at], a[slot]] = [a[slot], a[at]]; } else a[slot] = p.id; slot = (slot + 1) % (a.length || 1); draw2(); chg(); }); return b; }));
  }; q.addEventListener('input', draw2); draw2(); $('#shbody').replaceChildren(slots, q, grid);
}
/* YouTube does not let a website read its pictures, so the ones that need it are saved beside the website once */
async function grab(p) { for (const n of p.format === 'wide' ? ['maxresdefault', 'hqdefault'] : ['oardefault', 'hqdefault']) try { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000), r = await fetch(`https://wsrv.nl/?url=${encodeURIComponent(`i.ytimg.com/vi/${p.youtube}/${n}.jpg`)}&w=640&output=webp`, { signal: c.signal }); clearTimeout(t); if (!r.ok) continue; const b = await r.blob(), bm = await createImageBitmap(b); if (bm.width > 120) return { path: `assets/thumbs/${p.youtube}.webp`, bytes: new Uint8Array(await b.arrayBuffer()) }; } catch {} return null; }
$('#saveshow').addEventListener('click', async e => {
  const im = [], bad = []; if (V.off.size >= D.projects.length) { toast('Keep at least one video on the website.'); return; }
  if (await run(e.target, async () => { if (!demo) for (const id of V.opening) { const p = pj(id); if (!p || p.thumb) continue; const g = await grab(p); g ? im.push(g) : bad.push(p.title); } if (bad.length) throw new Error(`The picture of "${bad[0]}" could not be read from YouTube. Open it in Projects, add a cover image, then choose it here.`); const got = new Map(im.map(g => [g.path, 1])); await commit(d => { applyShow(d); d.projects.forEach(p => { const k = `assets/thumbs/${p.youtube}.webp`; if (!p.thumb && got.has(k)) p.thumb = k; }); }, 'Choose what appears where', ...im); }, LIVE)) { readShow(); rows(); shows(); }
});

/* ---------- versions and copies ---------- */
const okData = d => d && Array.isArray(d.projects) && d.sections && d.contacts && d.about;
async function versions() {
  const box = $('#vers'); if (demo) { box.replaceChildren(el('p', '', 'Earlier versions appear here after you sign in.')); return; } box.replaceChildren(el('p', '', 'Loading...'));
  try {
    const l = await gh(`/commits?path=${PATH}&per_page=15`); box.replaceChildren(...l.map((c, i) => {
      const r = el('div', 'row'), t = el('div', 't'); t.append(el('b', '', c.commit.message.split('\n')[0]), el('small', '', new Date(c.commit.committer.date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }))); r.append(t); if (!i) { r.append(el('small', '', 'Now')); return r; }
      const b = el('button', 'edit', 'Return to this'); b.addEventListener('click', async () => { if (b.dataset.sure !== '1') { b.dataset.sure = 1; b.textContent = 'Press again'; return; } if (await run(b, async () => { const f = await gh(`/contents/${PATH}?ref=${c.sha}`), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(f.content.replace(/\s/g, '')), z => z.charCodeAt(0)))); if (!okData(o)) throw new Error('This version could not be read.'); await commit(d => { const t = d.text; Object.keys(d).forEach(k => delete d[k]); Object.assign(d, o); d.text = { ...t, ...o.text }; }, `Return to ${c.commit.message.split('\n')[0]}`); }, LIVE)) { blank(); all(); versions(); } }); r.append(b); return r;
    }));
  } catch (e) { box.replaceChildren(el('p', '', e instanceof TypeError ? 'No connection to GitHub. Check your internet and try again.' : e.message)); }
}
$('#down').addEventListener('click', () => { const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: 'application/json' })); a.download = `my-website-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
$('#up').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; let o; try { o = JSON.parse(await f.text()); } catch {} e.target.value = ''; if (!okData(o)) { toast('This file is not a copy of your website.'); return; } if (!confirm('Replace everything on the website with this copy?')) return; if (await run(e.target, () => commit(d => { const t = d.text; Object.keys(d).forEach(k => delete d[k]); Object.assign(d, o); d.text = { ...t, ...o.text }; }, 'Bring back a copy'), LIVE)) { blank(); all(); } });

const inp = (v, ph, set) => { const i = el('input'); i.value = v || ''; i.placeholder = ph; i.setAttribute('aria-label', ph); i.addEventListener('input', () => set(i.value)); return i; };
const rm = (l, fn) => { const b = el('button', 'ib'); b.type = 'button'; b.append(icon('M3 3l10 10M13 3L3 13')); b.setAttribute('aria-label', l); b.addEventListener('click', fn); return b; };
let C, A, K, L = [];
const cats = () => $('#cats').replaceChildren(...Object.entries(C).map(([k, s]) => {
  const g = el('div', 'cg'); { const n = el('label', '', `Name of this type of work`); n.append(inp(s.label, 'Type of work', v => s.label = v)); g.append(n); } g.append(...s.categories.map(c => { const r = el('div', 'cr'); r.append(inp(c.label, 'Category name', v => c.label = v), rm(`Remove ${c.label}`, () => { if (D.projects.some(p => p.section === k && p.category === c.id)) { toast('This category still has projects. Move them to another one first.'); return; } s.categories = s.categories.filter(x => x !== c); cats(); })); return r; }));
  const a = el('button', 'link', 'Add a category'); a.type = 'button'; a.style.justifySelf = 'start'; a.addEventListener('click', () => { s.categories.push({ id: 'c' + Date.now().toString(36), label: '' }); cats(); }); g.append(a); return g;
}));
$('#savecats').addEventListener('click', async e => { if (Object.values(C).some(s => !s.label.trim())) { toast('Each type of work needs a name.'); return; } for (const s of Object.values(C)) s.categories = s.categories.filter(c => c.label.trim()); if (await run(e.target, () => commit(d => { d.sections = C; }, 'Update categories'), LIVE)) all(); });
$('#saveabout').addEventListener('click', e => { A.title = $('#a-title').value.trim(); A.text = $('#a-text').value.trim(); A.since = $('#a-since').value || A.since; const h = hides(); run(e.target, () => commit(d => { d.about = A; d.hide = h; }, 'Update about'), LIVE); });
['a-title', 'a-text', 'a-since', 's-about', 's-skills'].forEach(k => $('#' + k).addEventListener('input', push));
/* people paste links in many shapes: with or without https, a wa.me link, a number that starts with 0 */
const tidy = v => { v = v.trim(); return !v || /^https?:\/\//i.test(v) ? v : 'https://' + v.replace(/^\/+/, ''); }, okUrl = v => { try { return !v || new URL(v).hostname.includes('.'); } catch { return false; } };
$('#savecons').addEventListener('click', async e => {
  const o = { ...K, more: K.more.filter(m => m.label.trim() || m.url.trim()).map(m => ({ label: m.label.trim(), url: tidy(m.url) })) }; let n = (o.whatsapp || '').replace(/^.*wa\.me\//, '').replace(/\D/g, '').replace(/^00/, ''); if (/^01\d{9}$/.test(n)) n = '2' + n; o.whatsapp = n;
  if (n && n.length < 10) { toast('The WhatsApp number looks too short. Write it with the country code, like 201001234567.'); return; } if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) { toast('This email address does not look right.'); return; }
  for (const [k, l] of CONS.slice(2)) { o[k] = tidy(o[k] || ''); if (!okUrl(o[k])) { toast(`The ${l} does not look right.`); return; } } if (o.more.some(m => !m.label || !m.url || !okUrl(m.url))) { toast('Each extra link needs a name and a working address.'); return; }
  if (await run(e.target, () => commit(d => { d.contacts = o; }, 'Update contacts'), LIVE)) { K = structuredClone(D.contacts); K.more ||= []; cons(); push(); }
});
const CONS = [['whatsapp', 'WhatsApp number'], ['email', 'Email'], ['instagram', 'Instagram link'], ['youtube', 'YouTube link'], ['behance', 'Behance link'], ['linkedin', 'LinkedIn link'], ['facebook', 'Facebook link']];
function cons() {
  $('#cons').replaceChildren(...CONS.map(([k, l]) => { const b = el('label', '', l), i = inp(K[k], '', v => { K[k] = v.trim(); push(); }); i.removeAttribute('aria-label'); i.inputMode = k === 'whatsapp' ? 'tel' : k === 'email' ? 'email' : 'url'; b.append(i); return b; }));
  $('#more').replaceChildren(...K.more.map(m => { const r = el('div', 'cr'); r.append(inp(m.label, 'Name, like TikTok', v => { m.label = v; push(); }), inp(m.url, 'Link', v => { m.url = v; push(); }), rm(`Remove ${m.label || 'link'}`, () => { K.more = K.more.filter(x => x !== m); cons(); push(); })); return r; }));
}
$('#addmore').addEventListener('click', () => { K.more.push({ label: '', url: '' }); cons(); $('#more .cr:last-child input').focus(); });

/* ---------- clients ---------- */
const shrink = async (f, max, type) => { const bm = await createImageBitmap(f), k = Math.min(1, max / Math.max(bm.width, bm.height)), c = el('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, type, .9)); return { bytes: new Uint8Array(await b.arrayBuffer()), url: URL.createObjectURL(b) }; };
const clis = () => $('#clis').replaceChildren(...L.map((c, n) => {
  const r = el('div', 'er'), s = c.url || (c.logo && (c.logo.startsWith('blob:') ? c.logo : '../' + c.logo)), f = el('input'), l = el('label', 'edit up', c.logo || c.url ? 'Change logo' : 'Add logo'); if (s) { const i = el('img'); i.src = s; i.alt = ''; r.append(i); } f.type = 'file'; f.accept = 'image/*'; f.hidden = true; l.append(f);
  f.addEventListener('change', async () => { try { const p = await shrink(f.files[0], 500, 'image/png'); c.bytes = p.bytes; c.url = p.url; clis(); push(); } catch { toast('This image could not be opened. Try a JPG or PNG.'); } });
  const up = el('button', 'ib'); up.type = 'button'; up.append(icon('M8 13V3M4 7l4-4 4 4')); up.setAttribute('aria-label', `Move ${c.name || 'client'} up`); up.disabled = !n; up.addEventListener('click', () => { [L[n - 1], L[n]] = [L[n], L[n - 1]]; clis(); push(); });
  r.append(inp(c.name, 'Client name', v => { c.name = v; push(); }), l, up, rm(`Remove ${c.name || 'client'}`, () => { L = L.filter(x => x !== c); clis(); push(); })); return r;
}));
$('#addcli').addEventListener('click', () => { L.push({ name: '' }); clis(); $('#clis .er:last-child input').focus(); });
$('#saveclis').addEventListener('click', async e => {
  const l = L.filter(c => c.name.trim() || c.logo || c.url), im = []; if (l.some(c => !c.name.trim())) { toast('Write the name of each client, even if it has a logo.'); return; }
  const o = l.map((c, i) => { const x = { name: c.name.trim() }; if (c.bytes) { x.logo = `assets/uploads/client-${Date.now().toString(36)}${i}.png`; im.push({ path: x.logo, bytes: c.bytes }); if (demo) x.logo = c.url; } else if (c.logo) x.logo = c.logo; return x; });
  if (await run(e.target, () => commit(d => { d.clients = o; }, 'Update clients', ...im), LIVE)) { L = structuredClone(D.clients); clis(); push(); }
});
function all() {
  rows(); draw(); C = structuredClone(D.sections); A = structuredClone(D.about); K = structuredClone(D.contacts); K.more ||= []; L = structuredClone(D.clients || []); TXT = { ...D.text }; unsaved(false); readShow(); cats(); cons(); clis(); texts();
  $('#a-since').value = A.since || ''; $('#a-title').value = A.title; $('#a-text').value = A.text; ['skills', 'about'].forEach(k => $('#s-' + k).checked = !(D.hide || []).includes(k)); if (fr) push();
}
})();

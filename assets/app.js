/* VPTH 7342 course site. All course content comes from content.json, which instructors edit on admin.html. */
"use strict";
let C = null;
const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = s => String(s || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
const day = iso => iso ? new Date(iso + 'T12:00:00') : null;
function fmt(iso, withDay) {
  const d = day(iso); if (!d) return '';
  return d.toLocaleDateString('en-US', withDay ? { weekday: 'long', month: 'long', day: 'numeric' } : { month: 'long', day: 'numeric' });
}
const who = codes => String(codes || '').split(/\s*,\s*/).filter(Boolean).map(c => (C.course.instructors || {})[c] || c).join(' and ');
const lec = n => C.lectures.find(l => l.id === +n);
const lab = n => C.labs.find(l => l.id === +n);
const exam = n => C.exams.find(e => e.id === +n);
const weekOf = pred => C.modules.findIndex(pred) + 1;
const weekOfLecture = n => weekOf(m => m.type === 'week' && m.lectures.includes(+n));
const weekOfLab = n => weekOf(m => m.type === 'week' && m.lab === +n);
const weekOfExam = n => weekOf(m => m.type === 'exam' && m.exam === +n);
const isExternal = url => /^https?:\/\//i.test(url);
const linkAttrs = url => isExternal(url) ? ' target="_blank" rel="noopener"' : '';
const newTab = url => isExternal(url) ? ' (opens in a new tab)' : '';
function moduleDate(m) { return m.type === 'exam' ? exam(m.exam)?.date : lab(m.lab)?.date; }
function moduleTitle(m) { return m.type === 'exam' ? exam(m.exam)?.title : lab(m.lab)?.title; }

function currentWeek() {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  let cur = 0;
  C.modules.forEach((m, i) => { const d = day(moduleDate(m)); if (d && (d - today) / 864e5 <= 3) cur = i + 1; });
  const last = day(moduleDate(C.modules[C.modules.length - 1]));
  const first = day(moduleDate(C.modules[0]));
  if (!first || today < new Date(first - 10 * 864e5) || today > new Date(+last + 3 * 864e5)) return 0;
  return cur;
}

/* ---------- navigation ---------- */
function setNav(items) {
  const nav = $('#nav');
  nav.innerHTML = items.map(it => `<li class="${it.sub ? 'sub' : ''}"><a href="${esc(it.href)}"${it.on ? ' aria-current="page"' : ''}${linkAttrs(it.href)}>${esc(it.label)}</a></li>`).join('');
}
function baseNav(active, extra = []) {
  const items = [{ label: 'All weeks', href: '#home', on: active === 'home' }, ...extra,
    { label: 'Exams', href: '#exams', on: active === 'exams' },
    { label: 'Resources', href: '#resources', on: active === 'resources' },
    { label: 'Lab practice stations', href: 'practice.html' }];
  setNav(items);
}
function page(title, html) { document.title = `${title} · ${C.course.code}`; view.innerHTML = html; }
const back = (href, label) => `<a class="back" href="${href}">← ${esc(label)}</a>`;

/* ---------- tiles ---------- */
function moduleTile(m, i, cur) {
  const wk = i + 1;
  if (m.type === 'exam') {
    const e = exam(m.exam);
    return `<a class="tile exam${cur === wk ? ' current' : ''}" href="#week-${wk}"><div class="box"><div class="k">Week ${wk} · ${esc(e.title)}</div><div class="t">${esc(e.covers)}</div><div class="d">${esc(fmt(e.date, true))}${e.time ? ' · ' + esc(e.time) : ''}</div></div><div class="go">Exam details →</div></a>`;
  }
  const L = lab(m.lab);
  const lr = m.lectures.length > 1 ? `Lectures ${m.lectures[0]}–${m.lectures[m.lectures.length - 1]}` : `Lecture ${m.lectures[0]}`;
  return `<a class="tile${cur === wk ? ' current' : ''}" href="#week-${wk}"><div class="box"><div class="k">Week ${wk} · Lab ${L.id}</div><div class="t">${esc(L.title)}</div><div class="d">${lr} · Lab ${esc(fmt(L.date))}</div></div><div class="go">Open week →</div></a>`;
}

/* ---------- views ---------- */
function home() {
  baseNav('home');
  const cur = currentWeek();
  const nL = C.labs.length, nLec = C.lectures.length, nE = C.exams.length;
  page('All weeks', `<h1>All weeks</h1>
   <p class="sub">${esc(C.course.term)} · ${nL} labs · ${nLec} lectures · ${nE} exams</p>
   ${C.course.notice ? `<div class="info">${esc(C.course.notice)}</div>` : ''}
   <div class="legend" style="margin-top:22px"><span><i style="background:var(--red)"></i>Week with a lab</span><span><i style="background:var(--gold)"></i>Exam week</span></div>
   <div class="tiles">${C.modules.map((m, i) => moduleTile(m, i, cur)).join('')}</div>`);
}

function week(wk) {
  const m = C.modules[wk - 1]; if (!m) return notFound();
  if (m.type === 'exam') return examPage(m.exam);
  const L = lab(m.lab);
  baseNav('', [{ label: `Week ${wk}`, href: `#week-${wk}`, on: true, sub: true }]);
  const cards = m.lectures.map(n => { const l = lec(n); return `<a class="tile" href="#lecture-${n}"><div class="box"><div class="k">Lecture ${n}</div><div class="t">${esc(l.title)}</div><div class="d">${esc(fmt(l.date, true))}</div></div><div class="go">Open lecture →</div></a>`; }).join('')
    + `<a class="tile lab" href="#lab-${L.id}"><div class="box"><div class="k">Lab ${L.id}</div><div class="t">${esc(L.title)}</div><div class="d">${esc(fmt(L.date, true))}</div></div><div class="go">Open lab →</div></a>`;
  page(`Week ${wk}`, `<h1>Week ${wk} · ${esc(L.title)}</h1>${back('#home', 'Back to all weeks')}
   <div class="info">Lab ${L.id} is on ${esc(fmt(L.date, true))}. Go through ${m.lectures.length > 1 ? 'the lectures' : 'the lecture'} before lab.</div>
   <h2 class="section-title">This week</h2><div class="tiles three">${cards}</div>`);
}

function objectivesList(list) { return list && list.length ? `<p><b>By the end you should be able to:</b></p><ul>${list.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''; }
function jump(ids) { return `<nav class="jump" aria-label="Sections on this page">${ids.map(([id, l]) => `<a href="#" data-jump="${id}">${l}</a>`).join('')}</nav>`; }

/* Podcast: an uploaded audio file plays in a native player; an Echo360 or Box link is embedded. */
function podcastKind(u) {
  if (!u) return '';
  if (/\.(mp3|m4a|aac|ogg|oga|wav)(\?|$)/i.test(u) || /\/shared\/static\//.test(u)) return 'audio';
  if (/echo360\.(org|com|net\.au|ca)/i.test(u)) return 'echo';
  if (/\.box\.com\/s\//i.test(u)) return 'box';
  return 'link';
}
function embedSrc(u, kind) {
  if (kind === 'box') return u.replace(/\.box\.com\/s\//i, '.box.com/embed/s/') + (u.includes('?') ? '&' : '?') + 'showParentPath=false&showItemFeedActions=false';
  return u;
}
function podcastBlock(l) {
  const u = l.podcast, kind = podcastKind(u);
  if (!u) return `<p class="empty">The podcast for this lecture has not been posted yet.</p>`;
  let h = `<p>An AI-generated audio review of this lecture, checked by the instructor. The slides and textbook remain the authoritative source.</p>`;
  if (kind === 'audio') {
    h += `<div class="pod"><audio id="pod-audio" controls preload="metadata" src="${esc(u)}">Your browser cannot play this audio. Use the download link below.</audio>
      <div class="pod-row"><span class="pod-lbl" id="spd-lbl">Speed</span><div class="spd" role="group" aria-labelledby="spd-lbl">${[0.75, 1, 1.25, 1.5, 2].map(r => `<button type="button" class="spd-b" data-rate="${r}" aria-pressed="${r === 1}">${r}×</button>`).join('')}</div>
      <a class="btn alt" href="${esc(u)}" download>Download the audio</a></div></div>`;
  } else if (kind === 'echo' || kind === 'box') {
    const site = kind === 'echo' ? 'Echo360' : 'Box', open = kind === 'echo' ? u.replace(/\?.*$/, '') : u;
    h += `<div class="pod-frame${kind === 'echo' ? ' echo' : ''}"><iframe src="${esc(embedSrc(u, kind))}" title="Lecture ${l.id} podcast: ${esc(l.title)} (${site} player)" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
      <p class="note">${kind === 'echo' ? 'Use the control bar at the bottom of the player to play or pause, skip back or forward, change the speed, and turn on captions. With a keyboard, press Tab to move into the player and Space to play or pause.' : 'Use the play button in the player above.'}</p>
      <div class="pod-tools" role="group" aria-label="Podcast options"><a class="btn alt" href="${esc(open)}" target="_blank" rel="noopener">Open in ${site}<span class="sr"> (opens in a new tab)</span> ↗</a>${l.transcript ? `<button type="button" class="btn alt" id="pod-tr-btn" aria-controls="pod-tr">Read the transcript</button>` : ''}</div>`;
  } else {
    h += `<p><a href="${esc(u)}"${linkAttrs(u)}>Listen to the Lecture ${l.id} podcast${newTab(u)}</a></p>`;
  }
  h += transcriptBlock(l);
  return h;
}
function transcriptBlock(l) {
  const t = l.transcript;
  if (!t) return `<p class="note" style="margin-top:12px">A transcript will be posted here.</p>`;
  const text = /\.(txt|vtt|md)(\?|$)/i.test(t) && !isExternal(t);
  return `<details class="tr" id="pod-tr" ${text ? 'data-src="' + esc(t) + '"' : ''}><summary>Read the transcript</summary><div class="tr-body" tabindex="0" role="region" aria-label="Transcript">${text ? '<p class="empty">Loading…</p>' : `<p><a href="${esc(t)}"${linkAttrs(t)}>Open the transcript${newTab(t)}</a></p>`}</div></details>
    <p style="margin-top:8px"><a href="${esc(t)}" download${linkAttrs(t)}>Download the transcript</a></p>`;
}
function vttToParas(raw) {
  const isVtt = /^WEBVTT/.test(raw.trim());
  if (!isVtt) return raw.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  const lines = raw.replace(/\r/g, '').split('\n').filter(x => x && !/^WEBVTT|^NOTE|-->|^\d+$/.test(x.trim())).map(x => x.replace(/<[^>]+>/g, '').trim());
  const out = []; let cur = '', speaker = '';
  lines.forEach(x => { const m = x.match(/^([^:]{2,30}):\s(.*)$/); if (m && m[1] !== speaker) { if (cur) out.push(cur); speaker = m[1]; cur = x; } else { cur += (cur ? ' ' : '') + (m ? m[2] : x); if (cur.length > 700 && /[.?!]$/.test(cur)) { out.push(cur); cur = ''; } } });
  if (cur) out.push(cur);
  return out;
}
function wirePodcast() {
  const tb = $('#pod-tr-btn'), tr = $('#pod-tr');
  if (tb && tr) tb.addEventListener('click', () => { tr.open = true; tr.querySelector('summary').focus(); });
  const a = $('#pod-audio');
  if (a) view.querySelectorAll('.spd-b').forEach(b => b.addEventListener('click', () => { a.playbackRate = +b.dataset.rate; view.querySelectorAll('.spd-b').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
  const d = view.querySelector('details.tr[data-src]');
  if (d) d.addEventListener('toggle', () => {
    if (!d.open || d.dataset.loaded) return; d.dataset.loaded = 1;
    fetch(d.dataset.src, { cache: 'no-cache' }).then(r => r.ok ? r.text() : Promise.reject(r.status))
      .then(t => { d.querySelector('.tr-body').innerHTML = vttToParas(t).map(p => `<p>${esc(p)}</p>`).join(''); })
      .catch(() => { d.querySelector('.tr-body').innerHTML = '<p class="empty">The transcript could not load. Use the download link.</p>'; });
  });
}

function lecture(n) {
  const l = lec(n); if (!l) return notFound();
  const wk = weekOfLecture(n);
  baseNav('', [{ label: `Week ${wk}`, href: `#week-${wk}`, sub: true }, { label: `Lecture ${n}`, href: `#lecture-${n}`, on: true, sub: true }]);
  page(`Lecture ${n}: ${l.title}`, `<h1>Lecture ${n} · ${esc(l.title)}</h1>${back(`#week-${wk}`, `Back to Week ${wk}`)}
   ${jump([['s-intro', 'Introduction'], ['s-slides', 'Slides'], ['s-rec', 'Recording'], ['s-pod', 'Podcast'], ['s-fc', 'Flashcards'], ['s-quiz', 'Quiz']])}
   <section class="sec" id="s-intro" aria-labelledby="h-intro"><h2 id="h-intro">Introduction</h2>
     <p>${esc(who(l.instructors))} · ${esc(fmt(l.date, true))}${l.reading ? ` · Reading: Zachary, <i>Pathologic Basis of Veterinary Disease</i>, 7th ed., ${esc(l.reading.replace(/^PBVD\s*/, ''))}` : ''}</p>
     ${paras(l.intro)}${objectivesList(l.objectives)}</section>
   <section class="sec" id="s-slides" aria-labelledby="h-slides"><h2 id="h-slides">Slides</h2>
     ${l.slides ? `<p><a href="${esc(l.slides)}"${linkAttrs(l.slides)}>Lecture ${n} slides${newTab(l.slides)}</a></p>` : '<p class="empty">The slides have not been posted yet.</p>'}</section>
   <section class="sec" id="s-rec" aria-labelledby="h-rec"><h2 id="h-rec">Recording</h2>
     ${l.recording ? `<p><a href="${esc(l.recording)}"${linkAttrs(l.recording)}>Lecture ${n} recording${newTab(l.recording)}</a></p><p class="note">Captions are under the CC button in the player.</p>` : '<p class="empty">The recording will be linked here after the lecture.</p>'}</section>
   <section class="sec" id="s-pod" aria-labelledby="h-pod"><h2 id="h-pod">Podcast</h2>${podcastBlock(l)}</section>
   <section class="sec" id="s-fc" aria-labelledby="h-fc"><h2 id="h-fc">Flashcards</h2><div id="fc-mount"></div></section>
   <section class="sec" id="s-quiz" aria-labelledby="h-quiz"><h2 id="h-quiz">Quiz</h2><div id="quiz-mount"></div></section>`);
  wirePodcast();
  flashcards($('#fc-mount'), l.flashcards || []);
  quiz($('#quiz-mount'), l.quiz || [], `Lecture ${n}`);
}

function handoutBlock(L) {
  if (!L.handout) return `<p class="empty">The handout for this lab has not been posted yet.</p>`;
  const ext = (L.handout.split('.').pop() || '').toLowerCase();
  const kind = ext === 'pdf' ? 'PDF' : (ext === 'docx' || ext === 'doc') ? 'Word' : ext.toUpperCase();
  return `<div class="file"><span class="ic ${ext === 'pdf' ? 'pdf' : ''}" aria-hidden="true">${esc(ext.toUpperCase())}</span>
    <div class="fn"><b>Lab ${L.id} handout · ${esc(L.title)}</b><span>${L.handoutPdf ? 'PDF to print or annotate on a tablet, or ' : ''}${kind} file to type into. Both have space for your answers.</span></div>
    <span class="dl">${L.handoutPdf ? `<a class="btn" href="${esc(L.handoutPdf)}" download>Download PDF</a>` : ''}<a class="btn${L.handoutPdf ? ' alt' : ''}" href="${esc(L.handout)}" download>Download ${kind === 'Word' ? 'Word' : 'the handout'}</a></span></div>
    ${L.handoutPage ? `<div id="ho-mount" class="ho" aria-live="polite"><p class="empty">Loading the handout preview…</p></div>` : ''}`;
}
/* Web preview of the handout, drawn from the same file that builds the Word download. */
function renderHandout(el, d) {
  const figs = f => !f || !f.length ? '' : `<div class="ho-figs${f.length === 1 ? ' one' : ''}">${f.map(x => `<figure><a href="${esc(x.src)}" target="_blank" rel="noopener"><img src="${esc(x.src)}" alt="${esc(x.cap)}" width="${x.w}" height="${x.h}" loading="lazy"></a><figcaption>${esc(x.cap)}</figcaption></figure>`).join('')}</div>`;
  const qs = (list, start) => !list || !list.length ? '' : `<ol class="ho-qs" start="${start}">${list.map(q => `<li>${esc(q)}</li>`).join('')}</ol>`;
  let h = `<p class="ho-note">Preview of the handout. Write your answers in the Word file or on the printout.</p>`;
  for (const b of d.blocks) {
    if (b.kind === 'section') h += `<h3 class="ho-sec">${esc(b.title)}</h3>${(b.text || []).map(t => `<p>${esc(t)}</p>`).join('')}`;
    else if (b.kind === 'note') h += `<div class="ho-box"><b>${esc(b.title)}</b>${(b.text || []).map(t => `<p>${esc(t)}</p>`).join('')}${(b.items || []).length ? `<ul>${b.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div>`;
    else if (b.kind === 'figs') h += figs(b.figs);
    else if (b.kind === 'case') {
      let n = (b.qs || []).length + 1;
      h += `<article class="ho-case"><h4>${esc(b.title)}</h4>${b.id ? `<p class="ho-id">Case ID: ${esc(b.id)}</p>` : ''}${b.history ? `<p><b>History:</b> ${esc(b.history)}</p>` : ''}
        ${(b.text || []).map(t => `<p>${esc(t)}</p>`).join('')}
        ${b.table ? `<div class="ho-tbl"><table><thead><tr>${b.table.head.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
        ${figs(b.figs)}${qs(b.qs, 1)}
        ${(b.after || []).map(a => { const out = `${a.text ? `<p><i>${esc(a.text)}</i></p>` : ''}${figs(a.figs)}${qs(a.qs, n)}`; n += (a.qs || []).length; return out; }).join('')}</article>`;
    }
  }
  h += `<details class="ho-ref"><summary>Quick reference: CLASS-C, distribution, DDDEMT, CHHANGS</summary>${d.quickref.map(q => `<div><b>${esc(q.title)}</b><ul>${q.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</details>`;
  el.innerHTML = h;
}
function practiceBlock(L) {
  const items = L.practice || [];
  if (!items.length) return '<p class="empty">Interactive practice for this lab is coming.</p>';
  return `<p>Pick a station. It opens right here.</p>
    <div class="st-pick" role="group" aria-label="Practice stations">${items.map((p, i) => `<button type="button" class="st-btn" data-st="${i}" aria-pressed="${i === 0}">${esc(p.label)}</button>`).join('')}</div>
    <div class="st-stage"><iframe id="st-frame" title="${esc(items[0].label)}" src="${esc(embedUrl(items[0].url))}"></iframe></div>
    <p class="note"><a id="st-full" href="${esc(items[0].url)}" target="_blank" rel="noopener">Open this station full screen (opens in a new tab)</a></p>`;
}
const embedUrl = u => { const m = u.match(/^practice\.html#(.+)$/); return m ? `practice.html?embed=1&station=${encodeURIComponent(m[1])}` : u; };
function wirePractice(L) {
  const fr = $('#st-frame'); if (!fr) return;
  view.querySelectorAll('.st-btn').forEach(b => b.addEventListener('click', () => {
    const p = L.practice[+b.dataset.st];
    view.querySelectorAll('.st-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    fr.style.height = ''; fr.title = p.label; fr.src = embedUrl(p.url); $('#st-full').href = p.url;
  }));
}
window.addEventListener('message', e => {
  const fr = $('#st-frame');
  if (fr && e.source === fr.contentWindow && e.data && typeof e.data.height === 'number') fr.style.height = Math.max(240, Math.ceil(e.data.height) + 8) + 'px';
});
function labPage(n) {
  const L = lab(n); if (!L) return notFound();
  const wk = weekOfLab(n);
  baseNav('', [{ label: `Week ${wk}`, href: `#week-${wk}`, sub: true }, { label: `Lab ${n}`, href: `#lab-${n}`, on: true, sub: true }]);
  page(`Lab ${n}: ${L.title}`, `<h1>Lab ${n} · ${esc(L.title)}</h1>${back(`#week-${wk}`, `Back to Week ${wk}`)}
   ${jump([['s-intro', 'Introduction'], ['s-handout', 'Handout'], ['s-practice', 'Practice'], ['s-turnin', 'Turn in']])}
   <section class="sec" id="s-intro" aria-labelledby="h-intro"><h2 id="h-intro">Introduction</h2>
     <p>${esc(who(L.instructors))} · ${esc(fmt(L.date, true))}</p>${paras(L.intro)}${objectivesList(L.objectives)}</section>
   <section class="sec" id="s-handout" aria-labelledby="h-handout"><h2 id="h-handout">Handout</h2>${handoutBlock(L)}</section>
   <section class="sec" id="s-practice" aria-labelledby="h-practice"><h2 id="h-practice">Practice</h2>${practiceBlock(L)}</section>
   <section class="sec" id="s-turnin" aria-labelledby="h-turnin"><h2 id="h-turnin">Turn in</h2>${paras(L.turnIn) || '<p class="empty">Your instructor will tell you how to turn in the handout.</p>'}</section>`);
  wirePractice(L);
  const m = $('#ho-mount');
  if (m) fetch(L.handoutPage, { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(d => { if ($('#ho-mount') === m) renderHandout(m, d); })
    .catch(() => { m.innerHTML = '<p class="empty">The preview could not load. Use the download above.</p>'; });
}

function examPage(n) {
  const e = exam(n); if (!e) return notFound();
  const wk = weekOfExam(n);
  baseNav('exams', [{ label: `Week ${wk}`, href: `#week-${wk}`, on: true, sub: true }]);
  const labsL = (e.labs || []).map(i => `<li><a href="#lab-${i}">Lab ${i} · ${esc(lab(i)?.title || '')}</a></li>`).join('');
  const lecL = (e.lectures || []).map(i => `<li><a href="#lecture-${i}">Lecture ${i} · ${esc(lec(i)?.title || '')}</a></li>`).join('');
  const pr = (e.practice || []).length ? `<ul>${e.practice.map(p => `<li><a href="${esc(p.url)}"${linkAttrs(p.url)}>${esc(p.label)}${newTab(p.url)}</a></li>`).join('')}</ul>` : '<p class="empty">Review materials will be posted here.</p>';
  page(e.title, `<h1>${esc(e.title)}</h1>${back('#home', 'Back to all weeks')}
   <div class="info">${esc(fmt(e.date, true))}${e.time ? ' · ' + esc(e.time) : ''}. Covers ${esc(e.covers)}.</div>
   ${e.notes ? `<p style="margin-top:14px">${esc(e.notes)}</p>` : ''}
   <section class="sec" style="margin-top:24px"><h2>Review</h2>${pr}</section>
   <section class="sec"><h2>Labs covered</h2><ul class="covers">${labsL}</ul></section>
   <section class="sec"><h2>Lectures covered</h2><ul class="covers">${lecL}</ul></section>`);
}

function examsList() {
  baseNav('exams');
  const cur = currentWeek();
  page('Exams', `<h1>Exams</h1><p class="sub">All exams are in the lab period except the final.</p>
   <div class="tiles" style="margin-top:22px">${C.modules.map((m, i) => m.type === 'exam' ? moduleTile(m, i, cur) : '').join('')}</div>`);
}

function resources() {
  baseNav('resources');
  const items = (C.resources || []).map(r => `<section class="sec"><h2>${esc(r.title)}</h2>${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.url ? `<p style="margin-top:8px"><a href="${esc(r.url)}"${linkAttrs(r.url)}>Open ${esc(r.title)}${newTab(r.url)}</a></p>` : ''}</section>`).join('');
  page('Resources', `<h1>Resources</h1><p class="sub">Guides and materials you will use all semester.</p><div style="margin-top:22px">${items}</div>`);
}

function notFound() { baseNav(''); page('Page not found', `<h1>Page not found</h1><p class="sub">That page does not exist.</p>${back('#home', 'Back to all weeks')}`); }

/* ---------- flashcards ---------- */
function flashcards(el, cards) {
  if (!cards.length) { el.innerHTML = '<p class="empty">Flashcards for this lecture have not been posted yet.</p>'; return; }
  let order = cards.map((_, i) => i), i = 0, flipped = false;
  el.innerHTML = `<div class="fc"><p class="count" aria-live="polite"></p><button type="button" class="card front"></button>
    <div class="row"><button type="button" class="btn alt" data-a="prev">← Previous</button><button type="button" class="btn" data-a="next">Next →</button><button type="button" class="btn alt" data-a="shuffle">Shuffle</button></div></div>`;
  const card = $('.card', el), count = $('.count', el);
  function show() {
    const c = cards[order[i]];
    card.className = 'card' + (flipped ? '' : ' front');
    card.innerHTML = flipped ? `${esc(c.back)}<small>Select to see the term</small>` : `${esc(c.front)}<small>Select to see the answer</small>`;
    card.setAttribute('aria-label', (flipped ? 'Answer: ' + c.back : 'Term: ' + c.front) + '. Select to flip.');
    count.textContent = `Card ${i + 1} of ${cards.length}`;
  }
  card.addEventListener('click', () => { flipped = !flipped; show(); });
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'next') i = (i + 1) % cards.length;
    if (a === 'prev') i = (i - 1 + cards.length) % cards.length;
    if (a === 'shuffle') { order = order.sort(() => Math.random() - .5); i = 0; }
    flipped = false; show();
  });
  show();
}

/* ---------- quiz ---------- */
function quiz(el, qs, label) {
  if (!qs.length) { el.innerHTML = '<p class="empty">The quiz for this lecture has not been posted yet.</p>'; return; }
  let i = 0, score = 0;
  function render() {
    if (i >= qs.length) {
      el.innerHTML = `<div class="quiz"><p class="qh"><span>Finished</span></p><p class="score">${score} / ${qs.length}</p><p>Review the explanations for any you missed, then try again.</p><div class="row"><button type="button" class="btn" data-a="restart">Try again</button></div></div>`;
      return;
    }
    const q = qs[i];
    el.innerHTML = `<div class="quiz"><p class="qh"><span>Question ${i + 1} of ${qs.length}</span><span>Score ${score}</span></p>
      <p class="qt">${esc(q.q)}</p><div class="opts" style="display:grid;gap:8px">${q.options.map((o, k) => `<button type="button" class="opt" data-k="${k}"><span class="k">${'ABCDEFG'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="why" hidden aria-live="polite"></div><div class="row"><button type="button" class="btn" data-a="next" hidden>${i + 1 < qs.length ? 'Next question' : 'See score'}</button></div></div>`;
  }
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'restart') { i = 0; score = 0; render(); return; }
    if (a === 'next') { i++; render(); $('.qt', el)?.focus?.(); return; }
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const q = qs[i], k = +b.dataset.k, right = k === q.answer;
    if (right) score++;
    el.querySelectorAll('.opt').forEach(o => { o.disabled = true; if (+o.dataset.k === q.answer) o.classList.add('correct'); });
    if (!right) b.classList.add('incorrect');
    const why = $('.why', el); why.hidden = false; why.innerHTML = `<b>${right ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why || '')}`;
    const nx = $('[data-a="next"]', el); nx.hidden = false; nx.focus();
  });
  render();
}

/* ---------- router ---------- */
function route() {
  const h = (location.hash || '#home').slice(1);
  let m;
  if (h === 'home' || h === '') home();
  else if ((m = h.match(/^week-(\d+)$/))) week(+m[1]);
  else if ((m = h.match(/^lecture-(\d+)$/))) lecture(+m[1]);
  else if ((m = h.match(/^lab-(\d+)$/))) labPage(+m[1]);
  else if ((m = h.match(/^exam-(\d+)$/))) examPage(+m[1]);
  else if (h === 'exams') examsList();
  else if (h === 'resources') resources();
  else notFound();
  $('#side').classList.remove('open'); $('#menu-btn').setAttribute('aria-expanded', 'false');
  window.scrollTo(0, 0);
  const h1 = $('#view h1'); if (h1) { h1.setAttribute('tabindex', '-1'); if (document.activeElement && document.activeElement !== document.body) h1.focus({ preventScroll: true }); }
}
view.addEventListener('click', e => {
  const j = e.target.closest('[data-jump]'); if (!j) return;
  e.preventDefault(); const t = document.getElementById(j.dataset.jump); if (t) { t.scrollIntoView({ block: 'start' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
});
$('#menu-btn').addEventListener('click', () => { const s = $('#side'); const open = !s.classList.contains('open'); s.classList.toggle('open', open); $('#menu-btn').setAttribute('aria-expanded', String(open)); });

fetch('content.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(data => {
  C = data;
  $('#course-title').textContent = `${C.course.code} · ${C.course.title}`;
  $('#course-term').textContent = `${C.course.term} · Lectures, podcasts and lab practice`;
  $('#site-footer').innerHTML = `${esc(C.course.code)} ${esc(C.course.title)}, ${esc(C.course.school)}, ${esc(C.course.university)}. Instructors: ${esc(Object.values(C.course.instructors || {}).join(' and '))}.`;
  window.addEventListener('hashchange', route);
  route();
}).catch(() => {
  view.innerHTML = '<h1>The course could not load</h1><p class="sub">The course content file (content.json) could not be read. If you opened this page from your computer, open it from the course website instead.</p>';
});

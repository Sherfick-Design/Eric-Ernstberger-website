/* Works + My Collection — add-on for the Eric Ernstberger gallery.
   Loads after catalog.js and app.js and reuses their functions (works, current,
   enter, rest, updateInfo, openPanel, renderOrder). */
(() => {
'use strict';
if (!Array.isArray(window.ARTWORKS) || typeof rest !== 'function') return;

const ALL = works.slice();                       // full catalogue, in site order
const N = ALL.length;
const byId = new Map(ALL.map(w => [w.id, w]));
const KEY = 'ee-favorites';
const q = s => document.querySelector(s);
const esc = escapeHTML;
let favs = [];
try { favs = (JSON.parse(localStorage.getItem(KEY)) || []).filter(id => byId.has(id)); } catch {}
const saveFavs = () => { try { localStorage.setItem(KEY, JSON.stringify(favs)); } catch {} };
const isFav = id => favs.includes(id);
let mode = 'all';                                // 'all' | 'collection' (what the slideshow is showing)
let ovReturn = null;

/* ---------- Works page: three at a time ---------- */
const phone = matchMedia('(max-width: 600px)');
const perPage = () => phone.matches ? 1 : 3;
let first = 0;                                   // index of the first work on the current page

const ov = document.createElement('section');
ov.id = 'overview'; ov.hidden = true; ov.setAttribute('aria-label', 'Works');
ov.innerHTML = `
<header class="ov-top">
  <button class="wordmark" data-ov="home" aria-label="Return to entrance">ERIC <br>ERNSTBERGER<span>SKETCH PRINTS</span></button>
  <nav class="ov-nav" aria-label="Gallery views">
    <button data-ov="slideshow"><span class="long">SLIDESHOW</span><span class="short">SLIDES</span> <span aria-hidden="true">→</span></button>
    <button data-ov="collection"><span class="long">MY </span>COLLECTION <span class="fav-count" aria-label="sketch prints saved">0</span></button>
  </nav>
</header>
<div class="ov-intro">
  <h2 class="ov-heading" tabindex="-1">Works</h2>
  <p class="eyebrow">${pad(N)} SKETCH PRINTS FROM ACRYLIC ORIGINALS</p>
  <p class="ov-hint">Sketch prints are square details that Eric selects from his acrylic originals and prints on their own, so each one brings forward a single passage of a larger work. Use the arrows to browse, and tick “Add to My Collection” on any that catch your eye.</p>
  <p class="ov-empty" role="status" hidden>Your collection is empty. Tick “Add to My Collection” on any sketch print to start one.</p>
</div>
<div class="ov-stage">
  <div class="ov-grid"></div>
  <nav class="ov-pager" aria-label="Browse works">
    <button data-page="-1" aria-label="Previous works"><span aria-hidden="true">↑</span></button>
    <p class="ov-count" role="status" aria-live="polite"></p>
    <button data-page="1" aria-label="Next works"><span aria-hidden="true">↓</span></button>
  </nav>
</div>`;
q('#app').insertBefore(ov, q('.preview-label'));
const grid = ov.querySelector('.ov-grid');

function card(w, i) {
  return `<figure class="ov-card" data-id="${esc(w.id)}">
    <button class="ov-frame" data-open="${esc(w.id)}" aria-label="View ${esc(w.title)} in the slideshow">
      <img src="${esc(w.small || w.image)}" alt="${esc(w.title)} — a sketch print by Eric Ernstberger" width="${+w.width || 1}" height="${+w.height || 1}" decoding="async">
    </button>
    <figcaption>
      <span class="ov-name"><span class="ov-no">${pad(i + 1)}</span><span class="ov-title">${esc(w.title)}</span></span>
      <label class="fav"><input type="checkbox" data-fav="${esc(w.id)}"><span class="fav-label">ADD TO MY COLLECTION</span></label>
    </figcaption>
  </figure>`;
}
function renderPage(dir = 0) {
  const per = perPage();
  first = Math.max(0, Math.min(Math.floor(first / per) * per, Math.floor((N - 1) / per) * per));
  const last = Math.min(first + per, N);
  grid.innerHTML = ALL.slice(first, last).map((w, k) => card(w, first + k)).join('');
  grid.classList.remove('from-up', 'from-down'); void grid.offsetWidth;
  if (dir) grid.classList.add(dir > 0 ? 'from-down' : 'from-up');
  ov.querySelector('.ov-count').innerHTML = (per === 1 ? pad(first + 1) : `${pad(first + 1)}–${pad(last)}`) + ` <span>of ${pad(N)}</span>`;
  ov.querySelector('[data-page="-1"]').disabled = first === 0;
  ov.querySelector('[data-page="1"]').disabled = last >= N;
  sync();
  ALL.slice(last, last + per).forEach(w => { const im = new Image(); im.src = w.small || w.image; });   // preload the next page
}
let lock = 0;
function page(dir) {
  const next = first + dir * perPage();
  if (next < 0 || next >= N || Date.now() < lock) return;
  lock = Date.now() + 350;
  first = next; renderPage(dir);
}
function pageOf(id) { const i = ALL.findIndex(w => w.id === id); if (i >= 0) first = i; }

/* ---------- entry points in the existing page ---------- */
const viewAll = document.createElement('button');
viewAll.className = 'enter enter-all';
viewAll.innerHTML = 'VIEW WORKS <span aria-hidden="true">→</span>';
q('#enter').after(viewAll);

const railNav = document.createElement('div');
railNav.className = 'ee-nav';
railNav.innerHTML = `<button data-ov="open"><span class="long">VIEW </span>WORKS</button>
  <button data-ov="collection"><span class="long">MY </span>COLLECTION <span class="fav-count" aria-label="sketch prints saved">0</span></button>`;
q('.rail-bottom').prepend(railNav);

const favBtn = document.createElement('button');
favBtn.id = 'fav-toggle';
q('.actions').append(favBtn);

const modeLine = document.createElement('p');
modeLine.className = 'eyebrow ee-mode'; modeLine.hidden = true;
modeLine.innerHTML = 'MY COLLECTION <button data-ov="all-works" aria-label="Exit My Collection and show all works">EXIT ×</button>';
q('.work-info').prepend(modeLine);

/* ---------- state sync ---------- */
function sync() {
  document.querySelectorAll('.fav-count').forEach(el => { el.textContent = favs.length; el.classList.toggle('has', favs.length > 0); });
  document.querySelectorAll('[data-fav]').forEach(cb => {
    cb.checked = isFav(cb.dataset.fav);
    cb.closest('.ov-card').classList.toggle('is-fav', cb.checked);
    cb.nextElementSibling.textContent = cb.checked ? 'IN MY COLLECTION' : 'ADD TO MY COLLECTION';
  });
  const w = works[current];
  if (w) {
    const on = isFav(w.id);
    favBtn.setAttribute('aria-pressed', String(on));
    favBtn.innerHTML = on
      ? '<b class="long">IN MY COLLECTION</b><b class="short">SAVED</b> <span aria-hidden="true">✓</span>'
      : '<b class="long">ADD TO MY COLLECTION</b><b class="short">SAVE</b> <span aria-hidden="true">+</span>';
  }
  modeLine.hidden = mode !== 'collection';
}
function toggleFav(id, on = !isFav(id)) {
  favs = on ? (isFav(id) ? favs : [...favs, id]) : favs.filter(x => x !== id);
  saveFavs(); sync();
  q('.ov-empty').hidden = true;
}
const baseUpdateInfo = updateInfo;
updateInfo = function () { baseUpdateInfo(); sync(); };   // keep the rail's collection button in step with the slideshow

/* ---------- navigation ---------- */
function showSlides(list, index, newMode) {
  if (busy) return;
  mode = newMode;
  works.splice(0, works.length, ...list);
  current = Math.max(0, Math.min(index, works.length - 1));
  closeOverview(false);
  if (!entered) enter(); else { rest(); updateInfo(); q('#home').focus(); }
}
function openOverview() {
  ovReturn = document.activeElement;
  if (entered && works[current]) pageOf(works[current].id);   // open on the page holding the work being viewed
  ov.hidden = false; document.body.classList.add('ov-open');
  renderPage(0);
  q('.ov-heading').focus({ preventScroll: true });
}
function closeOverview(restoreFocus = true) {
  if (ov.hidden) return;
  ov.hidden = true; document.body.classList.remove('ov-open');
  if (restoreFocus) ovReturn?.focus();
}
function openCollection() {
  if (!favs.length) { openOverview(); q('.ov-empty').hidden = false; return; }
  showSlides(favs.map(id => byId.get(id)), 0, 'collection');
}
function goHome() {
  closeOverview(false);
  if (mode !== 'all') { mode = 'all'; works.splice(0, works.length, ...ALL); current = 0; }
  if (entered) q('#home').click(); else viewAll.focus();
}

document.addEventListener('click', e => {
  const pg = e.target.closest('[data-page]'); if (pg) return page(Number(pg.dataset.page));
  const t = e.target.closest('[data-ov],[data-open]'); if (!t) return;
  if (t.dataset.open) return showSlides(ALL, ALL.findIndex(w => w.id === t.dataset.open), 'all');
  switch (t.dataset.ov) {
    case 'open': return openOverview();
    case 'collection': return openCollection();
    case 'slideshow': {
      if (mode === 'all' && entered) return closeOverview();
      return showSlides(ALL, first, 'all');                 // start the slideshow at the first work on screen
    }
    case 'all-works': { const here = works[current]?.id; return showSlides(ALL, ALL.findIndex(w => w.id === here), 'all'); }
    case 'home': return goHome();
  }
});
document.addEventListener('change', e => { const id = e.target.dataset?.fav; if (id) toggleFav(id, e.target.checked); });
viewAll.addEventListener('click', () => { first = 0; openOverview(); });
favBtn.addEventListener('click', () => { const w = works[current]; if (w) toggleFav(w.id); });
q('#home').addEventListener('click', () => {           // back to the entrance: slideshow returns to all works
  if (mode !== 'all') { mode = 'all'; works.splice(0, works.length, ...ALL); current = 0; sync(); }
  viewAll.focus();                                     // app.js focuses the hidden Enter button; move focus to View Works instead
});

/* Mouse wheel, trackpad and swipe move between pages on the Works page. */
const stage = ov.querySelector('.ov-stage');
let wheelSum = 0, wheelTimer;
stage.addEventListener('wheel', e => {
  e.preventDefault();
  wheelSum += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  clearTimeout(wheelTimer); wheelTimer = setTimeout(() => { wheelSum = 0; }, 200);
  if (Math.abs(wheelSum) > 60) { page(wheelSum > 0 ? 1 : -1); wheelSum = 0; }
}, { passive: false });
let touch = null;
stage.addEventListener('touchstart', e => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY }; }, { passive: true });
stage.addEventListener('touchend', e => {
  if (!touch) return; const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y; touch = null;
  const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
  if (Math.abs(d) > 45) page(d < 0 ? 1 : -1);
});
phone.addEventListener('change', () => { if (!ov.hidden) renderPage(0); });

/* While the Works page is open, the slideshow behind it ignores the keyboard; arrows page through works instead. */
window.addEventListener('keydown', e => {
  if (ov.hidden || panel.open) return;
  e.stopPropagation();
  const onControl = /INPUT|BUTTON/.test(e.target.tagName);
  if (e.key === 'Escape') { e.preventDefault(); return entered ? closeOverview() : goHome(); }
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !onControl)) { e.preventDefault(); page(1); }
  if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); page(-1); }
  if (e.key === 'Home') { e.preventDefault(); first = 0; renderPage(-1); }
  if (e.key === 'End') { e.preventDefault(); first = N - 1; renderPage(1); }
}, true);

sync();
})();

/* View All + My Collection — add-on for the Eric Ernstberger gallery.
   Loads after catalog.js and app.js and reuses their functions (works, current,
   enter, rest, updateInfo, openPanel, renderOrder). app.js is not modified. */
(() => {
'use strict';
if (!Array.isArray(window.ARTWORKS) || typeof rest !== 'function') return;

const ALL = works.slice();                       // full catalogue, in site order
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

/* ---------- View All page ---------- */
const ov = document.createElement('section');
ov.id = 'overview'; ov.hidden = true; ov.setAttribute('aria-label', 'All paintings');
ov.innerHTML = `
<header class="ov-top">
  <button class="wordmark" data-ov="home" aria-label="Return to entrance">ERIC <br>ERNSTBERGER<span>PAINTINGS</span></button>
  <nav class="ov-nav" aria-label="Gallery views">
    <button data-ov="slideshow"><span class="long">SLIDESHOW</span><span class="short">SLIDES</span> <span aria-hidden="true">→</span></button>
    <button data-ov="collection"><span class="long">MY </span>COLLECTION <span class="fav-count" aria-label="paintings saved">0</span></button>
  </nav>
</header>
<div class="ov-intro">
  <h2 class="ov-heading" tabindex="-1">All Works</h2>
  <p class="eyebrow">${pad(ALL.length)} PAINTINGS</p>
  <p class="ov-hint">Scroll through every painting. Tick <em>Add to favorites</em> on anything that catches your eye; it is saved to My Collection, where you can see each piece in full and order a print.</p>
  <p class="ov-empty" role="status" hidden>Your collection is empty. Tick “Add to favorites” on any painting below to start one.</p>
</div>
<div class="ov-grid">${ALL.map((w, i) => `
  <figure class="ov-card" data-id="${esc(w.id)}">
    <button class="ov-frame" data-open="${esc(w.id)}" aria-label="View ${esc(w.title)} in the gallery">
      <img src="${esc(w.small || w.image)}" alt="${esc(w.title)} — a painting by Eric Ernstberger" width="${+w.width || 1}" height="${+w.height || 1}" loading="lazy" decoding="async">
    </button>
    <figcaption>
      <span class="ov-name"><span class="ov-no">${pad(i + 1)}</span><span class="ov-title">${esc(w.title)}</span></span>
      <label class="fav"><input type="checkbox" data-fav="${esc(w.id)}"><span>ADD TO FAVORITES</span></label>
    </figcaption>
  </figure>`).join('')}
</div>`;
q('#app').insertBefore(ov, q('.preview-label'));

/* ---------- entry points in the existing page ---------- */
const viewAll = document.createElement('button');
viewAll.className = 'enter enter-all';
viewAll.innerHTML = 'VIEW ALL WORKS <span aria-hidden="true">→</span>';
q('#enter').after(viewAll);

const railNav = document.createElement('div');
railNav.className = 'ee-nav';
railNav.innerHTML = `<button data-ov="open"><span class="long">VIEW </span>ALL</button>
  <button data-ov="collection"><span class="long">MY </span>COLLECTION <span class="fav-count" aria-label="paintings saved">0</span></button>`;
q('.rail-bottom').prepend(railNav);

const favBtn = document.createElement('button');
favBtn.id = 'fav-toggle';
q('.actions').append(favBtn);

const modeLine = document.createElement('p');
modeLine.className = 'eyebrow ee-mode'; modeLine.hidden = true;
modeLine.innerHTML = 'MY COLLECTION <button data-ov="all-works" aria-label="Exit My Collection and show all paintings">EXIT ×</button>';
q('.work-info').prepend(modeLine);

/* ---------- state sync ---------- */
function sync() {
  document.querySelectorAll('.fav-count').forEach(el => { el.textContent = favs.length; el.classList.toggle('has', favs.length > 0); });
  document.querySelectorAll('[data-fav]').forEach(cb => { cb.checked = isFav(cb.dataset.fav); cb.closest('.ov-card').classList.toggle('is-fav', cb.checked); });
  const w = works[current];
  if (w) {
    const on = isFav(w.id);
    favBtn.setAttribute('aria-pressed', String(on));
    favBtn.innerHTML = on ? 'IN MY COLLECTION <span aria-hidden="true">✓</span>' : '<span class="long">ADD TO </span>FAVORITES <span aria-hidden="true">+</span>';
  }
  modeLine.hidden = mode !== 'collection';
}
function toggleFav(id, on = !isFav(id)) {
  favs = on ? (isFav(id) ? favs : [...favs, id]) : favs.filter(x => x !== id);
  saveFavs(); sync();
  q('.ov-empty').hidden = true;
}
const baseUpdateInfo = updateInfo;
updateInfo = function () { baseUpdateInfo(); sync(); };   // keep the rail's favorite button in step with the slideshow

/* ---------- navigation ---------- */
function showSlides(list, index, newMode) {
  if (busy) return;
  mode = newMode;
  works.splice(0, works.length, ...list);
  current = Math.max(0, Math.min(index, works.length - 1));
  closeOverview(false);
  if (!entered) enter(); else { rest(); updateInfo(); q('#home').focus(); }
}
function openOverview(scrollTop) {
  ovReturn = document.activeElement;
  ov.hidden = false; document.body.classList.add('ov-open');
  if (scrollTop) ov.scrollTop = 0;
  sync(); q('.ov-heading').focus({ preventScroll: true });
}
function closeOverview(restoreFocus = true) {
  if (ov.hidden) return;
  ov.hidden = true; document.body.classList.remove('ov-open');
  if (restoreFocus) ovReturn?.focus();
}
function openCollection() {
  if (!favs.length) { openOverview(true); q('.ov-empty').hidden = false; return; }
  showSlides(favs.map(id => byId.get(id)), 0, 'collection');
}
function goHome() {
  closeOverview(false);
  if (mode !== 'all') { mode = 'all'; works.splice(0, works.length, ...ALL); current = 0; }
  if (entered) q('#home').click(); else viewAll.focus();
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-ov],[data-open]'); if (!t) return;
  if (t.dataset.open) return showSlides(ALL, ALL.findIndex(w => w.id === t.dataset.open), 'all');
  switch (t.dataset.ov) {
    case 'open': return openOverview(false);
    case 'collection': return openCollection();
    case 'slideshow': {
      const here = works[current]?.id;
      return mode === 'all' && entered ? closeOverview() : showSlides(ALL, Math.max(0, ALL.findIndex(w => w.id === here)), 'all');
    }
    case 'all-works': { const here = works[current]?.id; return showSlides(ALL, ALL.findIndex(w => w.id === here), 'all'); }
    case 'home': return goHome();
  }
});
document.addEventListener('change', e => { const id = e.target.dataset?.fav; if (id) toggleFav(id, e.target.checked); });
viewAll.addEventListener('click', () => openOverview(true));
favBtn.addEventListener('click', () => { const w = works[current]; if (w) toggleFav(w.id); });
q('#home').addEventListener('click', () => {           // back to the entrance: slideshow returns to all works
  if (mode !== 'all') { mode = 'all'; works.splice(0, works.length, ...ALL); current = 0; sync(); }
  viewAll.focus();                                 // app.js focuses the hidden Enter button; move focus to View All instead
});

/* While View All is open, the slideshow behind it ignores the keyboard (arrows and space scroll the page instead). */
window.addEventListener('keydown', e => {
  if (ov.hidden || panel.open) return;
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); entered ? closeOverview() : goHome(); }
}, true);

sync();
})();

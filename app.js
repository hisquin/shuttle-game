import { shuffle, parse, record, fmt } from './logic.js';
const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
let stats = parse(store.get('dogoma.stats')), next = 1, began = 0, frame = 0, playing = false, last = 0, saved = true;
const cells = Array.from({ length: 25 }, (_, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.disabled = true; b.textContent = '·';
  b.addEventListener('click', () => pick(b));
  b.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key];
    if (d) { e.preventDefault(); cells[i + d]?.focus(); }
  });
  $('grid').append(b); return b;
});
function hud() { $('next').textContent = Math.min(next, 25); $('prog').textContent = `${next - 1}/25`; $('bar').value = next - 1; }
function tick() { $('time').textContent = ((performance.now() - began) / 1000).toFixed(3); frame = requestAnimationFrame(tick); }
function start() {
  cancelAnimationFrame(frame); next = 1; began = 0; playing = true; hud(); $('time').textContent = '0.000';
  shuffle().forEach((n, i) => { const c = cells[i]; c.textContent = n; c.value = n; c.disabled = false; c.className = ''; c.removeAttribute('aria-label'); });
  $('result').hidden = true; $('game').hidden = false; $('start').textContent = 'Restart';
  $('remind').hidden = true; $('update').hidden = true;
}
function pick(b) {
  if (!playing || b.classList.contains('done')) return;
  if (Number(b.value) !== next) { b.classList.add('bad'); $('live').textContent = `Not ${b.value}. Find ${next}.`; setTimeout(() => b.classList.remove('bad'), 300); return; }
  if (next === 1) { began = performance.now(); tick(); }
  b.classList.add('done'); b.setAttribute('aria-label', `${b.value}, found`); next++; hud();
  $('live').textContent = next <= 25 ? `Find ${next}` : 'Complete';
  if (next > 25) finish(performance.now() - began);
}
const list = (el, rows) => el.replaceChildren(...rows.flatMap(([k, v]) => [Object.assign(document.createElement('dt'), { textContent: k }), Object.assign(document.createElement('dd'), { textContent: v })]));
function finish(t) {
  cancelAnimationFrame(frame); playing = false; last = t;
  const best = stats.best, prev = stats.recent[0];
  stats = record(stats, t); saved = store.set('dogoma.stats', JSON.stringify(stats));
  $('final').textContent = fmt(t); $('time').textContent = (t / 1000).toFixed(3);
  $('diff').textContent = best === null ? 'First record set.' : t < best ? `New personal best by ${fmt(best - t)}.` : `${fmt(t - best) === 'None yet' ? '0.000s' : fmt(t - best)} behind your best.`;
  list($('rstats'), [['Personal best', fmt(stats.best)], ['Previous attempt', fmt(prev)], ['Games played', stats.count]]);
  $('shared').textContent = saved ? '' : 'This browser blocked saving, so records will be lost on reload.';
  $('game').hidden = true; $('result').hidden = false; $('rtitle').focus();
  $('start').textContent = 'Start game'; offer();
  if (stats.count % 5 === 0 && canPromote()) showInstall();
}
$('start').onclick = start; $('again').onclick = start;
$('share').onclick = async () => {
  const text = `Dogoma yanjye: ${fmt(last)}. Iyawe? ${location.origin}${location.pathname}`;
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); $('shared').textContent = 'Result copied.'; }
  } catch (e) { if (e.name !== 'AbortError') $('shared').textContent = `Copy this: ${text}`; }
};
$('statsBtn').onclick = () => {
  list($('all'), [['Personal best', fmt(stats.best)], ['Average', fmt(stats.sum / stats.count)], ['Games completed', stats.count]]);
  $('recent').replaceChildren(...stats.recent.map((t) => Object.assign(document.createElement('li'), { textContent: fmt(t) })));
  $('stats').showModal();
};
// Installation
let deferred = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canPromote = () => !standalone && !store.get('dogoma.installed') && (deferred || ios);
function offer() { $('remind').hidden = !canPromote() || playing; }
function showInstall() {
  if (playing || $('install').open) return;
  $('how').textContent = ios ? 'In Safari, tap Share (square with an up arrow), then “Add to Home Screen”, then “Add”.' : '';
  $('doInstall').hidden = !deferred; $('install').showModal();
}
$('install').addEventListener('close', () => { store.set('dogoma.seen', '1'); offer(); });
$('remind').onclick = showInstall;
$('doInstall').onclick = async () => { $('install').close(); const p = deferred; deferred = null; if (p) { await p.prompt(); await p.userChoice; } offer(); };
function firstVisit() { offer(); if (!store.get('dogoma.seen') && canPromote()) showInstall(); }
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; store.set('dogoma.installed', ''); firstVisit(); });
addEventListener('appinstalled', () => { deferred = null; store.set('dogoma.installed', '1'); offer(); });
if (ios) firstVisit();
// Offline. A new version waits until the player chooses to reload.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then((reg) => {
  const ready = () => { if (!reg.waiting || !navigator.serviceWorker.controller) return; $('update').hidden = playing;
    $('update').onclick = () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting?.postMessage('skip'); }; };
  ready(); reg.addEventListener('updatefound', () => reg.installing.addEventListener('statechange', ready));
}).catch(() => { $('live').textContent = 'Offline mode is unavailable in this browser.'; });

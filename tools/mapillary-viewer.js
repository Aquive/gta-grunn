// Dev-pagina: Mapillary-punten + kijkrichtingen op een canvas-kaart met BAG-footprints uit city.json.
// Bevat geen token; thumbnails komen uit de opgeslagen CDN-URL's (verlopen na verloop van tijd).
// Parameters: ?src=<json-url> (standaard /data/mapillary/groningen.json), ?demo=1 (synthetische fixture),
// ?exp=<url> (experimentresultaat, standaard /.cache/mapillary/experiment.json), ?shot=1 (geen zijbalk-interactie nodig).
import { project } from '../src/lib/coords.js';
import { unproject } from '../src/lib/mapillaryMatch.js';
import { DIEPENRING } from '../src/lib/diepenring.js';
import { coverageStats, normalizeRecord } from '../src/lib/mapillaryFetch.js';

const q = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const cv = $('map'), ctx = cv.getContext('2d');
let city = null, images = [], view = { cx: 0, cz: 100, scale: 0.6 }, shown = [], selected = null, exp = null;
const DAY = 86400000;

// Alleen same-origin bronnen (?src=/?exp= mogen geen externe JSON laden).
async function getJson(url) { if (new URL(url, location.href).origin !== location.origin) throw new Error(`${url}: geen same-origin`); const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); }

function toImages(j) {
  if (j.pages) return j.pages.flatMap((p) => p.data).map(normalizeRecord);
  return (j.images ?? j.data ?? []).map((r) => (r.license ? r : normalizeRecord(r)));
}

function prep(list) {
  return list.filter((i) => i.lon != null).map((i) => {
    const p = project(i.lat, i.lon);
    return { ...i, x: p.x, z: p.z, angle: i.computed_compass_angle ?? i.compass_angle };
  });
}

async function load() {
  city = await getJson('/city.json');
  const src = q.get('src') ?? (q.has('demo') ? '/tests/fixtures/mapillary-sample.json' : '/data/mapillary/groningen.json');
  try { images = prep(toImages(await getJson(src))); }
  catch (e) { $('banner').style.display = 'block'; $('banner').textContent = `Geen data (${e.message}). Draai scripts/mapillary-fetch.mjs of kies een bestand; ?demo=1 toont de synthetische fixture.`; }
  if (q.has('demo')) { $('banner').style.display = 'block'; $('banner').textContent = 'SYNTHETISCHE demo-data, geen echte metingen.'; }
  try { exp = await getJson(q.get('exp') ?? '/.cache/mapillary/experiment.json'); } catch { exp = null; }
  setupFilters();
  if (images.length) fit();
  draw();
}

function fit() {
  const xs = images.map((i) => i.x), zs = images.map((i) => i.z);
  const q5 = (a, p) => [...a].sort((u, v) => u - v)[Math.floor(a.length * p)];
  const x0 = q5(xs, 0.02), x1 = q5(xs, 0.98), z0 = q5(zs, 0.02), z1 = q5(zs, 0.98);
  view.cx = (x0 + x1) / 2; view.cz = (z0 + z1) / 2;
  view.scale = Math.min(cv.width / Math.max(40, x1 - x0), cv.height / Math.max(40, z1 - z0)) * 0.9;
}

function setupFilters() {
  const ds = images.map((i) => i.captured_at).filter(Boolean);
  const lo = Math.min(...ds, Date.now()), hi = Math.max(...ds, 0);
  for (const id of ['dfrom', 'dto']) { const el = $(id); el.min = Math.floor(lo / DAY); el.max = Math.ceil(hi / DAY); el.value = id === 'dfrom' ? el.min : el.max; }
  for (const id of ['dfrom', 'dto', 'afrom', 'ato', 'pano', 'ring', 'arrows']) $(id).addEventListener('input', draw);
  $('file').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    images = prep(toImages(JSON.parse(await f.text()))); setupFilters(); fit(); draw();
  });
}

const inAngle = (a, from, to) => { if (a == null) return true; const x = ((a % 360) + 360) % 360; return from <= to ? x >= from && x <= to : x >= from || x <= to; };
const px = (x, z) => [cv.width / 2 + (x - view.cx) * view.scale, cv.height / 2 + (z - view.cz) * view.scale];

function ring(poly, style, dash) {
  ctx.beginPath(); poly.forEach(([x, z], i) => { const [a, b] = px(x, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); });
  ctx.strokeStyle = style; ctx.setLineDash(dash ?? []); ctx.stroke(); ctx.setLineDash([]);
}

function draw() {
  const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; if (images.length && !view.fitted) { fit(); view.fitted = true; } }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0e1114'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.lineWidth = dpr;
  if (city) {
    ctx.fillStyle = '#242a31'; ctx.strokeStyle = '#3a434d';
    for (const b of city.buildings) {
      ctx.beginPath(); b.footprint.forEach(([x, z], i) => { const [a, c] = px(x, z); i ? ctx.lineTo(a, c) : ctx.moveTo(a, c); });
      ctx.fill();
    }
  }
  if ($('ring').checked) { ctx.lineWidth = 2 * dpr; ring(DIEPENRING, '#ffb84d', [8 * dpr, 6 * dpr]); ctx.lineWidth = dpr; }

  const dfrom = Number($('dfrom').value) * DAY, dto = (Number($('dto').value) + 1) * DAY;
  const af = Number($('afrom').value), at = Number($('ato').value), panos = $('pano').checked;
  shown = images.filter((i) => (!i.captured_at || (i.captured_at >= dfrom && i.captured_at <= dto)) && (panos || !i.is_pano) && (i.is_pano || inAngle(i.angle, af, at)));
  const lo = Number($('dfrom').min) * DAY, span = Math.max(1, (Number($('dto').max) - Number($('dfrom').min)) * DAY);
  for (const i of shown) {
    const [a, b] = px(i.x, i.z);
    const t = i.captured_at ? (i.captured_at - lo) / span : 0.5;
    const col = `hsl(${200 - 160 * t} 85% 60%)`; // oud blauw, nieuw oranje
    if ($('arrows').checked && !i.is_pano && i.angle != null && view.scale > 0.4) {
      const r = (i.angle * Math.PI) / 180, L = 9 * dpr;
      ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + Math.sin(r) * L, b - Math.cos(r) * L); ctx.stroke();
    }
    ctx.fillStyle = i.is_pano ? '#fff' : col; ctx.beginPath(); ctx.arc(a, b, 2 * dpr, 0, 7); ctx.fill();
  }
  drawExperiment(dpr);
  if (selected) { const [a, b] = px(selected.x, selected.z); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(a, b, 7 * dpr, 0, 7); ctx.stroke(); ctx.lineWidth = dpr; }
  const s = coverageStats(shown);
  $('stats').replaceChildren(`${shown.length} van ${images.length} beelden`, document.createElement('br'), `${s.from ?? '-'} .. ${s.to ?? '-'}`, document.createElement('br'), `${s.panoPct}% panorama, ${s.creators} creators`);
  $('dfromv').textContent = new Date(dfrom).toISOString().slice(0, 10);
  $('dtov').textContent = new Date(dto - DAY).toISOString().slice(0, 10);
  $('afv').textContent = `${af} - ${at}`;
}

function drawExperiment(dpr) {
  if (!exp) return;
  const [a1, b1] = px(...exp.facade.a), [a2, b2] = px(...exp.facade.b);
  ctx.strokeStyle = '#4dff88'; ctx.lineWidth = 4 * dpr; ctx.beginPath(); ctx.moveTo(a1, b1); ctx.lineTo(a2, b2); ctx.stroke(); ctx.lineWidth = dpr;
  const m = px(...exp.facade.mid);
  for (const im of exp.picks) {
    const [a, b] = px(im.x, im.z);
    ctx.strokeStyle = '#4dff88'; ctx.setLineDash([4 * dpr, 4 * dpr]); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(m[0], m[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#4dff88'; ctx.beginPath(); ctx.arc(a, b, 5 * dpr, 0, 7); ctx.fill();
  }
}

function select(i) {
  selected = i; draw();
  const date = i.captured_at ? new Date(i.captured_at).toISOString().slice(0, 10) : '?';
  const thumb = i.thumb_1024_url ?? i.thumb_2048_url ?? '';
  // Metadata via textContent: het JSON-bestand is externe data.
  const info = $('info'); info.replaceChildren();
  if (/^https:\/\//.test(thumb)) { const img = document.createElement('img'); img.src = thumb; img.alt = 'thumbnail'; img.referrerPolicy = 'no-referrer'; info.append(img); }
  const meta = document.createElement('div'); meta.id = 'meta';
  const lines = [
    `id ${i.id}`,
    `${date}, ${i.camera_type ?? '?'}${i.is_pano ? ' (pano)' : ''}`,
    `richting ${i.angle == null ? '?' : i.angle.toFixed(0) + '°'} (computed ${i.computed_compass_angle?.toFixed(0) ?? '-'}, ruw ${i.compass_angle?.toFixed(0) ?? '-'})`,
    `creator ${i.creator?.username ?? i.creator?.id ?? '?'}`,
    `${i.license ?? 'CC BY-SA 4.0'}`,
  ];
  for (const l of lines) { meta.append(l, document.createElement('br')); }
  const a = document.createElement('a'); a.href = 'https://www.mapillary.com/app/?pKey=' + encodeURIComponent(i.id); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open op Mapillary';
  meta.append(a); info.append(meta);
}

cv.addEventListener('click', (e) => {
  const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  const mx = (e.clientX - r.left) * dpr, my = (e.clientY - r.top) * dpr;
  let best = null, bd = 12 * dpr;
  for (const i of shown) { const [a, b] = px(i.x, i.z); const d = Math.hypot(a - mx, b - my); if (d < bd) { bd = d; best = i; } }
  if (best) select(best);
});
let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: view.cx, cz: view.cz }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const dpr = devicePixelRatio || 1; view.cx = drag.cx - ((e.clientX - drag.x) * dpr) / view.scale; view.cz = drag.cz - ((e.clientY - drag.y) * dpr) / view.scale; draw(); });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); view.scale *= e.deltaY < 0 ? 1.2 : 1 / 1.2; draw(); }, { passive: false });
addEventListener('resize', draw);
window.__viewer = { get count() { return images.length; }, select: (id) => { const i = images.find((x) => x.id === id); if (i) select(i); }, zoomTo: (x, z, s) => { view.cx = x; view.cz = z; view.scale = s; draw(); } };
load();

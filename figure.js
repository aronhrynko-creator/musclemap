// Человечек: 72 угла, карта мышц по пикселям, подсветка, переход «парень -> мышцы -> белый» и показ упражнений.
import { GROUPS } from './data.js?v=3';
export const N = 72, W = 620, H = 1240, mod = i => ((Math.round(i) % N) + N) % N;
const pad = i => String(i).padStart(2, '0'), cache = new Map(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export function img(src) { if (!cache.has(src)) cache.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { cache.delete(src); no(Error(src)); }; i.src = src; })); return cache.get(src); }
const look = { white: [], human: [], muscle: [] }, mask = [];
export const frame = (k, i) => img(`img/t72/${k}/${pad(i)}.webp`).then(x => look[k][i] = x);
export async function loadMask(i) {
  if (mask[i]) return mask[i];
  const im = await img(`img/mask18/${pad(i)}.png`), c = document.createElement('canvas'), w = W / 2, h = H / 2; c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  for (let k = 0; k < g.length; k++) g[k] = Math.round(d[k * 4] / 12); return mask[i] = g; // 0 пусто, 1 кожа, 2.. мышцы
}
const paint = document.createElement('canvas'); paint.width = W / 2; paint.height = H / 2; const px = paint.getContext('2d'); let pd = null, p32 = null, done = '';
const near = i => { if (look.white[i]) return i; for (let d = 1; d < N; d++) { if (look.white[mod(i + d)]) return mod(i + d); if (look.white[mod(i - d)]) return mod(i - d); } return -1; };
/** Рисует белую фигуру под углом at (можно дробным: соседние кадры смешиваются). tint: {группа: [r,g,b,сила 0..1]} */
export function draw(cv, at, tint) {
  const x = cv.getContext('2d'), a = ((Math.floor(at) % N) + N) % N, f = at - Math.floor(at); let i = near(mod(at)); if (i < 0) return;
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
  if (f > .03 && f < .97 && look.white[a] && look.white[mod(a + 1)]) { x.drawImage(look.white[a], 0, 0, W, H); x.globalAlpha = f; x.drawImage(look.white[mod(a + 1)], 0, 0, W, H); x.globalAlpha = 1; } else x.drawImage(look.white[i], 0, 0, W, H);
  const pal = GROUPS.map(n => tint?.[n]); if (!pal.some(Boolean)) return; const g = mask[i]; if (!g) { cv.want = i; loadMask(i).then(() => cv.want === i && draw(cv, at, tint)).catch(() => {}); return; } cv.want = -1;
  const key = i + JSON.stringify(pal);
  if (key !== done) { // таблица цветов: один проход по карте, чтобы вращение не тормозило
    if (!pd) { pd = px.createImageData(W / 2, H / 2); p32 = new Uint32Array(pd.data.buffer); } const lut = new Uint32Array(32); pal.forEach((t, k) => { if (t && k) { const c = q => Math.round(255 + (t[q] - 255) * t[3]); lut[k + 1] = (255 << 24 | c(2) << 16 | c(1) << 8 | c(0)) >>> 0; } });
    for (let k = 0; k < g.length; k++) p32[k] = lut[g[k]]; px.putImageData(pd, 0, 0); done = key;
  }
  x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(paint, 0, 0, W, H); x.globalCompositeOperation = 'source-over';
}
export async function hit(i, fx, fy) { // доли кадра -> ближайшая мышца
  const g = await loadMask(mod(i)), w = W / 2, h = H / 2, cx = fx * w, cy = fy * h;
  for (const r of [0, 3, 6, 10, 15, 20]) for (let a = 0; a < (r ? 16 : 1); a++) { const x = Math.round(cx + r * Math.cos(a * .3927)), y = Math.round(cy + r * Math.sin(a * .3927)); if (x >= 0 && y >= 0 && x < w && y < h && g[y * w + x] > 1) return GROUPS[g[y * w + x] - 1]; }
  return null;
}
/** Середина пятна мышцы. side: 0 левая половина экрана, 1 правая; без side по возможности левая. */
export async function center(i, name, side) {
  const g = await loadMask(mod(i)), id = GROUPS.indexOf(name) + 1, w = W / 2; let n = [0, 0], sx = [0, 0], sy = [0, 0];
  for (let k = 0; k < g.length; k++) if (g[k] === id) { const x = k % w, s = x > w / 2 ? 1 : 0; n[s]++; sx[s] += x; sy[s] += (k / w) | 0; }
  const q = side != null && n[side] > 30 ? side : n[0] > 60 ? 0 : 1; return n[q] > 30 ? { x: sx[q] / n[q] / w, y: sy[q] / n[q] / (H / 2) } : null;
}
const seq = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => i + a);
export async function warm(onp) { // сначала только то, что нужно для перехода, остальные углы потом
  const jobs = [...seq(0, 30).map(i => ['human', i]), ...seq(18, 56).map(i => ['muscle', i]), ...[0, ...seq(42, N - 1)].map(i => ['white', i])]; let done = 0;
  await Promise.all(jobs.map(([k, i]) => frame(k, i).catch(() => {}).then(() => onp?.(++done / jobs.length)))); setTimeout(loadWhite, 4500);
}
let asked = false; export function loadWhite() { // ближние углы раньше дальних
  if (asked) return; asked = true; for (const i of [0, N / 2]) frame('white', i).catch(() => {});
  setTimeout(() => { const o = seq(0, N - 1).sort((a, b) => Math.min(a, N - a) - Math.min(b, N - b)); for (const i of o) frame('white', i).catch(() => { asked = false; }); quiet(); }, 250);
}
// карты остальных углов подгружаем по одной, чтобы не тормозить экран
let calm = false; async function quiet() { if (calm) return; calm = true; await new Promise(r => setTimeout(r, 1200)); for (const i of [0, N / 2, ...seq(1, N - 1)]) { await loadMask(i).catch(() => {}); await new Promise(r => setTimeout(r, 70)); } }
/** Один оборот: кожа сходит полосой света за ~0.5 с, мышцы видны со спины, дальше белый. */
export function intro(cv, end) {
  const x = cv.getContext('2d'), T = still ? 1 : 3700, hold = still ? 0 : 650; let stop = false, t0 = 0;
  const layer = (k, f, a, b) => { if (b <= a) return; const i = mod(Math.floor(f)), q = f - Math.floor(f), A = look[k][i], B = look[k][mod(i + 1)]; if (!A) return; x.save(); x.beginPath(); x.rect(0, a * H, W, (b - a) * H); x.clip(); x.drawImage(A, 0, 0, W, H); if (B && q > .03) { x.globalAlpha = q; x.drawImage(B, 0, 0, W, H); } x.restore(); };
  const glow = p => { if (p <= 0 || p >= 1) return; const y = p * H, g = x.createLinearGradient(0, y - 46, 0, y + 46); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, y - 46, W, 92); x.globalCompositeOperation = 'source-over'; };
  requestAnimationFrame(function tick(now) {
    if (stop) return; t0 ||= now; const u = Math.min(1, Math.max(0, (now - t0 - hold) / T)), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, f = e * N, c = (a, b) => Math.min(1, Math.max(0, (f - a * N) / ((b - a) * N)));
    const p1 = c(.25, .405), p2 = c(.584, .767); x.clearRect(0, 0, W, H);
    if (u >= 1) { layer('white', 0, 0, 1); return end(); }
    layer('human', f, p1, 1); if (p1 > 0) layer('muscle', f, p2, p1); if (p2 > 0) layer('white', f, 0, p2); glow(p1); glow(p2); requestAnimationFrame(tick);
  }); return () => { stop = true; };
}
/** Упражнение в движении: лист 6x4 из K кадров, туда и обратно, соседние кадры смешиваются. Фон по краям дотягивается. */
export const K = 24, COVER = { plank: 12, sideplank: 12, wallsit: 12, hang: 12, jack: 12, climber: 12, chew: 12, neckside: 12 };
export function demo(cv, id, speed = 1) {
  let dead = false, shown = '', sheet = null, pic = null, t0 = 0; const S = 512, x = cv.getContext('2d'), gone = performance.now();
  const put = p => {
    const cw = cv.clientWidth, ch = cv.clientHeight, im = sheet || pic; if (!im || !cw || !ch) return; const i = sheet ? Math.min(K - 1, Math.floor(p)) : 0, f = sheet ? Math.round((p - i) * 8) / 8 : 0, key = `${sheet ? i + f : 'p'},${cw},${ch}`; if (key === shown) return; shown = key;
    const k = S / Math.min(ch, cw * 1.16), W = Math.round(cw * k), H = Math.round(ch * k), z = sheet ? S : pic.width, X = Math.round((W - S) / 2), Y = Math.round((H - S) / 2); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const one = n => { const ox = sheet ? n % 6 * S : 0, oy = sheet ? Math.floor(n / 6) * S : 0; if (X > 0) { x.drawImage(im, ox + 1, oy, 1, z, 0, Y, X + 1, S); x.drawImage(im, ox + z - 2, oy, 1, z, X + S - 1, Y, W - X - S + 1, S); } if (Y > 0) { x.drawImage(im, ox, oy + 1, z, 1, X, 0, S, Y + 1); x.drawImage(im, ox, oy + z - 2, z, 1, X, Y + S - 1, S, H - Y - S + 1); } x.drawImage(im, ox, oy, z, z, X, Y, S, S); };
    one(i); if (f > 0 && i < K - 1) { x.globalAlpha = f; one(i + 1); x.globalAlpha = 1; }
  };
  img(`img/pic/${id}.webp`).then(m => { pic = m; if (!dead && !sheet) put(0); }).catch(() => {});
  const up = 1050 / speed, h1 = 260, dn = 1400 / speed, h2 = 320, all = up + h1 + dn + h2;
  // движение начинается с той же позы, что на обложке: картинка не прыгает, когда догрузилась
  img(`img/mv24/${id}.webp`).then(m => { sheet = m; t0 = performance.now() - up * (COVER[id] || 18) / (K - 1); }).catch(() => {});
  requestAnimationFrame(function tick(now) { if (dead || (!document.contains(cv) && now - gone > 1500)) return; const t = ((now - t0) % all + all) % all; put(still ? K - 1 : (t < up ? t / up : t < up + h1 ? 1 : t < up + h1 + dn ? 1 - (t - up - h1) / dn : 0) * (K - 1)); requestAnimationFrame(tick); });
  return () => { dead = true; };
}

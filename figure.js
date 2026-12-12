// Человечек: 36 углов, карта мышц по пикселям, подсветка, переход «парень -> мышцы -> белый» и показ упражнений.
import { GROUPS } from './data.js';
export const N = 36, W = 620, H = 1240, mod = i => ((Math.round(i) % N) + N) % N;
const pad = i => String(i).padStart(2, '0'), cache = new Map(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export function img(src) { if (!cache.has(src)) cache.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => { cache.delete(src); no(Error(src)); }; i.src = src; })); return cache.get(src); }
const look = { white: [], human: [], muscle: [] }, mask = [];
export const frame = (k, i) => img(`img/turn/${k}/${pad(i)}.webp`).then(x => look[k][i] = x);
export async function loadMask(i) {
  if (mask[i]) return mask[i];
  const im = await img(`img/turn/mask/${pad(i)}.png`), c = document.createElement('canvas'), w = W / 2, h = H / 2; c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  for (let k = 0; k < g.length; k++) g[k] = Math.round(d[k * 4] / 12); return mask[i] = g; // 0 пусто, 1 кожа, 2.. мышцы
}
const paint = document.createElement('canvas'); paint.width = W / 2; paint.height = H / 2; const px = paint.getContext('2d'); let pd = null;
/** Рисует белую фигуру. tint: {группа: [r,g,b,сила 0..1]} */
export function draw(cv, i, tint) {
  const x = cv.getContext('2d'); let base = look.white[i]; if (!base) for (let d = 1; d < N && !base; d++) if ((base = look.white[mod(i + d)] || look.white[mod(i - d)])) i = look.white.indexOf(base);
  if (!base) return; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0, W, H); const g = mask[i];
  if (!g) { loadMask(i).then(() => cv.want === i && draw(cv, i, tint)).catch(() => {}); cv.want = i; return; } cv.want = -1;
  const pal = GROUPS.map(n => tint?.[n]); if (!pal.some(Boolean)) return; pd ||= px.createImageData(W / 2, H / 2); const o = pd.data;
  for (let k = 0, j = 0; k < g.length; k++, j += 4) { const t = g[k] > 1 && pal[g[k] - 1]; if (t) { const a = t[3]; o[j] = 255 + (t[0] - 255) * a; o[j + 1] = 255 + (t[1] - 255) * a; o[j + 2] = 255 + (t[2] - 255) * a; o[j + 3] = 255; } else o[j] = o[j + 1] = o[j + 2] = o[j + 3] = 0; }
  px.putImageData(pd, 0, 0); x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(paint, 0, 0, W, H); x.globalCompositeOperation = 'source-over';
}
export async function hit(i, fx, fy) { // доли кадра -> ближайшая мышца
  const g = await loadMask(mod(i)), w = W / 2, h = H / 2, cx = fx * w, cy = fy * h;
  for (const r of [0, 3, 6, 10, 15, 20]) for (let a = 0; a < (r ? 16 : 1); a++) { const x = Math.round(cx + r * Math.cos(a * .3927)), y = Math.round(cy + r * Math.sin(a * .3927)); if (x >= 0 && y >= 0 && x < w && y < h && g[y * w + x] > 1) return GROUPS[g[y * w + x] - 1]; }
  return null;
}
export async function center(i, name) { // середина пятна мышцы, по возможности на левой половине: оттуда идёт выноска
  const g = await loadMask(mod(i)), id = GROUPS.indexOf(name) + 1, w = W / 2; let n = [0, 0], sx = [0, 0], sy = [0, 0];
  for (let k = 0; k < g.length; k++) if (g[k] === id) { const x = k % w, s = x > w / 2 ? 1 : 0; n[s]++; sx[s] += x; sy[s] += (k / w) | 0; }
  const q = n[0] > 60 ? 0 : 1; return n[q] > 30 ? { x: sx[q] / n[q] / w, y: sy[q] / n[q] / (H / 2), n: n[0] + n[1] } : null;
}
export async function warm(onp) { // всё для перехода
  const jobs = [...Array.from({ length: 15 }, (_, i) => ['human', i]), ...Array.from({ length: 19 }, (_, i) => ['muscle', i + 9]), ...Array.from({ length: N }, (_, i) => ['white', i])]; let done = 0;
  await Promise.all(jobs.map(([k, i]) => frame(k, i).catch(() => {}).then(() => onp?.(++done / jobs.length)))); quiet();
}
export const loadWhite = () => { for (const i of [0, 18, 4, 32, 9, 27]) frame('white', i).catch(() => {}); setTimeout(() => { for (let i = 0; i < N; i++) frame('white', i).catch(() => {}); quiet(); }, 250); };
// карты остальных углов подгружаем по одной, чтобы не тормозить экран
let calm = false; async function quiet() { if (calm) return; calm = true; await new Promise(r => setTimeout(r, 1200)); for (let i = 0; i < N; i++) { await loadMask(i).catch(() => {}); await new Promise(r => setTimeout(r, 90)); } }
/** Один оборот: кожа сходит полосой света за ~0.5 с, мышцы видны со спины, дальше белый. */
export function intro(cv, end) {
  const x = cv.getContext('2d'), T = still ? 1 : 3700, hold = still ? 0 : 750, t0 = performance.now(); let stop = false;
  const layer = (k, i, a, b) => { const im = look[k][i]; if (!im || b <= a) return; x.save(); x.beginPath(); x.rect(0, a * H, W, (b - a) * H); x.clip(); x.drawImage(im, 0, 0, W, H); x.restore(); };
  const glow = (p, im) => { if (p <= 0 || p >= 1 || !im) return; const y = p * H, g = x.createLinearGradient(0, y - 46, 0, y + 46); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, y - 46, W, 92); x.globalCompositeOperation = 'source-over'; };
  (function tick(now) {
    if (stop) return; const u = Math.min(1, Math.max(0, (now - t0 - hold) / T)), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, f = e * N, i = mod(Math.floor(f)), c = (a, b) => Math.min(1, Math.max(0, (f - a) / (b - a)));
    const p1 = c(9, 14.6), p2 = c(21, 27.6); x.clearRect(0, 0, W, H);
    if (u >= 1) { layer('white', 0, 0, 1); return end(); }
    layer('human', i, p1, 1); if (f >= 9) layer('muscle', i, p2, p1); if (f >= 21) layer('white', i, 0, p2); glow(p1, 1); glow(p2, 1); requestAnimationFrame(tick);
  })(t0); return () => { stop = true; };
}
/** Упражнение в движении: лист 4x4 из K кадров, туда и обратно. Картинка видна целиком, фон по краям дотягивается. */
export const K = 16;
export function demo(cv, id, speed = 1) {
  let dead = false, shown = '', sheet = null, pic = null; const S = 512, x = cv.getContext('2d');
  const put = i => {
    const cw = cv.clientWidth, ch = cv.clientHeight, key = `${sheet ? i : 'p'},${cw},${ch}`, im = sheet || pic; if (!im || !cw || !ch || key === shown) return; shown = key;
    const k = S / Math.min(ch, cw * 1.16), W = Math.round(cw * k), H = Math.round(ch * k), z = sheet ? S : pic.width, ox = sheet ? i % 4 * S : 0, oy = sheet ? (i >> 2) * S : 0, X = Math.round((W - S) / 2), Y = Math.round((H - S) / 2); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (X > 0) { x.drawImage(im, ox + 1, oy, 1, z, 0, Y, X + 1, S); x.drawImage(im, ox + z - 2, oy, 1, z, X + S - 1, Y, W - X - S + 1, S); } if (Y > 0) { x.drawImage(im, ox, oy + 1, z, 1, X, 0, S, Y + 1); x.drawImage(im, ox, oy + z - 2, z, 1, X, Y + S - 1, S, H - Y - S + 1); }
    x.drawImage(im, ox, oy, z, z, X, Y, S, S);
  };
  img(`img/pic/${id}.webp`).then(m => { pic = m; if (!dead) put(0); }).catch(() => {}); img(`img/move/${id}.webp`).then(m => { sheet = m; }).catch(() => {});
  const t0 = performance.now(), up = 1050 / speed, h1 = 260, dn = 1400 / speed, h2 = 320, all = up + h1 + dn + h2;
  requestAnimationFrame(function tick(now) { if (dead || (!document.contains(cv) && now - t0 > 1500)) return; const t = (now - t0) % all; put(still ? K - 1 : Math.round((t < up ? t / up : t < up + h1 ? 1 : t < up + h1 + dn ? 1 - (t - up - h1) / dn : 0) * (K - 1))); requestAnimationFrame(tick); });
  return () => { dead = true; };
}

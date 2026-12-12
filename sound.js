// Звуки таймера. Правило простое: звук вверх = начинай, звук вниз = стоп.
// Низкие «пум» за 3 секунды до старта, тихий тик каждую секунду работы, последние 3 секунды громкие и высокие.
import * as S from './store.js?v=3';
let ac = null, out = null, live = [], cur = null, spare = [];
export const prefs = () => ({ on: true, tick: true, loud: false, ...S.get('sound', {}) });
export const setPrefs = x => { S.set('sound', { ...prefs(), ...x }); mode(); replan(); };
// loud: играть даже в беззвучном режиме айфона, но музыка из других программ встанет на паузу
const mode = () => { try { if (navigator.audioSession) navigator.audioSession.type = prefs().loud ? 'playback' : 'auto'; } catch {} };
export async function unlock() {
  try { if (!ac) { mode(); ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 6; out = ac.createGain(); out.gain.value = 1.5; out.connect(c).connect(ac.destination); }
    if (ac.state !== 'running') { await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 400))]); replan(); } } catch {} return works();
}
export const works = () => !!ac && ac.state === 'running';
addEventListener('pointerdown', () => { if (ac && ac.state !== 'running') unlock(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ac && cur) unlock().then(replan); });
// ноты каждого сигнала: [частота, начало, длина, громкость]
const N = { tick: [[1700, 0, .055, .34]], ready: [[620, 0, .18, .8]], go: [[740, 0, .14, .85], [1110, .14, .5, .95]], last: [[1760, 0, .17, .85]], stop: [[990, 0, .2, .9], [495, .2, .75, 1]] };
function tone(f, t, d, vol) {
  const o = ac.createOscillator(), h = ac.createOscillator(), g = ac.createGain(), q = ac.createGain(); o.type = 'triangle'; h.type = 'sine'; o.frequency.value = f; h.frequency.value = f * 2; q.gain.value = .35;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.setValueAtTime(vol, t + Math.max(.007, d * .5)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); h.connect(q).connect(g); g.connect(out); for (const x of [o, h]) { x.start(t); x.stop(t + d + .02); } const r = { at: t, stop() { for (const x of [o, h]) x.stop(); } }; live.push(r); o.onended = () => { live = live.filter(x => x !== r); }; return r;
}
const K = Object.fromEntries(Object.entries(N).map(([k, a]) => [k, t => { let first = null; for (const [f, s, d, v] of a) { const r = tone(f, t + s, d, v); if (first) r.tail = first; else first = r; } }]));
// запасной путь, если браузер не дал включить звук обычным способом: те же ноты готовым файлом
const wav = {}; function file(k) {
  if (wav[k]) return wav[k]; const R = 22050, a = N[k], len = Math.ceil((Math.max(...a.map(n => n[1] + n[2])) + .02) * R), b = new DataView(new ArrayBuffer(44 + len * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + len * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, R, true); b.setUint32(28, R * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) { let y = 0; for (const [f, s, d, v] of a) { const t = i / R - s; if (t >= 0 && t < d) y += v * .8 * Math.min(1, t / .006, (d - t) / (d * .5)) * (Math.asin(Math.sin(2 * Math.PI * f * t)) * 2 / Math.PI + .3 * Math.sin(4 * Math.PI * f * t)); } b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y)) * 32000, true); } return wav[k] = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
const late = (k, ms) => spare.push(setTimeout(() => new Audio(file(k)).play().catch(() => {}), ms));
/** Отрезки времени -> список звуков: [{ms от начала, вид}] */
export function events(tl) {
  const r = []; let t = 0;
  tl.forEach(({ k, s }, i) => { const work = k === 'work'; for (let n = 1; n < s; n++) { const left = s - n; if (left <= 3) r.push([t + n, work ? 'last' : 'ready']); else if (work) r.push([t + n, 'tick']); } t += s; r.push([t, work ? 'stop' : 'go']); });
  return r;
}
export function stop() { cur = null; hush(); }
export const release = () => { cur = null; hush(); };
// уже звучащее не обрываем: сигнал «стоп» должен доиграть, когда начался отдых
function hush() { spare.forEach(clearTimeout); spare = []; const n = ac?.currentTime || 0; live = live.filter(o => { if (o.at <= n + .03 || o.tail?.at <= n + .03) return true; try { o.stop(); } catch {} return false; }); }
function replan() { hush(); if (!cur) return; const q = prefs(), ok = works(); if (!q.on) return; const now = Date.now(), base = ok ? ac.currentTime : 0; for (const [s, k] of events(cur.tl)) { const d = (cur.t0 + s * 1000 - now) / 1000; if (d > -.02 && (k !== 'tick' || q.tick)) ok ? K[k](base + Math.max(0, d) + .01) : late(k, Math.max(0, d * 1000)); } }
/** Запланировать звуки отсчёта, который начался в t0 (мс). Точность до миллисекунд, экран на неё не влияет. */
export function plan(tl, t0) { cur = { tl, t0 }; replan(); }
export async function sample(kinds) { const ok = await unlock(); hush(); let t = 0; for (const k of kinds) { ok ? K[k](ac.currentTime + .05 + t) : late(k, t * 1000); t += k === 'go' || k === 'stop' ? 1 : .6; } return ok; }

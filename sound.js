// Звуки таймера. Правило простое: звук вверх = начинай, звук вниз = стоп.
// Низкие «пум» за 3 секунды до старта, тихий тик каждую секунду работы, последние 3 секунды громкие и высокие.
import * as S from './store.js?v=2';
let ac = null, live = [], cur = null;
export const prefs = () => ({ on: true, tick: true, ...S.get('sound', {}) });
export const setPrefs = x => { S.set('sound', { ...prefs(), ...x }); replan(); };
export async function unlock() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') { await ac.resume(); replan(); } } catch {} }
addEventListener('pointerdown', () => { if (ac && ac.state !== 'running') unlock(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ac && cur) unlock().then(replan); });
function tone(f, t, d, vol, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.setValueAtTime(vol, t + Math.max(.007, d * .45)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); o.at = t; live.push(o); o.onended = () => { live = live.filter(x => x !== o); }; return o;
}
const K = {
  tick: t => tone(1100, t, .04, .10, 'triangle'),
  ready: t => tone(440, t, .16, .42, 'triangle'),
  go: t => { const a = tone(660, t, .13, .45, 'triangle'); tone(990, t + .13, .42, .5, 'triangle').tail = a; },
  last: t => tone(1480, t, .15, .42, 'triangle'),
  stop: t => { const a = tone(880, t, .17, .5, 'triangle'); tone(440, t + .17, .6, .55, 'triangle').tail = a; },
};
/** Отрезки времени -> список звуков: [{ms от начала, вид}] */
export function events(tl) {
  const r = []; let t = 0;
  tl.forEach(({ k, s }, i) => { const work = k === 'work'; for (let n = 1; n < s; n++) { const left = s - n; if (left <= 3) r.push([t + n, work ? 'last' : 'ready']); else if (work) r.push([t + n, 'tick']); } t += s; r.push([t, work ? 'stop' : 'go']); });
  return r;
}
export function stop() { cur = null; hush(); }
export const release = () => { cur = null; hush(); };
// уже звучащее не обрываем: сигнал «стоп» должен доиграть, когда начался отдых
function hush() { const n = ac?.currentTime || 0; live = live.filter(o => { if (o.at <= n + .03 || o.tail?.at <= n + .03) return true; try { o.stop(); } catch {} return false; }); }
function replan() { hush(); if (!cur || !ac || ac.state !== 'running') return; const q = prefs(); if (!q.on) return; const now = Date.now(), base = ac.currentTime; for (const [s, k] of events(cur.tl)) { const d = (cur.t0 + s * 1000 - now) / 1000; if (d > -.02 && (k !== 'tick' || q.tick)) K[k](base + Math.max(0, d) + .01); } }
/** Запланировать звуки отсчёта, который начался в t0 (мс). Точность до миллисекунд, экран на неё не влияет. */
export function plan(tl, t0) { cur = { tl, t0 }; replan(); }
export async function sample(kinds) { await unlock(); if (!ac) return; hush(); let t = ac.currentTime + .05; for (const k of kinds) { K[k](t); t += k === 'go' || k === 'stop' ? 1 : .6; } }

// Прогноз: когда какой результат. Диапазон, а не обещание: темпы взяты из обычных рекомендаций, свои замеры ложатся поверх.
import * as S from './store.js?v=4';
import * as B from './brain.js?v=4';
import { measures } from './body.js?v=4';
const DAY = B.DAY, WK = 7 * DAY, KG = B.KG, mon = t => new Date(t).toLocaleDateString('ru', { month: 'short' }).replace('.', ''), full = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
export function model(p, kind, now = Date.now()) {
  const ws = S.workouts(), begin = ws.at(-1)?.t || now, c = B.calc(p), goal = c.goal, two = ws.filter(w => now - w.t < 14 * DAY).length, plan = p.days * 2, pace = now - begin > 14 * DAY ? Math.min(1, two / plan) : 1;
  const kgs = measures().filter(m => m.v.kg != null).map(m => [m.t, m.v.kg]); if (kind === 'kg' && goal === 'keep') kind = 'pow';
  if (kind === 'kg') {
    const t0 = Math.max(p.goalT || 0, kgs.length ? kgs[0][0] : now), first = kgs.find(k => k[0] >= t0 - DAY) || [now, p.kg], a = first[1], h2 = (p.h / 100) ** 2, lose = goal === 'lose', auto = lose ? Math.max(a * .92, 22 * h2) : Math.min(a * 1.06, 27 * h2), aim = Math.round((lose ? Math.min(auto, a - 1) : Math.max(auto, a + 1)) * 2) / 2;
    const r = lose ? [.004, .0065, .009] : [[.0015, .003, .0045], [.001, .002, .003], [.0005, .001, .0015]][p.lvl - 1].map(x => x * (p.sex === 'm' ? 1 : .6)), f = lose ? 1 : Math.max(.3, pace), at = (i, w) => lose ? Math.max(aim, a * (1 - r[i]) ** w) : Math.min(aim, a * (1 + r[i] * f) ** w), need = Math.abs(Math.log(aim / a) / Math.log(lose ? 1 - r[1] : 1 + r[1] * f)), weeks = Math.min(52, Math.max(8, Math.ceil(need / 4) * 4));
    return { kind, t0: first[0], a, aim, weeks, hit: need <= 52 ? first[0] + need * WK : null, lo: w => at(0, w), mid: w => at(1, w), hi: w => at(2, w), dots: kgs.filter(k => k[0] >= first[0] - DAY), u: 'кг', pace, two, plan };
  }
  // сила: рабочий вес относительно старта, новичок за 12 недель обычно прибавляет 20–40%
  const top = [.40, .22, .12][p.lvl - 1], f = Math.max(.3, pace), curve = (k, w) => 100 + top * k * f * 100 * (1 - Math.exp(-w / 10)) / (1 - Math.exp(-1.2)), dots = [];
  const base = {}; for (const w of [...ws].reverse()) { const rel = []; for (const [id, sets] of w.e) { const v = Math.max(...sets.map(([k, n]) => (k || 1) * (1 + n / 30))); if (!base[id]) base[id] = v; else rel.push(v / base[id] * 100); } if (rel.length) dots.push([w.t, Math.round(rel.reduce((x, y) => x + y, 0) / rel.length)]); }
  return { kind: 'pow', t0: begin, a: 100, aim: Math.round(curve(.75, 24)), weeks: 24, hit: null, lo: w => curve(.5, w), mid: w => curve(.75, w), hi: w => curve(1, w), dots: dots.filter((d, i) => i === dots.length - 1 || Math.floor((dots[i + 1][0] - begin) / WK) !== Math.floor((d[0] - begin) / WK)), u: '%', pace, two, plan };
}
export function chart(m) {
  const W = 340, H = 214, L = 34, R = 14, T = 12, Bt = 26, N = m.weeks, vals = [m.a, m.lo(N), m.hi(N), m.aim, ...m.dots.map(d => d[1])], span = Math.max(...vals) - Math.min(...vals), st = [.5, 1, 2, 5, 10, 20, 50].find(s => span / s <= 4) || 100, y0 = Math.floor((Math.min(...vals) - st * .2) / st) * st, y1 = Math.ceil((Math.max(...vals) + st * .2) / st) * st;
  const X = w => L + w / N * (W - L - R), Y = v => T + (y1 - v) / (y1 - y0) * (H - T - Bt), seq = Array.from({ length: 41 }, (_, i) => i / 40 * N), ln = f => seq.map((w, i) => `${i ? 'L' : 'M'}${X(w).toFixed(1)} ${Y(f(w)).toFixed(1)}`).join(''), back = [...seq].reverse().map(w => `L${X(w).toFixed(1)} ${Y(m.lo(w)).toFixed(1)}`).join('');
  let g = ''; for (let v = y0; v <= y1 + 1e-6; v += st) g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${KG(v)}</text>`;
  const step = N <= 12 ? 4 : N <= 28 ? 8 : 12; for (let w = 0; w <= N; w += step) g += `<text x="${X(w)}" y="${H - 7}" text-anchor="${w ? w + step > N ? 'end' : 'middle' : 'start'}">${w ? mon(m.t0 + w * WK) : 'старт'}</text>`;
  const now = (Date.now() - m.t0) / WK, dots = m.dots.map(d => [(d[0] - m.t0) / WK, d[1]]).filter(d => d[0] >= -.2 && d[0] <= N).map(([w, v]) => `<circle class="me" cx="${X(Math.max(0, w))}" cy="${Y(v)}" r="4.5"/>`).join('');
  return `<figure class="fut"><figcaption><span><i class="k1"></i>прогноз</span><span><i class="k2"></i>от и до</span>${m.dots.length ? '<span><i class="k3"></i>твои данные</span>' : ''}</figcaption><p class="read" aria-live="polite"></p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Прогноз: с ${KG(m.a)} до ${KG(Math.round(m.mid(N) * 2) / 2)} ${m.u} за ${N} недель">${g}<path class="band" d="${ln(m.hi)}${back}Z"/><path class="ln" d="${ln(m.mid)}"/>${now > .3 && now < N ? `<line class="now" x1="${X(now)}" x2="${X(now)}" y1="${T}" y2="${H - Bt}"/><text x="${X(now) + (now > N * .7 ? -5 : 5)}" y="${H - Bt - 6}" text-anchor="${now > N * .7 ? 'end' : 'start'}">сегодня</text>` : ''}${dots}<line class="cross" y1="${T}" y2="${H - Bt}" visibility="hidden"/><circle class="pin" r="5" visibility="hidden"/><rect class="hit" x="${L}" y="0" width="${W - L - R}" height="${H}"/></svg></figure>`;
}
export function wire(root, m) {
  const svg = root.querySelector('.fut svg'); if (!svg) return; const out = root.querySelector('.read'), cr = root.querySelector('.cross'), pin = root.querySelector('.pin'), L = 34, R = 14, W = 340, n = v => m.kind === 'kg' ? `${KG(Math.round(v * 2) / 2)} кг` : `${Math.round(v)}%`;
  const ys = svg.querySelector('.ln').getAttribute('d').match(/[\d.]+ [\d.]+/g).map(q => q.split(' ').map(Number));
  const say = w => { const t = m.t0 + w * WK; out.textContent = `${full(t)}: ${n(m.mid(w))}, от ${n(Math.min(m.lo(w), m.hi(w)))} до ${n(Math.max(m.lo(w), m.hi(w)))}`; }; say(m.hit ? Math.min(m.weeks, Math.round((m.hit - m.t0) / WK)) : 12);
  const at = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, w = Math.round(Math.min(1, Math.max(0, (x - L) / (W - L - R))) * m.weeks), px = L + w / m.weeks * (W - L - R), p = ys[Math.round(w / m.weeks * 40)]; cr.setAttribute('x1', px); cr.setAttribute('x2', px); cr.setAttribute('visibility', 'visible'); pin.setAttribute('cx', p[0]); pin.setAttribute('cy', p[1]); pin.setAttribute('visibility', 'visible'); say(w); };
  const hit = svg.querySelector('.hit'); hit.onpointerdown = e => { hit.setPointerCapture?.(e.pointerId); at(e); }; hit.onpointermove = at;
}
/** Что и когда почувствуешь. Отсчёт от первой тренировки. */
export function steps(p, m, now = Date.now()) {
  const ws = S.workouts(), t0 = ws.at(-1)?.t || now, k = 1 / Math.max(.4, m.pace), lose = B.calc(p).goal === 'lose', at = w => t0 + w * k * WK;
  const a = [[2, 'Привыкнешь', 'Пройдёт крепатура, движения станут увереннее'], [4, 'Станешь сильнее', 'Веса и повторы заметно вырастут'], [8, 'Заметишь сам', lose ? 'Одежда сядет свободнее' : 'Мышцы станут плотнее, замеры сдвинутся'], [12, 'Заметят другие', 'Если не пропускать и нормально есть и спать']].map(([w, n, d]) => ({ t: at(w), n, d }));
  if (m.kind === 'kg' && m.hit) a.push({ t: m.hit, n: `Дойдёшь до ${KG(m.aim)} кг`, d: 'Потом поставим новую цель' }); return a.sort((x, y) => x.t - y.t).map(x => ({ ...x, done: ws.length > 0 && x.t < now, when: full(x.t) }));
}

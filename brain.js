// Расчёты и подбор: калькулятор, свежесть мышц, составление тренировки, замены.
import { EX, PLANS, GEAR } from './data.js?v=4';
import * as S from './store.js?v=4';
export const DAY = 864e5, KG = v => String(Math.round(v * 10) / 10).replace('.', ',');
export const blank = { sex: 'm', age: 25, h: 175, kg: 72, goal: 'keep', day: 0, days: 3, lvl: 1, gear: [], pain: [], min: 30 };
export const prof = () => ({ ...blank, ...S.get('profile', {}) });
// Формула Миффлина — Сан-Жеора + активность. Подросткам и худым дефицит не предлагаем.
export function calc(p) {
  const bmi = p.kg / (p.h / 100) ** 2, bmr = 10 * p.kg + 6.25 * p.h - 5 * p.age + (p.sex === 'm' ? 5 : -161), keep = bmr * [1.3, 1.45, 1.6][p.day] + p.days * 250 / 7;
  let goal = p.goal, why = ''; if (goal === 'lose' && p.age < 18) { goal = 'keep'; why = 'До 18 лет урезать еду не стоит: организм ещё растёт. Поэтому здесь норма без похудения.'; } else if (goal === 'lose' && bmi < 20) { goal = 'keep'; why = 'Вес и так небольшой, худеть дальше вредно. Поэтому здесь норма для поддержания.'; }
  let adj = p.adj || 0; if (adj < 0 && (p.age < 18 || bmi < 20)) adj = 0; const kcal = Math.round(Math.max((goal === 'lose' ? keep * .85 : goal === 'gain' ? keep * 1.1 : keep) + adj, bmr) / 10) * 10, ref = Math.min(p.kg, 27 * (p.h / 100) ** 2), prot = Math.round(ref * (goal === 'keep' ? 1.5 : 1.8)), fat = Math.round(ref * .9), carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  return { bmi, bmr: Math.round(bmr), keep: Math.round(keep / 10) * 10, kcal, prot, fat, carb, water: Math.round(p.kg * .032 * 10) / 10, goal, why, adj };
}
export const fits = (e, p) => e.g.every(g => p.gear.includes(g)) && !e.p.some(x => p.pain.includes(x));
export const why = (e, p) => { const g = e.g.filter(g => !p.gear.includes(g)).map(g => GEAR[g].toLowerCase()); return g.length ? 'Нужно: ' + g.join(', ') : ''; };
/** Нагрузка на мышцу за последние 3 дня: 0 отдохнула, 1 только что. */
export function load(ws = S.workouts(), now = Date.now()) {
  const r = {}; for (const w of ws) { const age = (now - w.t) / DAY; if (age > 3) break; for (const [id, sets] of w.e) { const e = EX[id]; if (!e) continue; const k = Math.min(1, sets.length / 3) * (1 - age / 3); for (const m of e.m) r[m] = Math.max(r[m] || 0, k); for (const m of e.s) r[m] = Math.max(r[m] || 0, k * .45); } } return r;
}
export function last(id, ws = S.workouts()) { for (const w of ws) { const x = w.e.find(e => e[0] === id); if (x) return { t: w.t, sets: x[1] }; } return null; }
const score = (e, p, used) => { const l = last(e.id); return (e.l > p.lvl ? -9 * (e.l - p.lvl) : e.l * 2) + (e.g.length ? 2.5 : 0) + (l && Date.now() - l.t < 21 * DAY ? 3 : 0) - (used.has(e.id) ? 99 : 0) + (e.t ? -1 : 0); };
export function options(muscle, p, used = new Set()) { const all = Object.values(EX).filter(e => e.m.includes(muscle) && fits(e, p)), own = e => score(e, p, used) + (e.m[0] === muscle ? 6 : 0); return all.sort((a, b) => own(b) - own(a)); }
const LEGS = ['quads', 'glutes', 'hams', 'calves', 'adductors'], near_ = (v, st) => Math.max(st, Math.round(v / st) * st);
/** Рабочий вес для новичка в этом упражнении: доля от веса тела с поправкой на опыт, пол и возраст. */
export function startKg(e, p) {
  if (!e.w || !e.k) return 0; const legs = LEGS.includes(e.m[0]), kg = Math.min(p.kg, 27 * (p.h / 100) ** 2), age = p.age < 16 ? .65 : p.age < 18 ? .85 : p.age > 65 ? .65 : p.age > 55 ? .8 : 1;
  const v = kg * e.k * [1, 1.35, 1.7][p.lvl - 1] * (p.sex === 'm' ? 1 : legs ? .75 : .58) * age; return e.g.includes('bb') ? Math.max(20, near_(v, 2.5)) : near_(v, e.w);
}
/** Вес и повторы на подход: в первый раз по формуле, дальше от прошлого раза. why: откуда число. */
export function target(id, p) {
  const e = EX[id], l = last(id);
  if (e.t) { const best = l ? Math.max(...l.sets.map(s => s[1])) : 0; return { w: 0, r: best ? Math.min(180, best + 5) : e.t[0] + (p.lvl - 1) * 10, up: !!best, why: best ? `В прошлый раз ${best} с, сегодня на 5 больше.` : 'Для начала этого хватит.' }; }
  const [a, b] = e.r, mid = Math.round(a + (b - a) * (p.goal === 'lose' ? .75 : p.goal === 'gain' ? .4 : .5)) - (p.lvl === 1 && !e.w ? 1 : 0);
  if (!l) { const w = startKg(e, p), bar = e.g.includes('bb') && w === 20; return { w, r: mid, up: false, why: w ? bar ? 'Это пустой гриф. Если тяжело, возьми упражнение с гантелями.' : `Посчитал по твоему весу, возрасту и опыту${e.g.includes('db') && e.id !== 'goblet' && e.id !== 'overhead' && !e.side ? '. Это вес одной гантели' : ''}. После подхода скажи, легко или тяжело, и я поправлю.` : 'Повторов столько, чтобы последние 2–3 давались трудно.' }; }
  const w = l.sets.at(-1)[0], top = l.sets.filter(s => s[0] === w), r = Math.min(...top.map(s => s[1])), done = top.length >= 2 && r >= b;
  if (done && e.w) return { w: w + e.w, r: a, up: true, why: `В прошлый раз ${KG(w)} кг дались ${r} раз. Пора прибавить.` }; return { w, r: done ? r + 1 : Math.max(a - 2, Math.round(top.reduce((q, s) => q + s[1], 0) / top.length)), up: done, why: done ? 'В прошлый раз вышло легко, делаем на раз больше.' : 'Как в прошлый раз. Дойдёшь до ' + b + ' раз, прибавлю.' };
}
/** Следующий подход после оценки: -1 тяжело, 0 нормально, 1 легко. */
export function tune(e, [kg, n], mark) {
  if (!mark) return [kg, n]; if (e.t) return [0, Math.max(10, n + mark * 5)]; if (!e.w) return [0, Math.max(3, n + mark * 2)];
  const st = kg >= 40 ? Math.max(e.w, 5) : e.w, min = e.g.includes('bb') ? 20 : e.w, w = Math.max(min, kg + mark * st); return w === kg ? [kg, Math.max(3, n + mark * 2)] : [w, n];
}
export function build(plan, p, min = p.min) {
  if (plan.set) { const used = new Set(); return plan.set.map(([id, sets]) => { let e = EX[id]; if (!fits(e, p) || used.has(id)) e = options(e.m[0], p, used).find(x => !used.has(x.id)); if (!e) return null; used.add(e.id); return { id: e.id, sets, rest: Math.min(45, e.rest) }; }).filter(Boolean); }
  if (plan.fixed) { const used = new Set(), ids = plan.fixed.map(id => { const e = EX[id]; if (fits(e, p) && !used.has(id)) { used.add(id); return id; } for (const m of e.m) { const o = options(m, { ...p, gear: [] }, used).find(x => !used.has(x.id)); if (o) { used.add(o.id); return o.id; } } return null; }).filter(Boolean); return ids.map(id => ({ id, sets: 1, sec: 30, rest: 15 })); }
  const total = Math.max(4, Math.round(min / 2.1)), per = p.lvl === 1 && min < 25 ? 2 : 3, n = Math.max(2, Math.min(plan.slots.length, Math.round(total / per))), used = new Set(), res = [];
  // упор по итогам замеров: мышца идёт первой и получает лишний подход
  const foc = (p.focus || []).filter(m => plan.slots.includes(m) || plan.id === 'full'), slots = [...new Set([...foc, ...plan.slots])], extra = plan.slots.filter((m, i) => plan.slots.indexOf(m) !== i);
  const near = { lats: 'lowback', traps: 'lowback', delts: 'chest', biceps: 'forearms', hams: 'glutes', glutes: 'hams' }; for (const m of foc.length ? [...slots, ...extra] : plan.slots) { if (res.length >= n) break; const free = x => !used.has(x.id), o = options(m, p, used).find(free) || (near[m] && options(near[m], p, used).find(free)); if (o) { used.add(o.id); res.push({ id: o.id, sets: per, rest: o.rest }); } } let left = total - res.length * per; for (let i = 0; left > 0 && i < res.length; i++, left--) res[i].sets++; for (const x of res) if (foc.some(m => EX[x.id].m.includes(m))) { x.sets++; x.foc = 1; } return res;
}
/** Есть ли чем тренировать главную мышцу плана. */
export const possible = (plan, p) => plan.fixed || plan.set ? build(plan, p).length > 2 : options(plan.slots[0], p).length > 0 && build(plan, p).length > 1;
export const minutes = items => Math.max(1, Math.round(items.reduce((a, x) => a + x.sets * ((x.sec || EX[x.id].t?.[0] || 40) * (EX[x.id].side && !x.sec ? 1.6 : 1) + x.rest), 0) / 60));
export function replace(id, p, used) { const e = EX[id], seen = new Set(), out = []; for (const m of [...e.m, ...e.s]) for (const o of options(m, p)) if (o.id !== id && !used.has(o.id) && !seen.has(o.id)) { seen.add(o.id); out.push(o); } return out.slice(0, 8); }
/** Что тренировать сегодня: план, чьи мышцы отдохнули лучше всего. */
export function today(p) {
  const r = load(), ws = S.workouts(), pool = (p.days <= 3 ? ['full', 'abs'] : ['push', 'pull', 'legs']).map(id => PLANS.find(x => x.id === id)), tired = x => x.slots.slice(0, 4).reduce((a, m) => a + (r[m] || 0), 0) / 4;
  const ok = pool.filter(x => possible(x, p)), ago = x => { const w = ws.find(w => w.n === x.n); return w ? (Date.now() - w.t) / DAY : 30; }; const near = x => Math.round(tired(x) * 4); ok.sort((a, b) => near(a) - near(b) || (p.days > 3 ? ago(b) - ago(a) : 0)); const plan = ok[0] || PLANS[0], t = tired(plan);
  return { plan, tired: t, text: t > .55 ? 'Мышцы ещё устали. Можно отдохнуть или взять легче.' : ws.length ? 'Эти мышцы успели отдохнуть.' : 'Хорошо для первого раза.' };
}
export function week(ws = S.workouts()) { const d = new Date(); d.setHours(0, 0, 0, 0); const mon = new Date(d); mon.setDate(d.getDate() - (d.getDay() + 6) % 7); const on = Array(7).fill(false); for (const w of ws) { if (w.t < mon) break; const x = new Date(w.t); on[(x.getDay() + 6) % 7] = true; } return { on, now: (d.getDay() + 6) % 7, n: ws.filter(w => w.t >= mon).length }; }
export function records(ws = S.workouts()) { const r = {}; for (const w of ws) for (const [id, sets] of w.e) { const e = EX[id]; if (!e) continue; for (const [kg, n] of sets) { const v = e.w ? kg * (1 + n / 30) : n; if (!r[id] || v > r[id].v) r[id] = { v, kg, n, t: w.t }; } } return Object.entries(r).sort((a, b) => b[1].t - a[1].t); }

// Добавки и замеры: учёт, остаток, разбор изменений и предложения, что поменять в плане.
import { EX, MUSCLES } from './data.js?v=2';
import * as S from './store.js?v=2';
import * as F from './figure.js?v=2';
import * as B from './brain.js?v=2';
const DAY = B.DAY, KG = B.KG, esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const num = s => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; }, short = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });

/* ---------- добавки: данные ---------- */
// adult: до 18 лет не предлагаем
const CAT = {
  protein: { n: 'Протеин', u: 'г', dose: 30, pack: 900, d: 'Это просто белок, как в еде. Засчитывается в дневную норму белка.' },
  creatine: { n: 'Креатин', u: 'г', dose: 5, pack: 300, adult: 1, d: 'Обычно 3–5 г каждый день, время не важно. При болезнях почек сначала к врачу.' },
  omega: { n: 'Омега-3', u: 'капс.', dose: 1, pack: 60, d: 'Принимай с едой, дозу смотри на упаковке.' },
  vitd: { n: 'Витамин D', u: 'капс.', dose: 1, pack: 60, d: 'Дозу лучше подобрать с врачом по анализу крови.' },
  magn: { n: 'Магний', u: 'капс.', dose: 1, pack: 60, d: 'Дозу смотри на упаковке.' },
  multi: { n: 'Мультивитамины', u: 'табл.', dose: 1, pack: 60, d: 'Принимай с едой. Не складывай с другими витаминами без нужды.' },
  pre: { n: 'Предтреник', u: 'порц.', dose: 1, pack: 30, adult: 1, d: 'Внутри обычно кофеин: не пей вечером и вместе с кофе. При проблемах с сердцем или давлением нельзя.' },
};
const UNITS = ['г', 'капс.', 'табл.', 'порц.', 'мл'];
const sups = () => S.get('sups', []), taken = () => S.get('supday', {});
const setTaken = t => { const o = {}; for (const k of Object.keys(t).sort().slice(-21)) o[k] = t[k]; S.set('supday', o); };
/** Осталось ли что-то принять сегодня: для точки на вкладке. */
export const supsDue = () => { const t = taken()[dayKey()] || {}; return sups().some(s => (t[s.id] || 0) < s.per); };
const daysLeft = s => s.left > 0 && s.dose > 0 ? Math.floor(s.left / (s.dose * s.per) + 1e-6) : 0;

/* ---------- замеры: данные ---------- */
// где мерить, какие мышцы за это отвечают, с какой стороны показать; k: доля от роста для первого значения
export const MEAS = {
  kg: { n: 'Вес', u: 'кг', a: 35, b: 160, s: .1, big: 1, how: 'Утром, до еды, без одежды. Всегда на одних весах.', m: [] },
  shoulders: { n: 'Плечи', u: 'см', a: 70, b: 170, s: .5, big: 5, k: .65, how: 'Руки вниз. Лента вокруг плеч по самой широкой части.', m: ['delts'] },
  chest: { n: 'Грудь', u: 'см', a: 60, b: 160, s: .5, big: 5, k: .55, how: 'Лента по соскам и под лопатками. Выдохни спокойно.', m: ['chest', 'lats'] },
  waist: { n: 'Талия', u: 'см', a: 50, b: 160, s: .5, big: 5, k: .46, how: 'На уровне пупка. Живот не втягивай.', m: ['abs', 'obliques'], less: 1 },
  hips: { n: 'Таз', u: 'см', a: 60, b: 170, s: .5, big: 5, k: .55, how: 'По самой широкой части ягодиц, ноги вместе.', m: ['glutes'], back: 1 },
  arm: { n: 'Бицепс', u: 'см', a: 18, b: 60, s: .5, big: 5, k: .185, how: 'Согни правую руку и напряги. Лента по самой широкой части.', m: ['biceps', 'triceps'] },
  fore: { n: 'Предплечье', u: 'см', a: 15, b: 50, s: .5, big: 5, k: .155, how: 'Правая рука, самая широкая часть под локтем.', m: ['forearms'] },
  thigh: { n: 'Бедро', u: 'см', a: 30, b: 95, s: .5, big: 5, k: .31, how: 'Правая нога, сразу под ягодицей. Стой ровно.', m: ['quads', 'hams'] },
  calf: { n: 'Голень', u: 'см', a: 20, b: 65, s: .5, big: 5, k: .205, how: 'Правая нога, самая широкая часть икры.', m: ['calves'], back: 1 },
};
export const measures = () => S.list('m_').sort((a, b) => a.t - b.t);
const series = (k, ms = measures()) => ms.filter(x => x.v[k] != null).map(x => [x.t, x.v[k]]);
const every = p => p.mday || 7;
export const measureDue = p => { const m = measures(); return m.length ? Date.now() - m.at(-1).t > (every(p) - .5) * DAY : S.workouts().length > 0; };
// наклон за неделю методом наименьших квадратов: один случайный замер не меняет вывод
const slope = a => { const n = a.length, mx = a.reduce((s, q) => s + q[0], 0) / n, my = a.reduce((s, q) => s + q[1], 0) / n; let u = 0, d = 0; for (const [x, y] of a) { u += (x - mx) * (y - my); d += (x - mx) ** 2; } return d ? u / d * 7 * DAY : 0; };
/** Разбор: что изменилось и что предложить. Калории не раньше чем через 2 недели, мышцы через 4: раньше это случайность. */
export function review(p, now = Date.now()) {
  const ms = measures(), tips = [], rows = []; if (!ms.length) return { rows, tips };
  for (const [k, d] of Object.entries(MEAS)) { const a = series(k, ms); if (a.length) { const l = a.at(-1), pr = a.at(-2); rows.push({ k, n: d.n, u: d.u, now: l[1], t: l[0], d: pr ? l[1] - pr[1] : null, all: a.length > 2 ? l[1] - a[0][1] : null, from: a[0][0], less: d.less }); } }
  const ws = S.workouts(), c = B.calc(p), oldest = ms[0].t, teen = p.age < 18;
  // 1. регулярность: без неё менять план рано
  const first = ws.at(-1)?.t, two = ws.filter(w => now - w.t < 14 * DAY).length, plan = p.days * 2, lazy = first && now - first > 14 * DAY && two < plan * .6;
  if (lazy) { const d = Math.max(1, Math.round(two / 2)); tips.push({ t: 'Сначала регулярность', d: `За две недели вышло ${two} из ${plan} тренировок. Пока так, менять упражнения рано.`, act: d < p.days ? { n: `Поставить ${d} в неделю`, set: { days: d } } : null }); }
  // 2. вес и калории
  const from = Math.max(now - 35 * DAY, p.adjT || 0), w = series('kg', ms).filter(q => q[0] >= from), span = w.length > 1 ? (w.at(-1)[0] - w[0][0]) / DAY : 0;
  if (span >= 13) {
    const r = slope(w) / w.at(-1)[1] * 100, wa = series('waist', ms).filter(q => q[0] >= from), dw = wa.length > 1 ? wa.at(-1)[1] - wa[0][1] : 0, adj = p.adj || 0, step = (q, t, d) => tips.push({ t, d, act: Math.abs(adj + q) <= 600 ? { n: `${q > 0 ? 'Добавить' : 'Убрать'} ${Math.abs(q)} ккал`, set: { adj: adj + q, adjT: now } } : null }), kw = KG(Math.abs(r / 100 * w.at(-1)[1]));
    if (r < -1.1) step(200, 'Вес падает слишком быстро', `Примерно ${kw} кг в неделю. Так уходят и мышцы. Если ты этого не хотел, покажись врачу.`);
    else if (c.goal === 'gain') { if (r < .1 && !lazy) step(150, 'Вес почти не растёт', 'Для роста мышц не хватает еды.'); else if (r > .6 && dw > 1) step(-150, 'Талия растёт быстрее, чем надо', `Плюс ${KG(dw)} см. Часть прибавки уходит в жир.`); else if (r >= .1) tips.push({ ok: 1, t: 'Вес растёт как надо', d: `Примерно ${kw} кг в неделю. Калории не меняем.` }); }
    else if (c.goal === 'lose') { if (r > -.2 && dw > -1) { if (c.kcal - 150 >= c.bmr) step(-150, 'Вес стоит на месте', 'За две недели почти ничего не изменилось.'); else tips.push({ t: 'Вес стоит на месте', d: 'Еды уже мало, урезать дальше нельзя. Лучше больше ходить: 30 минут в день.' }); } else tips.push({ ok: 1, t: 'Худеешь в хорошем темпе', d: `${r < -.05 ? `Примерно ${kw} кг в неделю. ` : `Талия меньше на ${KG(Math.abs(dw))} см. `}Калории не меняем.` }); }
    else if (!teen && Math.abs(r) > .4) step(r > 0 ? -100 : 100, r > 0 ? 'Вес понемногу растёт' : 'Вес понемногу падает', `Примерно ${kw} кг в неделю, а цель держать форму.`);
    else tips.push({ ok: 1, t: 'Вес держится', d: 'Калории не меняем.' });
  }
  // 3. отстающие мышцы
  const mf = Math.max(now - 70 * DAY, p.focT || 0), lag = [], grew = [];
  if (!lazy && c.goal !== 'lose') for (const [k, d] of Object.entries(MEAS)) { if (!d.m.length || d.less) continue; const a = series(k, ms).filter(q => q[0] >= mf); if (a.length < 2 || a.at(-1)[0] - a[0][0] < 27 * DAY) continue; const ch = a.at(-1)[1] - a[0][1]; (ch < .5 ? lag : grew).push([k, ch]); }
  if (lag.length) { const add = lag.sort((a, b) => a[1] - b[1]).slice(0, 2).map(q => q[0]), m = [...new Set(add.map(k => MEAS[k].m[0]))]; tips.push({ t: `Не растёт: ${add.map(k => MEAS[k].n.toLowerCase()).join(', ')}`, d: 'За месяц меньше полсантиметра. Добавлю подходы на эти мышцы и поставлю их в начало, пока есть силы.', act: { n: 'Сделать упор', set: { focus: m, focT: now } } }); }
  else if (grew.length) tips.push({ ok: 1, t: `Растёт: ${grew.map(q => MEAS[q[0]].n.toLowerCase()).join(', ')}`, d: 'План работает, тренировки не меняем.' });
  const ch = Math.max(p.adjT || 0, p.focT || 0); if (!tips.length && ch && now - ch < 14 * DAY) tips.push({ ok: 1, t: 'Смотрим, как сработает', d: `План изменён ${short(ch)}. Две недели ничего не трогаем, потом сравню замеры.` });
  if (!tips.length) { const left = Math.ceil(14 - (now - oldest) / DAY); tips.push({ ok: 1, t: ms.length === 1 ? 'Первый замер записан' : 'Пока рано делать выводы', d: left > 0 ? `За несколько дней разница случайная: вода, еда, как легла лента. Первые выводы через ${left} дн.` : 'Замеряй вес и обхваты каждый раз, тогда станет видно, что менять.' }); }
  return { rows, tips };
}

/* ---------- экраны ---------- */
export default function (u) {
  const { $, on, show, openSheet, closeSheet, buzz, toast, ask, pl, ico, go, range, ruler, sheet } = u, P = u.p;
  const stock = s => { if (s.left == null) return 'Остаток не указан'; const d = daysLeft(s); return s.left <= 0 ? 'Закончилось' : `Осталось ${KG(s.left)} ${s.u}, ${d ? `хватит на ${pl(d, 'день', 'дня', 'дней')}` : 'меньше чем на день'}`; };
  function supsScreen(keep) {
    const list = sups(), key = dayKey(), t = taken()[key] || {}, done = list.filter(s => (t[s.id] || 0) >= s.per).length, all = taken(), week = s => { let n = 0; for (let i = 0; i < 7; i++) if ((all[dayKey(Date.now() - i * DAY)]?.[s.id] || 0) >= s.per) n++; return n; };
    const teen = P().age < 18, free = Object.entries(CAT).filter(([id, c]) => !list.some(s => s.id === id) && !(teen && c.adult));
    show(`<div class="page"><h1>Добавки</h1><p>${list.length ? done === list.length ? 'На сегодня всё принято.' : `Сегодня принято ${done} из ${list.length}. Нажми на кружок, когда примешь.` : 'Отмечай, что принимаешь. Я посчитаю остаток и скажу, когда пора купить.'}</p>
    ${list.length ? `<div class="sups">${list.map(s => { const n = Math.min(s.per, t[s.id] || 0), ok = n >= s.per, low = s.left != null && daysLeft(s) <= 7; return `<div class="${ok ? 'ok' : ''}"><button class="tick" data-t="${esc(s.id)}" aria-pressed="${ok}" aria-label="${esc(s.n)}: ${ok ? 'принято, отменить' : 'отметить приём'}">${ok ? ico('check') : s.per > 1 ? `${n}/${s.per}` : ''}</button><button class="open" data-s="${esc(s.id)}"><span><h3>${esc(s.n)}</h3><p>${KG(s.dose)} ${s.u}${s.per > 1 ? `, ${pl(s.per, 'раз', 'раза', 'раз')} в день` : ' в день'}. За неделю ${week(s)} из 7</p><p class="${low ? 'low' : ''}">${stock(s)}${low && s.left > 0 ? '. Пора купить' : ''}</p></span></button></div>`; }).join('')}</div>` : ''}
    <h2>${list.length ? 'Добавить ещё' : 'Что принимаешь?'}</h2><div class="chips">${free.map(([id, c]) => `<button data-c="${id}">${c.n}</button>`).join('')}<button data-c="own">Своя добавка</button></div>
    <p class="note">${teen ? 'Креатин и предтреники до 18 лет не предлагаю: их стоит обсудить с врачом. ' : ''}Добавки не обязательны, сон и еда важнее. Дозу смотри на упаковке. Если принимаешь лекарства, беременна или есть болезни, спроси врача.</p></div>`, { tab: 1, keep });
    on('[data-c]', b => edit(b.dataset.c)); on('[data-s]', b => edit(b.dataset.s));
    on('[data-t]', b => { const list = sups(), s = list.find(x => x.id === b.dataset.t), a = taken(), d = { ...(a[key] || {}) }, n = d[s.id] || 0, full = n >= s.per, back = full ? n : -1; d[s.id] = full ? 0 : n + 1; if (s.left != null) s.left = Math.max(0, Math.round((s.left + back * s.dose) * 100) / 100); a[key] = d; setTaken(a); S.set('sups', list); buzz(full ? 'sel' : 'ok'); if (s.left === 0 && !full) toast(`${s.n}: упаковка закончилась`); supsScreen(true); u.dots(); });
  }
  function edit(id) {
    const list = sups(), old = list.find(s => s.id === id), c = CAT[id], s = old || { id: c ? id : 'x' + Date.now().toString(36), n: c?.n || '', u: c?.u || 'капс.', dose: c?.dose || 1, per: 1, left: null }, own = !c;
    openSheet(`<h2>${old || c ? esc(s.n) : 'Своя добавка'}</h2>${c ? `<p class="note">${c.d}</p>` : ''}${own ? `<label class="fld">Название<input class="field" id="s-n" maxlength="30" value="${esc(s.n)}"></label><div class="fld">В чём считать<div class="pick five" id="s-u">${UNITS.map(q => `<button type="button" data-u="${q}" aria-pressed="${q === s.u}">${q}</button>`).join('')}</div></div>` : ''}
    <div class="row"><label class="fld">За один раз, <i>${s.u}</i><input class="field" id="s-d" inputmode="decimal" value="${KG(s.dose)}"></label><label class="fld">Сейчас есть, <i>${s.u}</i><input class="field" id="s-l" inputmode="decimal" placeholder="например, ${c?.pack || 60}" value="${s.left == null ? '' : KG(s.left)}"></label></div>
    <div class="fld">Сколько раз в день<div class="pick three" id="s-p">${[1, 2, 3].map(q => `<button type="button" data-p="${q}" aria-pressed="${q === s.per}">${q}</button>`).join('')}</div></div><p class="note" id="s-h"></p>
    ${old ? `<button class="btn line" data-buy>Купил упаковку: плюс ${KG(s.pack || c?.pack || 60)} ${s.u}</button>` : ''}<button class="btn" data-save>${old ? 'Сохранить' : 'Добавить'}</button>${old ? '<button class="btn bad" data-rm>Убрать из списка</button>' : ''}`);
    const q = x => $(x, sheet), hint = () => { const l = q('#s-l').value.trim(), d = num(q('#s-d').value) * s.per; q('#s-h').textContent = l && d ? `Хватит на ${pl(Math.floor(num(l) / d + 1e-6), 'день', 'дня', 'дней')}.` : 'Напиши, сколько осталось, и я посчитаю, на сколько дней хватит.'; }; hint(); sheet.querySelectorAll('input').forEach(i => i.oninput = hint);
    on('[data-u]', b => { s.u = b.dataset.u; buzz('sel'); sheet.querySelectorAll('[data-u]').forEach(x => x.setAttribute('aria-pressed', x === b)); sheet.querySelectorAll('.fld i').forEach(i => i.textContent = s.u); }, sheet); on('[data-p]', b => { s.per = +b.dataset.p; buzz('sel'); sheet.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', x === b)); hint(); }, sheet);
    const buy = q('[data-buy]'); if (buy) buy.onclick = () => { q('#s-l').value = KG(num(q('#s-l').value) + (s.pack || c?.pack || 60)); buzz(); hint(); };
    q('[data-save]').onclick = () => { if (own) s.n = q('#s-n').value.trim(); if (!s.n) return toast('Напиши название'); s.dose = num(q('#s-d').value); if (!s.dose) return toast('Сколько принимаешь за один раз?'); const l = q('#s-l').value.trim(); if (l && s.left == null) s.pack = num(l); s.left = l ? num(l) : null; if (!old) list.push(s); if (JSON.stringify(list).length > 3900) return toast('Слишком много добавок, убери лишние'); S.set('sups', list); buzz('ok'); closeSheet(); supsScreen(true); u.dots(); };
    const rm = q('[data-rm]'); if (rm) rm.onclick = () => ask(`Убрать «${s.n}» из списка?`, () => { S.set('sups', list.filter(x => x.id !== id)); closeSheet(); supsScreen(true); u.dots(); });
  }

  /* замеры */
  const chosen = () => P().meas || ['kg', 'chest', 'waist', 'arm', 'thigh'];
  function measureStart() {
    const sel = new Set(chosen()), m = measures();
    show(`<div class="page"><h1>Замеры</h1><p>Нужна мягкая лента. Займёт пару минут. Меряй в одно и то же время, до тренировки.</p><div class="ask"><span>Что замеряем?</span><div class="pick three">${Object.entries(MEAS).map(([k, d]) => `<button data-k="${k}" aria-pressed="${sel.has(k)}">${d.n}</button>`).join('')}</div></div><div class="ask"><span>Как часто напоминать?</span><div class="pick three">${[[7, 'Каждую неделю'], [14, 'Раз в 2 недели'], [28, 'Раз в месяц']].map(([n, t]) => `<button data-e="${n}" aria-pressed="${every(P()) === n}">${t}</button>`).join('')}</div></div><div class="stick" style="margin-top:38px"><button class="btn">${m.length ? 'Начать замер' : 'Начать первый замер'}</button></div></div>`, { back: () => go('prog') });
    on('[data-k]', b => { const k = b.dataset.k; sel.has(k) ? sel.delete(k) : sel.add(k); b.setAttribute('aria-pressed', sel.has(k)); buzz('sel'); }); on('[data-e]', b => { u.patch({ mday: +b.dataset.e }); buzz('sel'); u.app.querySelectorAll('[data-e]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    $('#app .btn').onclick = () => { const l = Object.keys(MEAS).filter(k => sel.has(k)); if (!l.length) return toast('Выбери хотя бы один замер'); u.patch({ meas: l }); step(l, 0, {}); };
  }
  function step(list, i, got) {
    if (i >= list.length) { if (!Object.keys(got).length) return go('prog'); const t = Date.now(), same = measures().filter(x => dayKey(x.t) === dayKey(t)); let v = {}; for (const x of same) { v = { ...v, ...x.v }; S.del(x.k); } S.set('m_' + t.toString(36), { t, v: { ...v, ...got } }); if (got.kg) u.weight(got.kg); buzz('ok'); u.dots(); return report(true); }
    const k = list[i], d = MEAS[k], a = series(k), prev = a.at(-1), o = { [k]: got[k] ?? prev?.[1] ?? (k === 'kg' ? P().kg : Math.round(P().h * d.k)) }, at = d.back ? F.N / 2 : 0;
    show(`<div class="meas"><div class="fig"><div class="steps">${list.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><canvas width="${F.W}" height="${F.H}" role="img" aria-label="Где мерить: ${d.n}"></canvas></div><div class="low"><h2>${d.n}</h2><p class="note">${d.how}${prev ? ` Было ${KG(prev[1])} ${d.u}.` : ''}</p>${range(k, '', d.a, d.b, d.s, d.u, d.big, o)}<button class="btn">${i < list.length - 1 ? 'Записать и дальше' : 'Записать'}</button><button class="btn bad" data-skip>Пропустить</button></div></div>`, { back: () => i ? step(list, i - 1, got) : measureStart(), swap: i > 0 });
    ruler($('.num-ask'), o); const cv = $('.fig canvas'), tint = Object.fromEntries(d.m.map(m => [m, [255, 62, 68, 1]])); Promise.all([F.frame('white', at), F.loadMask(at)]).then(() => F.draw(cv, at, tint)).catch(() => {});
    // приблизить нужное место
    if (d.m.length) F.center(at, d.m[0]).then(c => { if (c) cv.style.transform = `translate(-50%, ${-Math.max(0, Math.min(.5, c.y - .22)) * 100}%)`; }).catch(() => {});
    $('.low .btn').onclick = () => { got[k] = o[k]; buzz(); step(list, i + 1, got); }; $('[data-skip]').onclick = () => { delete got[k]; step(list, i + 1, got); };
  }
  const delta = (d, u_) => Math.abs(d) < .05 ? 'без изменений' : `${d > 0 ? '+' : '−'}${KG(Math.abs(d))} ${u_}`;
  const change = r => { if (r.d == null) return `первый замер, ${short(r.t)}`; const since = `с ${short(r.from)}`; if (r.all == null) return `${delta(r.d, r.u)} ${since}`; return Math.abs(r.d) < .05 ? `${delta(r.all, r.u)} ${since}` : `${delta(r.d, r.u)} с прошлого раза, ${delta(r.all, r.u)} ${since}`; };
  const rowsHtml = rows => `<table class="facts">${rows.map(r => `<tr><td>${r.n}<small>${change(r)}</small></td><td>${KG(r.now)} ${r.u}</td></tr>`).join('')}</table>`;
  const tipsHtml = tips => tips.map((t, i) => `<div class="advice ${t.ok ? 'ok' : ''}"><h3>${t.t}</h3><p>${t.d}</p>${t.act ? `<button data-tip="${i}">${t.act.n}</button>` : ''}</div>`).join('');
  const wireTips = (tips, then) => on('[data-tip]', b => { const t = tips[+b.dataset.tip]; u.patch(t.act.set); buzz('ok'); toast(t.act.set.focus ? 'Готово. Подходы добавятся в следующие тренировки.' : t.act.set.adj != null ? `Готово. Новая норма: ${B.calc(P()).kcal} ккал.` : 'Готово, план изменён.'); then(); });
  function report(fresh) {
    const r = review(P()); show(`<div class="page"><h1>${fresh ? 'Записал' : 'Разбор'}</h1><p>Смотрю на замеры и тренировки вместе. Менять план или нет, решаешь ты.</p>${tipsHtml(r.tips)}<h2>Что изменилось</h2>${rowsHtml(r.rows)}<button class="btn">К прогрессу</button></div>`, { back: () => go('prog') }); wireTips(r.tips, () => report(false)); $('#app .page > .btn').onclick = () => go('prog');
  }
  /** Блок для страницы «Прогресс» */
  function block() {
    const p = P(), ms = measures(), r = review(p), due = measureDue(p), last = ms.at(-1), next = last ? Math.max(0, Math.ceil(every(p) - (Date.now() - last.t) / DAY)) : 0;
    return { html: `<h2>Замеры тела</h2>${ms.length ? `<p class="note">${due ? 'Пора замерить снова.' : `Следующий замер через ${pl(next, 'день', 'дня', 'дней')}.`}</p>${rowsHtml(r.rows)}${tipsHtml(r.tips.filter(t => !t.ok || r.tips.length === 1))}` : '<p class="note">Вес, талия, бицепс и другие. По ним видно, растут ли мышцы, и я подскажу, что поменять в тренировках и еде.</p>'}${p.focus?.length ? `<p class="warn">Сейчас упор: ${p.focus.map(m => MUSCLES[m][0].toLowerCase()).join(', ')}. <button class="link" data-nofocus>Убрать</button></p>` : ''}<button class="btn ${due || !ms.length ? '' : 'line'}" data-measure>${ms.length ? 'Новый замер' : 'Сделать первый замер'}</button>${ms.length ? '<button class="link" data-mhist>Все замеры</button>' : ''}`,
      wire: again => { wireTips(r.tips.filter(t => !t.ok || r.tips.length === 1), again); on('[data-measure]', measureStart); on('[data-nofocus]', () => { u.patch({ focus: [], focT: Date.now() }); again(); }); on('[data-mhist]', hist); } };
  }
  function hist() { const ms = measures().reverse(); openSheet(`<h2>Все замеры</h2><table class="facts">${ms.map(x => `<tr><td>${short(x.t)}<small>${Object.entries(x.v).filter(([k]) => MEAS[k]).map(([k, v]) => `${MEAS[k].n.toLowerCase()} ${KG(v)} ${MEAS[k].u}`).join(', ')}</small></td><td><button class="ico" style="display:inline-grid" data-md="${x.k}" aria-label="Удалить замер">${ico('x')}</button></td></tr>`).join('')}</table>`); on('[data-md]', b => ask('Удалить этот замер?', () => { S.del(b.dataset.md); closeSheet(); go('prog'); }), sheet); }
  return { supsScreen, measureStart, block };
}

import { EX, PLANS, MUSCLES, GEAR, PAIN, GROUPS } from './data.js?v=2';
import * as S from './store.js?v=2';
import * as F from './figure.js?v=2';
import * as B from './brain.js?v=2';
import * as A_ from './sound.js?v=2';
import bodyUi, { supsDue, measureDue } from './body.js?v=2';
const tg = window.Telegram?.WebApp, $ = (s, r = document) => r.querySelector(s), app = $('#app'), tabs = $('#tabs'), sheet = $('#sheet');
const v = n => tg?.isVersionAtLeast?.(n), buzz = (k = 'light') => { try { v('6.1') && (k === 'ok' ? tg.HapticFeedback.notificationOccurred('success') : k === 'sel' ? tg.HapticFeedback.selectionChanged() : tg.HapticFeedback.impactOccurred(k)); } catch {} };
const I = { map: '<circle cx="12" cy="5" r="2.6"/><path d="M5 10c4 1.6 10 1.6 14 0M9 11v4l-1.5 6M15 11v4l1.5 6M9 15h6"/>', train: '<path d="M3 9v6M6.5 6.5v11M17.5 6.5v11M21 9v6M6.5 12h11"/>', prog: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', me: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', swap: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', vol: '<path d="M4 10v4h3.5L12 18V6l-4.500 4z"/><path d="M15.500 9.200a4 4 0 010 5.600M18 6.800a7.500 7.500 0 010 10.400"/>', mute: '<path d="M4 10v4h3.500L12 18V6l-4.500 4zM16 10l4.500 4.500M20.500 10L16 14.500"/>', pill: '<path d="M10 4.6l9.4 9.4a4 4 0 01-5.600 5.600L4.400 10.200A4 4 0 0110 4.600zM7.200 13l5.700-5.700"/>', check: '<path d="M5 12.5l4.500 4.500L19 7.500"/>', play: '<path d="M8 5.500v13l10.500-6.5z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>' };
const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`, pl = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;
const thumb = id => `<img src="img/pic/${id}.webp" alt="" loading="lazy" onerror="this.removeAttribute('src')">`, names = a => a.map(m => MUSCLES[m][0].toLowerCase()).join(', ');
let p = B.prof(), tab = 'map', kill = [], back = [], sheetKill = [], W = null;
const clean = () => { kill.forEach(f => f()); kill = []; }, on = (sel, fn, r = app) => r.querySelectorAll(sel).forEach(b => b.onclick = e => fn(b, e));
let tt; const toast = t => { const n = $('#toast'); n.textContent = t; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => n.classList.remove('on'), 2600); };
const ask = (text, yes) => tg?.showConfirm && v('6.2') ? tg.showConfirm(text, ok => ok && yes()) : confirm(text) && yes();
const color = c => { try { v('6.1') && tg.setHeaderColor(c); v('7.10') && tg.setBottomBarColor(c); } catch {} };
function bb() { if (v('6.1')) back.length || (!sheet.hidden && !sheet.dataset.out) ? tg.BackButton.show() : tg.BackButton.hide(); }
const calmUi = matchMedia('(prefers-reduced-motion:reduce)').matches;
/** o.keep: тот же экран с новыми данными, без перехода и без прыжка наверх */
function show(html, o = {}) {
  clean(); closeSheet(true); const top = o.keep ? app.scrollTop : 0; document.body.style.background = o.dark ? '#2443c4' : '#fff'; app.innerHTML = html; app.classList.toggle('tabbed', !!o.tab); app.scrollTop = top; tabs.hidden = !o.tab; back = o.back ? [o.back] : []; color(o.dark ? '#2443c4' : '#ffffff'); bb();
  if (!o.keep && !calmUi) app.firstElementChild?.animate?.(o.dark ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function tabbar() { if (!tabs.children.length) { tabs.innerHTML = [['map', 'Мышцы'], ['train', 'Тренировки'], ['sup', 'Добавки'], ['prog', 'Прогресс'], ['me', 'Профиль']].map(([k, n]) => `<button data-t="${k}">${ico(k === 'sup' ? 'pill' : k)}${n}</button>`).join(''); on('[data-t]', b => { buzz('sel'); go(b.dataset.t); }, tabs); } for (const b of tabs.children) b.dataset.t === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); dots(); }
const dots = () => { for (const b of tabs.children) b.classList.toggle('dot', b.dataset.t === 'sup' ? supsDue() : b.dataset.t === 'prog' ? measureDue(p) : false); };
function go(t, x) { tab = t; ({ map: map_, train: train_, prog: prog_, me: me_, sup: () => U.supsScreen() })[t](x); tabbar(); }
function openSheet(html, clear) { const same = !sheet.hidden && !sheet.dataset.out; delete sheet.dataset.out; clearTimeout(outT); sheetKill.forEach(f => f()); sheetKill = []; sheet.className = (clear ? 'clear' : '') + (same ? ' same' : ''); sheet.innerHTML = `<div class="dim"></div><section class="body" role="dialog" aria-modal="true"><button class="ico close" aria-label="Закрыть">${ico('x')}</button>${html}</section>`; sheet.hidden = false; $('.dim', sheet).onclick = $('.close', sheet).onclick = () => closeSheet(); bb(); }
let onClose = null, outT = 0; const gone = () => { sheet.hidden = true; sheet.innerHTML = ''; delete sheet.dataset.out; sheetKill.forEach(f => f()); sheetKill = []; bb(); };
function closeSheet(now) { if (sheet.hidden || sheet.dataset.out) { if (now === true && !sheet.hidden) { clearTimeout(outT); gone(); } return; } const f = onClose; onClose = null; if (now === true || calmUi) gone(); else { sheet.dataset.out = 1; outT = setTimeout(gone, 190); } f?.(); bb(); }

/* ---------- начало: переход ---------- */
function intro(after) {
  show(`<div class="stage intro"><canvas width="${F.W}" height="${F.H}" role="img" aria-label="Спортивный парень превращается в белую фигуру с мышцами"></canvas><button class="turn skip">Пропустить</button><div class="bar"><i></i></div><div class="name"><h1>MuscleMap</h1><p>Покажет, чем тренировать каждую мышцу,<br>и проведёт тренировку</p></div><button class="btn">${after ? 'Вернуться' : 'Начать'}</button></div>`, { dark: 1 });
  let dead = false; const st = $('.stage'), cv = $('canvas'), fit = () => { const h = Math.min(st.clientHeight * .86, st.clientWidth * 1.12 * 2); cv.style.height = h + 'px'; cv.style.top = Math.max(0, (st.clientHeight - h) * .42) + 'px'; }; fit(); addEventListener('resize', fit); kill.push(() => removeEventListener('resize', fit));
  const out = () => after ? after() : form(0), done = () => { st.classList.add('done'); $('.skip')?.remove(); buzz('medium'); }; $('.skip').onclick = out; F.frame('human', 0).then(() => { const x = cv.getContext('2d'); F.img('img/t72/human/00.webp').then(i => !dead && !$('.done') && x.drawImage(i, 0, 0, F.W, F.H)); }).catch(() => {});
  kill.push(() => dead = true); const go1 = () => { if (dead) return; $('.bar')?.remove(); kill.push(F.intro(cv, done)); };
  F.warm(k => { const b = $('.bar i'); if (b) b.style.width = k * 100 + '%'; }).then(go1); $('.btn').onclick = out;
}

/* ---------- анкета ---------- */
const G = 12; // ширина одного деления линейки
/** Число: крутишь линейку пальцем, жмёшь − и + (можно держать) или нажимаешь на число и вводишь. */
const range = (k, n, a, b, s, u, big, o = p) => `<div class="ask num-ask" data-k="${k}" data-a="${a}" data-b="${b}" data-s="${s}"><label>${n}<span><input id="n-${k}" inputmode="${s < 1 ? 'decimal' : 'numeric'}" value="${B.KG(o[k])}" aria-label="${n || u}, ${u}"><em>${u}</em></span></label><div class="ruler"><button type="button" data-st="-1" aria-label="${n}: меньше">−</button><div class="strip" tabindex="-1"><div class="ticks">${Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => { const per = Math.round(big / s), z = Math.round(a / s) + i, m = z % per === 0; return `<i${m ? ` class="m" data-n="${Math.round(z * s)}"` : per % 2 === 0 && z % (per / 2) === 0 ? ' class="h"' : ''}></i>`; }).join('')}</div></div><button type="button" data-st="1" aria-label="${n}: больше">+</button></div></div>`;
const pick = (k, n, opts, cls = '', multi) => `<div class="ask"><span>${n}</span><div class="pick ${cls}" data-k="${k}" ${multi ? 'data-m' : ''}>${opts.map(([val, t, d]) => `<button type="button" data-v="${val}" aria-pressed="${multi ? p[k].includes(val) : String(p[k]) === String(val)}">${t}${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div></div>`;
function ruler(box, o = p) {
  const { k } = box.dataset, a = +box.dataset.a, b = +box.dataset.b, s = +box.dataset.s, el = $('.strip', box), inp = $('input', box); let mine = 0, raf = 0, lastBuzz = 0, at = 0;
  const pos = q => (q - a) / s * G, put = (q, smooth) => { o[k] = Math.min(b, Math.max(a, Math.round(Math.round(q / s) * s * 100) / 100)); mine = performance.now() + (smooth ? 350 : 80); el.scrollTo({ left: pos(o[k]), behavior: smooth ? 'smooth' : 'instant' }); if (document.activeElement !== inp) inp.value = B.KG(o[k]); };
  requestAnimationFrame(() => { put(o[k]); }); document.fonts?.ready.then(() => el.isConnected && performance.now() > mine && put(o[k]));
  el.onscroll = () => { if (performance.now() < mine) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const q = Math.min(b, Math.max(a, Math.round((a + Math.round(el.scrollLeft / G) * s) * 100) / 100)); if (q === o[k]) return; o[k] = q; inp.value = B.KG(q); const n = performance.now(); if (n - lastBuzz > 45) { lastBuzz = n; buzz('sel'); } }); };
  box.querySelectorAll('[data-st]').forEach(x => { const d = +x.dataset.st * s, stop = () => clearTimeout(at); x.onpointerdown = e => { e.preventDefault(); let w = 380; inp.blur(); const step = () => { put(o[k] + d); buzz('sel'); at = setTimeout(step, w); w = w > 300 ? 130 : Math.max(45, w * .92); }; step(); }; x.onpointerup = x.onpointerleave = x.onpointercancel = stop; kill.push(stop); x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') put(o[k] + d); }; });
  inp.onfocus = () => inp.select(); inp.oninput = () => { const q = parseFloat(inp.value.replace(',', '.')); if (q >= a && q <= b) put(q); }; inp.onblur = () => { inp.value = B.KG(o[k]); }; inp.onkeydown = e => e.key === 'Enter' && inp.blur();
}
function wire() {
  app.querySelectorAll('.num-ask').forEach(x => ruler(x));
  on('.pick button', b => { const g = b.parentElement, k = g.dataset.k, val = isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v; buzz('sel'); if ('m' in g.dataset) { p[k] = p[k].includes(val) ? p[k].filter(x => x !== val) : [...p[k], val]; b.setAttribute('aria-pressed', p[k].includes(val)); } else { p[k] = val; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); } });
}
const A = {
  body: () => pick('sex', 'Пол', [['m', 'Мужской'], ['f', 'Женский']], 'two') + range('age', 'Возраст', 12, 80, 1, 'лет', 10) + range('h', 'Рост', 130, 215, 1, 'см', 10) + range('kg', 'Вес', 35, 160, .5, 'кг', 5),
  goal: () => pick('goal', 'Цель', [['lose', 'Похудеть'], ['keep', 'Быть в форме'], ['gain', 'Набрать мышцы']]) + pick('day', 'Обычный день', [[0, 'В основном сижу', 'Учёба, офис, машина'], [1, 'Часто на ногах', 'Много хожу'], [2, 'Физическая работа', 'Стройка, склад, доставка']]),
  how: () => pick('lvl', 'Опыт', [[1, 'Новичок', 'Только начинаю или был большой перерыв'], [2, 'Занимаюсь', 'Несколько месяцев, основы знаю'], [3, 'Опытный', 'Больше года, работаю со штангой']]) + pick('days', 'Сколько раз в неделю', [1, 2, 3, 4, 5, 6].map(n => [n, n]), 'six') + pick('min', 'Сколько минут за раз', [10, 20, 30, 45, 60].map(n => [n, n]), 'five'),
  gear: () => pick('gear', 'Что есть под рукой? Можно несколько', Object.entries(GEAR), 'two', 1) + `<button class="link" data-all>Хожу в зал, есть всё</button>` + pick('pain', 'Что болит? Можно несколько', Object.entries(PAIN), 'two', 1) + `<p class="note">Уберу упражнения, которые нагружают эти места. Если болит сильно, сначала к врачу.</p>`,
};
const allGear = () => { const b = $('[data-all]'); if (b) b.onclick = () => { p.gear = Object.keys(GEAR); buzz('sel'); app.querySelectorAll('[data-k=gear] button').forEach(x => x.setAttribute('aria-pressed', true)); }; };
function form(i) {
  const st = [['Расскажи о себе', 'Крути линейку, жми − и + или нажми на число и введи сам.', 'body'], ['Чего хочешь?', 'От этого зависит, сколько нужно есть.', 'goal'], ['Как тренируешься?', 'Всё можно поменять в любой момент.', 'how'], ['Инвентарь и здоровье', 'Ничего нет и ничего не болит? Просто жми дальше.', 'gear']], [t, d, k] = st[i];
  show(`<div class="page"><div class="steps" aria-label="Шаг ${i + 1} из 4">${st.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><h1>${t}</h1><p>${d}</p>${A[k]()}<div class="stick" style="margin-top:38px"><button class="btn">${i < 3 ? `Дальше, шаг ${i + 2} из 4` : 'Готово, посчитать'}</button></div></div>`, { back: () => i ? form(i - 1) : intro() });
  wire(); allGear(); $('#app .btn').onclick = () => { S.set('profile', p); i < 3 ? form(i + 1) : result(true); };
}
function result(first) {
  const c = B.calc(p), g = { lose: 'чтобы худеть без голодания', keep: 'чтобы держать вес', gain: 'чтобы росли мышцы' }[c.goal], tot = c.prot * 4 + c.fat * 9 + c.carb * 4;
  const im = c.bmi < 18.5 ? 'ниже нормы' : c.bmi < 25 ? 'в норме' : c.bmi < 30 ? 'чуть выше нормы' : 'выше нормы';
  show(`<div class="page"><h1>Твоя норма</h1><div class="kcal"><div class="num">${c.kcal}</div><p>ккал в день, ${g}</p><div class="macro"><i style="flex:${c.prot * 4};background:var(--red)"></i><i style="flex:${c.fat * 9};background:var(--yellow)"></i><i style="flex:${c.carb * 4};background:#fff"></i></div><p>Белок ${c.prot} г, жиры ${c.fat} г, углеводы ${c.carb} г</p></div>${c.why ? `<p class="warn">${c.why}</p>` : ''}
  <table class="facts"><tr><td>Белок<small>Из него строятся мышцы: мясо, рыба, яйца, творог, бобовые</small></td><td>${c.prot} г</td></tr><tr><td>Вода<small>В жару и на тренировке больше</small></td><td>${B.KG(c.water)} л</td></tr><tr><td>Чтобы вес не менялся</td><td>${c.keep} ккал</td></tr>${p.age >= 18 ? `<tr><td>Индекс массы тела<small>${im}. У накачанных людей он завышен</small></td><td>${B.KG(c.bmi)}</td></tr>` : ''}</table>
  <p class="note">${c.adj ? `Поправка по твоим замерам: ${c.adj > 0 ? '+' : '−'}${Math.abs(c.adj)} ккал. ` : ''}Это оценка по формуле Миффлина и Сан-Жеора, точность примерно ±10%. Смотри на вес за 2–3 недели и поправляй. При болезнях, беременности и приёме лекарств спроси врача.</p><button class="btn">${first ? 'Дальше, к мышцам' : 'Готово'}</button></div>`, { back: () => first ? form(3) : go('me') });
  $('.btn').onclick = () => { S.set('profile', p); go(first ? 'map' : 'me'); };
}

/* ---------- карта мышц ---------- */
const RED = [255, 62, 68]; let angle = 0;
const heat = () => Object.fromEntries(Object.entries(B.load()).filter(([, k]) => k > .08).map(([m, k]) => [m, [...RED, .12 + k * .55]]));
// Подписи вокруг фигуры, как в атласе: [слева], [справа]
const NAMES = { front: [['delts', 'biceps', 'forearms', 'quads'], ['chest', 'abs', 'obliques', 'adductors']], back: [['traps', 'triceps', 'glutes', 'calves'], ['lats', 'lowback', 'hams']] }, SHORT = { adductors: 'Внутр.<br>бедро', hams: 'Бицепс<br>бедра', obliques: 'Косые', forearms: 'Пред-<br>плечья', quads: 'Перед<br>бедра', lats: 'Широчай-<br>шие' };
function map_(tour) {
  const t = B.today(p), act = S.get('active'), it = B.build(t.plan, p), h0 = heat(), tired = Object.keys(h0).length;
  show(`<div class="stage"><canvas width="${F.W}" height="${F.H}" role="img" aria-label="Фигура человека. Нажми на мышцу, чтобы увидеть упражнения"></canvas><svg class="lines" aria-hidden="true"></svg><div class="names"></div><svg class="lead" hidden><path/><circle r="5"/></svg><div class="top"><h1>Нажми<br>на мышцу</h1>${tired ? '<p><i></i>ещё устала</p>' : ''}</div><button class="turn">Спина</button><div class="today"><div><small>${act ? 'Не закончена' : 'Тренировка на сегодня'}</small><h3>${act ? act.n : t.plan.n}</h3><p>${act ? `Сделано подходов: ${act.items.reduce((a, x) => a + x.done.length, 0)}` : `${B.minutes(it)} мин, ${pl(it.length, 'упражнение', 'упражнения', 'упражнений')}${t.tired > .55 ? '. Мышцы ещё устали' : ''}`}</p></div><button class="btn">${act ? 'Продолжить' : 'Открыть'}</button></div></div>`, { tab: 1, dark: 1 });
  F.loadWhite(); const st = $('.stage'), cv = $('canvas'), ttl = $('.top h1'), svg = $('.lead'), lines = $('.lines'), box = $('.names'), card = $('.today'); let pick_ = null, raf = 0, shown = null, d = null, ver = 0;
  const alive = () => document.contains(cv), still = () => !d && !raf && !pick_;
  const fit = () => { const free = st.clientHeight - card.offsetHeight - 12, h = Math.min(free - 8, st.clientWidth * 2.05); cv.style.height = h + 'px'; cv.style.top = free - h + 2 + 'px'; names_(); }; addEventListener('resize', fit); kill.push(() => { removeEventListener('resize', fit); cancelAnimationFrame(raf); raf = 0; });
  const paint = () => { if (angle === shown) return; shown = angle; F.draw(cv, angle, pick_ ? { ...h0, [pick_]: [...RED, 1] } : h0); const i = F.mod(angle), txt = i > F.N / 4 && i < F.N * 3 / 4 ? 'Спереди' : 'Сзади', b = $('.turn'); if (b && b.textContent !== txt) b.textContent = txt; }, force = () => { if (!alive()) return; shown = null; paint(); };
  // подписи видны, когда фигура стоит ровно лицом или спиной
  async function names_() {
    const me = ++ver, i = F.mod(angle), side = i === 0 ? 'front' : i === F.N / 2 ? 'back' : null; if (!still() || !side) { st.classList.remove('named'); return; }
    const h = parseFloat(cv.style.height), w = h * F.W / F.H, top = parseFloat(cv.style.top), left = (st.clientWidth - w) / 2, y0 = parseFloat(getComputedStyle(st).getPropertyValue('--lab')) || 0, got = [];
    for (const [q, list] of NAMES[side].entries()) for (const m of list) { const c = await F.center(i, m, q).catch(() => null); if (c) got.push({ m, q, x: left + c.x * w, y: top + c.y * h }); } if (me !== ver || !alive() || !still()) return;
    const ttlB = $('.top').getBoundingClientRect().bottom - st.getBoundingClientRect().top; let html = '', path = '';
    for (const q of [0, 1]) { const a = got.filter(g => g.q === q).sort((x, y) => x.y - y.y); let min = Math.max(ttlB + 26, y0); for (const g of a) { g.ly = Math.max(min, g.y - 8); min = g.ly + 44; } const over = a.length ? a.at(-1).ly - (card.offsetTop - 26) : 0; if (over > 0) for (const g of a) g.ly -= over;
      for (const g of a) { html += `<button data-m="${g.m}" class="${q ? 'r' : 'l'}" style="top:${g.ly - 22}px"><span>${SHORT[g.m] || MUSCLES[g.m][0]}</span></button>`; g.html = 1; } }
    box.innerHTML = html; const R0 = st.getBoundingClientRect(); for (const b of box.children) { const g = got.find(x => x.m === b.dataset.m), r = $('span', b).getBoundingClientRect(), x = g.q ? r.left - R0.left - 5 : r.right - R0.left + 5; path += `<path d="M${x} ${g.ly}L${g.x} ${g.y}"/><circle cx="${g.x}" cy="${g.y}" r="3"/>`; b.onclick = () => choose(g.m); }
    lines.innerHTML = path; st.classList.add('named');
  }
  const move = (to, ms) => new Promise(done => { cancelAnimationFrame(raf); const a = angle, t0 = performance.now(); const f = n => { const u = Math.min(1, Math.max(0, (n - t0) / ms)), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; angle = a + (to - a) * e; paint(); if (u < 1) raf = requestAnimationFrame(f); else { raf = 0; angle = F.mod(to); force(); names_(); done(); } }; st.classList.remove('named'); raf = requestAnimationFrame(f); });
  const side = to => { const k = F.N, q = ((to - angle) % k + k * 1.5) % k - k / 2; return angle + q; };
  fit(); F.frame('white', F.mod(angle)).then(force, () => toast('Нет связи. Картинки загрузятся, когда появится интернет.')); F.loadMask(F.mod(angle)).then(() => { force(); names_(); }, () => {});
  const label = async m => { const c = await F.center(angle, m); if (!c || pick_ !== m) return; const top0 = parseFloat(cv.style.top), h = parseFloat(cv.style.height), w = h * F.W / F.H, y0 = top0 + c.y * h, dy = Math.min(0, st.clientHeight * .36 - y0); cv.style.transform = `translate(-50%,${dy}px)`; const s = st.getBoundingClientRect(), x = (st.clientWidth - w) / 2 + c.x * w, y = y0 + dy, t = ttl.getBoundingClientRect(), ty = t.bottom - s.top + 9; svg.removeAttribute('hidden'); svg.querySelector('path').setAttribute('d', `M18 ${ty}H${Math.min(Math.max(60, x - 26), 18 + t.width)}L${x} ${y}`); svg.querySelector('circle').setAttribute('cx', x); svg.querySelector('circle').setAttribute('cy', y); };
  const choose = async m => { endTour(); buzz('medium'); pick_ = m; st.classList.remove('named'); st.classList.add('picked'); force(); ttl.textContent = MUSCLES[m][0]; ttl.style.fontSize = MUSCLES[m][0].length > 9 ? '27px' : ''; label(m); muscle(m, () => { pick_ = null; if (!alive()) return; ttl.innerHTML = 'Нажми<br>на мышцу'; ttl.style.fontSize = ''; st.classList.remove('picked'); svg.setAttribute('hidden', ''); cv.style.transform = ''; force(); names_(); }); };
  const PX = 9 * 36 / F.N; // точек экрана на один кадр поворота
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); raf = 0; d = { x: e.clientX, y: e.clientY, a: angle, mv: 0, tr: [] }; };
  cv.onpointermove = e => { if (!d) return; const dx = e.clientX - d.x; d.mv = Math.max(d.mv, Math.hypot(dx, e.clientY - d.y)); if (d.mv > 7) { if (d.off == null) { d.off = dx; st.classList.remove('named'); } angle = d.a + (dx - d.off) / PX; paint(); } d.tr.push([e.timeStamp, e.clientX]); if (d.tr.length > 6) d.tr.shift(); };
  cv.onpointerup = cv.onpointercancel = async e => {
    if (!d) return; const q = d; d = null; if (q.mv <= 7) { if (e.type !== 'pointerup') return; const r = cv.getBoundingClientRect(), m = await F.hit(angle, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height).catch(() => null); if (m) choose(m); else names_(); return; }
    // докручиваем с той же скоростью и плавно останавливаем; рядом с «лицом» и «спиной» доводим ровно
    const a = q.tr[0], b = q.tr.at(-1), v0 = b && b[0] - a[0] > 8 && e.timeStamp - b[0] < 60 ? (b[1] - a[1]) / (b[0] - a[0]) / PX : 0; let end = angle + v0 * 330; const half = F.N / 2, mag = Math.round(end / half) * half; end = Math.abs(end - mag) < F.N * .09 ? mag : Math.round(end);
    const from = angle, t0 = performance.now(), ms = Math.min(900, 220 + Math.abs(end - from) * 22); const f = n => { const u = Math.min(1, Math.max(0, (n - t0) / ms)); angle = from + (end - from) * (1 - (1 - u) ** 3); paint(); if (u < 1) raf = requestAnimationFrame(f); else { raf = 0; angle = F.mod(end); force(); names_(); if (guide === 1) step(2); } }; raf = requestAnimationFrame(f);
  };
  $('.turn').onclick = () => { if (raf || d) return; buzz(); const i = F.mod(angle); move(side(i > F.N / 4 && i < F.N * 3 / 4 ? 0 : F.N / 2), 620).then(() => guide === 1 && step(2)); }; $('.today .btn').onclick = () => { endTour(); act ? player() : preview(t.plan); };
  // подсказки при первом входе
  let guide = 0; const tips = ['', ['Поверни фигуру', 'Проведи по ней пальцем вбок. Сзади тоже есть мышцы.'], ['Выбери мышцу', 'Нажми на мышцу или на её название. Покажу упражнения для неё.'], ['Или не выбирай', 'Внизу готовая тренировка на сегодня. Открой её и просто иди по шагам.']];
  function step(n) { guide = n; $('.tip')?.remove(); st.classList.toggle('g3', n === 3); if (n > 3) return endTour(); const b = document.createElement('div'); b.className = 'tip'; b.innerHTML = `<h3>${tips[n][0]}</h3><p>${tips[n][1]}</p><button>${n < 3 ? `Дальше, ${n} из 3` : 'Понятно'}</button>`; b.style.bottom = st.clientHeight - card.offsetTop + 12 + 'px'; st.append(b); $('button', b).onclick = () => step(n + 1); }
  function endTour() { if (!guide) return; guide = 0; $('.tip')?.remove(); st.classList.remove('g3'); S.set('tour', 1); }
  if (tour === true || (!S.get('tour') && !act && !S.workouts().length)) step(1);
}
const item = (e, extra = '', act = '') => `<div><button class="open" data-ex="${e.id}">${thumb(e.id)}<span><h3>${e.n}</h3><p>${extra || names(e.s.length ? [...e.m, ...e.s] : e.m)}</p></span></button>${act}</div>`;
function muscle(m, closed) {
  const [n, d] = MUSCLES[m], all = Object.values(EX).filter(e => e.m.includes(m)), ok = B.options(m, p), rest = all.filter(e => !ok.includes(e)), half = Object.values(EX).filter(e => e.s.includes(m) && B.fits(e, p)).slice(0, 4);
  openSheet(`<h2>${n}</h2><p class="note" style="padding-right:40px">${d}</p>${ok.length ? `<button class="btn" data-go>Собрать тренировку: ${names([m])}</button><p class="note">Или открой одно упражнение:</p><div class="lst">${ok.map(e => item(e)).join('')}</div>` : '<p>С твоим инвентарём и настройками отдельных упражнений нет. Ниже те, что тоже её нагружают.</p>'}${half.length ? `<h3>Ещё нагружают эту мышцу</h3><div class="lst">${half.map(e => item(e)).join('')}</div>` : ''}${rest.length ? `<h3>Сейчас не подходит</h3><div class="lst">${rest.map(e => item(e, B.why(e, p) || 'Нагружает больное место')).join('')}</div>` : ''}`, true);
  onClose = closed; on('[data-ex]', b => exercise(b.dataset.ex), sheet); const g = $('[data-go]', sheet); if (g) g.onclick = () => { const o = ok.slice(0, 3); preview({ id: 'm-' + m, n, d: '', items: o.map(e => ({ id: e.id, sets: o.length === 1 ? 4 : 3, rest: e.rest })) }); };
}
function exercise(id) {
  const e = EX[id], l = B.last(id), keep = onClose; onClose = null;
  openSheet(`<canvas class="demo" role="img" aria-label="${e.n}: показ движения"></canvas><h2>${e.n}</h2><p class="note">Работает: ${names(e.m)}${e.s.length ? `. Помогает: ${names(e.s)}` : ''}</p><ol class="how">${e.how.map(t => `<li><span>${t}</span></li>`).join('')}</ol><p class="warn"><b>Частая ошибка.</b> ${e.no}</p>${l ? `<p>В прошлый раз: ${l.sets.map(s => setText(e, s)).join(', ')}</p>` : ''}<button class="btn" data-one>Сделать 3 подхода</button>`); onClose = keep;
  sheetKill.push(F.demo($('.demo', sheet), id, e.t ? .7 : 1)); $('[data-one]', sheet).onclick = () => start({ n: e.n, items: [{ id, sets: 3, rest: e.rest }] });
}
const setText = (e, [kg, n]) => e.t ? `${n} с` : e.w ? `${B.KG(kg)} кг × ${n}` : `${n}`;

/* ---------- список тренировок ---------- */
function train_() {
  show(`<div class="page"><h1>Тренировки</h1><p>Выбери готовую, я проведу по шагам. Упражнения подобраны под твой инвентарь.</p><div class="plans">${PLANS.map(x => { const it = B.build(x, p, x.min || p.min); return B.possible(x, p) ? `<button data-p="${x.id}">${thumb(it.some(i => i.id === x.cover) ? x.cover : it[0].id)}<span><h3>${x.n}</h3><p>${x.d}<br>${B.minutes(it)} мин, ${pl(it.length, 'упражнение', 'упражнения', 'упражнений')}</p></span></button>` : ''; }).join('')}</div>${PLANS.some(x => !B.possible(x, p)) ? `<p class="note">Пока недоступно: ${PLANS.filter(x => !B.possible(x, p)).map(x => `«${x.n}»`).join(', ')}. ${p.pain.length ? 'Не хватает инвентаря или мешают больные места.' : 'Нужен инвентарь: хватит гантелей или турника.'} <button class="link" data-gear>Изменить</button></p>` : ''}<h2>Одна мышца</h2><div class="chips">${GROUPS.slice(1).map(m => `<button data-m="${m}">${MUSCLES[m][0]}</button>`).join('')}</div><h2>Все упражнения</h2><div class="lst">${Object.values(EX).map(e => item(e, names(e.m) + (B.why(e, p) ? '. ' + B.why(e, p) : ''))).join('')}</div></div>`, { tab: 1 });
  on('[data-gear]', () => { tab = 'me'; tabbar(); edit('gear'); }); on('[data-p]', b => { const x = PLANS.find(q => q.id === b.dataset.p); preview(x); }); on('[data-m]', b => muscle(b.dataset.m)); on('[data-ex]', b => exercise(b.dataset.ex));
}
function preview(plan, items, min = plan.min || p.min, keep) {
  items ||= plan.items || B.build(plan, p, min); for (const x of items) fetch(`img/mv24/${x.id}.webp`).catch(() => {}); /* заранее, чтобы в зале без связи всё было */ const isOwn = !!plan.items || !!plan.fixed;
  show(`<div class="page"><h1>${plan.n}</h1><p>${B.minutes(items)} мин, ${pl(items.length, 'упражнение', 'упражнения', 'упражнений')}. Покажу каждое и сам засеку отдых.</p>${isOwn ? '' : `<div class="pick five" aria-label="Сколько есть времени">${[10, 20, 30, 45, 60].map(m => `<button data-min="${m}" aria-pressed="${m === min}">${m}<small>мин</small></button>`).join('')}</div>`}<div class="lst">${items.map((x, i) => { const e = EX[x.id], t = B.target(x.id, p); return item(e, x.sec ? `${x.sec} секунд` : `${pl(x.sets, 'подход', 'подхода', 'подходов')} по ${e.t ? t.r + ' с' : pl(t.r, 'разу', 'раза', 'раз')}${t.w ? `, ${B.KG(t.w)} кг` : ''}${x.foc ? '<br><b style="color:var(--red)">Упор: на подход больше</b>' : ''}${t.up ? '<br><b style="color:var(--green)">Чуть больше, чем в прошлый раз</b>' : ''}`, `<button class="sw" data-sw="${i}" aria-label="Заменить: ${e.n}">${ico('swap')}<small>Другое</small></button>`); }).join('')}</div><div class="stick"><button class="btn" data-start>Начать тренировку</button></div></div>`, { back: () => go(tab), keep });
  on('[data-min]', b => { if (+b.dataset.min === min) return; buzz('sel'); preview(plan, null, +b.dataset.min, true); }); on('[data-ex]', b => exercise(b.dataset.ex)); on('[data-sw]', b => swap(items, +b.dataset.sw, () => preview(plan, items, min, true))); $('[data-start]').onclick = () => start({ n: plan.n, items });
}
function swap(items, i, then) {
  const used = new Set(items.map(x => x.id)), o = B.replace(items[i].id, p, used);
  openSheet(`<h2>Чем заменить</h2><p class="note">Вместо «${EX[items[i].id].n}»</p>${o.length ? `<div class="lst">${o.map(e => item(e)).join('')}</div>` : '<p>Замен с твоим инвентарём не осталось. Добавь инвентарь в разделе «Профиль».</p>'}`);
  on('[data-ex]', b => { const e = EX[b.dataset.ex], x = items[i]; items[i] = x.sec ? { ...x, id: e.id } : { id: e.id, sets: x.sets, rest: e.rest }; buzz('ok'); closeSheet(); then(); }, sheet);
}

/* ---------- сама тренировка ---------- */
let wake = null; const awake = async on_ => { try { if (on_ && !wake && document.visibilityState === 'visible') { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => wake = null); } else if (!on_) { wake?.release(); wake = null; } } catch {} };
const save = () => S.set('active', W, true);
function start({ n, items }) { const go_ = () => { W = { n, t: Date.now(), i: 0, items: items.map(x => ({ ...x, done: [] })), tl: null }; save(); player(); }; S.get('active') ? ask('Есть незаконченная тренировка. Начать новую? Сделанные подходы сохранятся.', () => { W = S.get('active'); store(); go_(); }) : go_(); }
function store() { const e = W.items.filter(x => x.done.length).map(x => [x.id, x.done]); if (e.length) { const last_ = W.upd || Date.now(), w = { t: W.t, d: Math.round((last_ - W.t) / 1000), n: W.n, e }; S.set('w_' + W.t.toString(36), w); S.del('active'); return w; } S.del('active'); return null; }
const HOLD = ['plank', 'sideplank', 'wallsit', 'hang'], PREP = 5;
function player() {
  W ||= S.get('active'); if (!W) return go('map'); A_.unlock(); awake(true); try { v('6.2') && tg.enableClosingConfirmation(); } catch {}
  show(`<div class="play"><div class="pic"><div class="prog"></div><button class="ico snd"></button><button class="ico x" aria-label="Закончить тренировку">${ico('x')}</button><canvas></canvas><div class="badge" hidden></div></div><div class="ctl"></div></div>`, { dark: 1, back: quit });
  const cv = $('.pic canvas'), ctl = $('.ctl'), badge = $('.badge'), snd = $('.snd'); let dm = null, cur = null, raf = 0, beat = 0;
  const halt = () => { cancelAnimationFrame(raf); clearInterval(beat); raf = beat = 0; }; kill.push(() => { halt(); A_.stop(); dm?.(); });
  const vis = () => { if (document.visibilityState === 'visible') awake(true); }; document.addEventListener('visibilitychange', vis); kill.push(() => document.removeEventListener('visibilitychange', vis)); $('.x').onclick = quit;
  const sndUi = () => { const o = A_.prefs().on; snd.innerHTML = ico(o ? 'vol' : 'mute'); snd.setAttribute('aria-label', o ? 'Выключить звук' : 'Включить звук'); }; sndUi(); snd.onclick = () => { const o = !A_.prefs().on; A_.setPrefs({ on: o }); sndUi(); buzz(); toast(o ? 'Звук включён' : 'Звук выключен'); };
  const pics = id => { if (cur === id) return; cur = id; dm?.(); dm = F.demo(cv, id, EX[id].t ? .7 : 1); };
  const prog = () => { const el = $('.prog'); if (el.children.length !== W.items.length) el.innerHTML = W.items.map(() => '<i><b></b></i>').join(''); W.items.forEach((x, i) => { el.children[i].firstChild.style.transform = `scaleX(${Math.min(1, x.done.length / x.sets)})`; }); };
  const len = () => W.tl.reduce((a, x) => a + x.s, 0) * 1000;
  const pos = () => { let t = (Date.now() - W.t0) / 1000; for (const [i, q] of W.tl.entries()) { if (t < q.s) return { i, k: q.k, left: q.s - Math.max(0, t), u: Math.max(0, t) / q.s }; t -= q.s; } return null; };
  const run = (tl, t0 = Date.now()) => { W.tl = tl; W.t0 = t0; save(); A_.plan(tl, t0); draw(); };
  const idle = () => { W.tl = null; A_.stop(); save(); };
  const work = (x, n) => x.sec || !EX[x.id].side ? [{ k: 'work', s: n }] : [{ k: 'work', s: n }, { k: 'switch', s: PREP }, { k: 'work', s: n }];
  const nextUp = () => { const k = W.items.findIndex((x, j) => j >= W.i && x.done.length < x.sets); return k < 0 ? W.items.findIndex(y => y.done.length < y.sets) : k; };
  const any = () => W.items.some(y => y.done.length), drop = () => { S.del('active'); end(); go('map'); };
  const log = (kg, n, at = Date.now()) => { const x = W.items[W.i]; x.done.push([kg, n]); W.upd = at; buzz('ok'); const k = nextUp(); if (k < 0) { halt(); A_.release(); return finish(); } W.i = k; run([{ k: 'rest', s: x.rest }], at); };
  const goalOf = x => { const prev = x.done.at(-1); return x.goal || x.sec || (prev ? prev[1] : B.target(x.id, p).r); };
  // отрезок кончился: работа -> запись и отдых, отдых -> следующий подход
  function over() { const at = W.t0 + len(), last = W.tl.at(-1).k, x = W.items[W.i]; if (last === 'work') return log(0, goalOf(x), at); W.tl = null; save(); if (x.sec && Date.now() - at < 2500) return run(work(x, x.sec), at); draw(); }
  function draw() { halt(); prog(); if (W.tl && !pos()) return over(); const x = W.items[W.i], mode = W.tl ? (W.tl[0].k === 'rest' ? 'rest' : 'run') : 'set'; pics(x.id); badge.hidden = mode !== 'rest'; badge.textContent = x.done.length ? 'Ещё подход' : 'Дальше'; W.tl ? clock(x, mode) : set_(x); if (!calmUi) $('.mid', ctl)?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); }
  const head = (x, sub) => `<div class="head"><div><h2>${EX[x.id].n}</h2><p>${sub}</p></div><button class="how-b" data-info>Как делать</button></div>`;
  const nth = x => x.sets > 1 ? `Подход ${x.done.length + 1} из ${x.sets}` : `Упражнение ${W.i + 1} из ${W.items.length}`;
  const ring = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle class="arc" cx="60" cy="60" r="53" pathLength="1" transform="rotate(-90 60 60)"/></svg>`;
  function set_(x) {
    const e = EX[x.id], t = B.target(x.id, p), prev = x.done.at(-1), kg = prev && e.w ? prev[0] : t.w, l = B.last(x.id), was = l && !x.done.length ? `. В прошлый раз ${l.sets.slice(0, 3).map(q => setText(e, q)).join(', ')}` : ''; const timed = e.t || x.sec; let goal = goalOf(x);
    ctl.innerHTML = head(x, nth(x) + was) + (timed
      ? `<div class="mid clock"><div class="ring">${ring}<b class="num">${goal}</b></div><div><h3></h3><p>Нажми «Старт». Дам ${PREP} секунд встать в позу и подам сигнал.</p></div></div><button class="btn" data-run>Старт</button><div class="act">${x.sec ? '' : '<button data-g="-5">−5 с</button><button data-g="5">+5 с</button>'}<button data-no>Не получается</button></div>`
      : `<div class="mid"><p class="say"></p><div class="row">${e.w ? `<div class="stepr"><button data-d="kg,-1" aria-label="Меньше веса">−</button><label><input id="kg" inputmode="decimal" value="${B.KG(kg)}">вес, кг</label><button data-d="kg,1" aria-label="Больше веса">+</button></div>` : ''}<div class="stepr"><button data-d="rp,-1" aria-label="Меньше повторов">−</button><label><input id="rp" inputmode="numeric" value="${goal}">раз</label><button data-d="rp,1" aria-label="Больше повторов">+</button></div></div></div><button class="btn" data-ok>Сделал подход</button><div class="act"><button data-no>Не получается</button></div>`);
    $('[data-info]', ctl).onclick = () => info(e); $('[data-no]', ctl).onclick = () => help(x);
    if (timed) {
      const tell = () => { $('.ring b', ctl).textContent = goal; $('.clock h3', ctl).textContent = `${HOLD.includes(x.id) ? 'Держи' : 'Делай'} ${pl(goal, 'секунду', 'секунды', 'секунд')}${e.side && !x.sec ? ' на каждую сторону' : ''}`; }; tell();
      on('[data-g]', b => { goal = x.goal = Math.min(300, Math.max(10, goal + +b.dataset.g)); save(); buzz('sel'); tell(); }, ctl); $('[data-run]', ctl).onclick = async () => { await A_.unlock(); buzz(); run([{ k: 'prep', s: PREP }, ...work(x, goal)]); }; return;
    }
    const num = id => { const q = parseFloat(($('#' + id)?.value || '0').replace(',', '.')); return isFinite(q) ? Math.min(999, Math.max(0, q)) : 0; };
    const say = () => { const n = Math.round(num('rp')), w = e.w ? num('kg') : 0; $('.say', ctl).textContent = `Сделай ${pl(n, 'раз', 'раза', 'раз')}${e.side ? ' на каждую сторону' : ''}${w ? ` с весом ${B.KG(w)} кг` : ''}, потом нажми кнопку. Вышло иначе? Поправь цифры.`; }; say();
    on('[data-d]', b => { const [id, q] = b.dataset.d.split(','); buzz('sel'); $('#' + id).value = B.KG(Math.max(id === 'rp' ? 1 : 0, num(id) + q * (id === 'kg' ? e.w : 1))); say(); }, ctl); ctl.querySelectorAll('input').forEach(q => { q.onfocus = () => q.select(); q.oninput = say; q.onkeydown = k => k.key === 'Enter' && q.blur(); });
    $('[data-ok]', ctl).onclick = () => { const r = Math.round(num('rp')); if (!r) return toast('Сколько раз получилось?'); A_.unlock(); log(e.w ? num('kg') : 0, r); };
  }
  const SAY = { prep: ['Приготовься', 'Встань в исходное положение. После звука вверх начинай.'], switch: ['Смени сторону', 'Повернись. После звука вверх начинай.'], rest: ['Отдыхай', ''] };
  function clock(x, mode) {
    const e = EX[x.id], hold = HOLD.includes(x.id); ctl.innerHTML = head(x, nth(x)) + `<div class="mid clock"><div class="ring">${ring}<b class="num" role="timer"></b></div><div><h3 aria-live="polite"></h3><p></p></div></div>` + (mode === 'rest' ? `<button class="btn" data-skip>Начать раньше</button><div class="act"><button data-a="-15">−15 с</button><button data-a="15">+15 с</button></div>` : `<button class="btn line" data-stop>Закончить раньше</button><div class="act"></div>`);
    const N_ = $('.ring b', ctl), arc = $('.arc', ctl), box = $('.clock', ctl), h = $('h3', box), t = $('p', box); let sec = -1, ph = -1; $('[data-info]', ctl).onclick = () => info(e);
    const tick = () => { const q = pos(); if (!q) { halt(); return over(); } arc.style.strokeDashoffset = q.u; const n = Math.ceil(q.left);
      if (q.i !== ph) { if (ph >= 0) buzz('ok'); ph = q.i; box.dataset.k = q.k; const z = q.k === 'work' ? [hold ? 'Держи' : 'Делай', 'Тик каждую секунду. Последние три громко, звук вниз значит стоп.'] : q.k === 'rest' ? ['Отдыхай', x.sec ? 'Дальше начнётся само, по сигналу.' : 'Подам сигнал, когда пора начинать.'] : SAY[q.k]; h.textContent = z[0]; t.textContent = A_.prefs().on ? z[1] : z[1].includes('Тик') ? 'Звук выключен, следи за кругом.' : z[1].replace('После звука вверх начинай.', 'Начинай, когда круг станет красным.').replace('Подам сигнал, когда пора начинать.', ''); }
      if (n !== sec) { sec = n; N_.textContent = n > 99 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : n; box.classList.toggle('last', n <= 3); if (n <= 3) buzz(q.k === 'work' ? 'medium' : 'light'); } };
    const loop = () => { tick(); if (raf) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); beat = setInterval(() => { if (W?.tl && !pos()) tick(); }, 400); tick();
    on('[data-a]', b => { const q = W.tl[0], gone_ = (Date.now() - W.t0) / 1000; q.s = Math.max(Math.ceil(gone_) + 1, q.s + +b.dataset.a); save(); buzz('sel'); A_.plan(W.tl, W.t0); }, ctl);
    const sk = $('[data-skip]', ctl); if (sk) sk.onclick = () => { idle(); x.sec ? run([{ k: 'prep', s: 3 }, ...work(x, x.sec)]) : draw(); };
    const sp = $('[data-stop]', ctl); if (sp) sp.onclick = () => { const q = pos(), done = !q ? 0 : q.k === 'work' ? Math.round(q.u * W.tl[q.i].s) : 0, full = q && q.i > 2 ? W.tl[1].s : 0; idle(); done >= 5 || full ? log(0, full ? Math.min(full, done || full) : done) : draw(); };
  }
  function help(x) {
    const e = EX[x.id]; openSheet(`<h2>Что не так?</h2><div class="pick"><button data-h="sw">Хочу другое упражнение<small>Покажу замену на те же мышцы</small></button><button data-h="pain">Болит<small>Уберу всё, что нагружает больное место</small></button><button data-h="skip">Пропустить<small>Перейдём к следующему упражнению</small></button></div>`);
    on('[data-h]', b => { const k = b.dataset.h; if (k === 'pain') return pain(e); if (k === 'sw') return change(x); closeSheet(true); x.sets = x.done.length; if (!x.sets) W.items.splice(W.i, 1); $('.prog').innerHTML = ''; go_(); }, sheet);
  }
  const go_ = () => { idle(); if (W.i >= W.items.length) W.i = 0; const k = nextUp(); if (k < 0) return any() ? finish() : drop(); W.i = k; save(); draw(); };
  function change(x) { const copy = W.items.map(q => ({ ...q })); swap(copy, W.i, () => { const n = copy[W.i]; if (x.done.length) { const left = x.sets - x.done.length; x.sets = x.done.length; W.items.splice(W.i + 1, 0, { ...n, sets: left, done: [] }); W.i++; } else W.items[W.i] = { ...n, done: [] }; $('.prog').innerHTML = ''; go_(); }); }
  function pain(e) {
    openSheet(`<h2>Где болит?</h2><p class="note">Сделаю замену без нагрузки на это место. Резкая боль, хруст или онемение? Остановись и покажись врачу.</p><div class="pick two">${Object.entries(PAIN).map(([k, n]) => `<button data-h="${k}">${n}</button>`).join('')}</div>`);
    on('[data-h]', b => { const h = b.dataset.h; if (!p.pain.includes(h)) { p.pain = [...p.pain, h]; S.set('profile', p); } const used = new Set(W.items.map(x => x.id)); let ch = 0; W.items = W.items.flatMap((x, j) => { if (j < W.i || x.done.length >= x.sets || !EX[x.id].p.includes(h)) return [x]; ch++; const o = B.replace(x.id, p, used)[0], left = x.sets - x.done.length, keep = x.done.length ? [{ ...x, sets: x.done.length }] : []; if (!o) return keep; used.add(o.id); return [...keep, { id: o.id, sets: left, rest: x.sec ? x.rest : o.rest, ...(x.sec ? { sec: x.sec } : {}), done: [] }]; }); closeSheet(true); $('.prog').innerHTML = ''; toast(ch ? 'Заменил всё, что туда нагружает. Вернуть можно в разделе «Профиль».' : 'Это упражнение туда почти не нагружает. Запомнил на будущее.'); go_(); }, sheet);
  }
  function info(e) { openSheet(`<h2>${e.n}</h2><ol class="how">${e.how.map(t => `<li><span>${t}</span></li>`).join('')}</ol><p class="warn"><b>Частая ошибка.</b> ${e.no}</p>`); }
  function quit() { openSheet(`<h2>Закончить тренировку?</h2><p>${any() ? 'Сделанные подходы сохранятся в прогресс.' : 'Пока нет ни одного подхода, сохранять нечего.'}</p><button class="btn" data-no>Продолжить тренировку</button><button class="btn line" data-later>Доделаю позже</button><button class="btn bad" data-end>Закончить</button>`); $('[data-no]', sheet).onclick = () => closeSheet(); $('[data-later]', sheet).onclick = () => { idle(); end(); go('map'); }; $('[data-end]', sheet).onclick = () => any() ? finish() : drop(); }
  if (W.tl && !pos() && Date.now() - W.t0 - len() > 3000) W.tl = null; if (W.tl) A_.plan(W.tl, W.t0); draw();
}
const end = () => { W = null; awake(false); try { v('6.2') && tg.disableClosingConfirmation(); } catch {} };
function finish() {
  const before = Object.fromEntries(B.records()), w = store(); end(); if (!w) return go('map'); const tint = {}; let sets = 0, kg = 0; const rec = [];
  for (const [id, s] of w.e) { const e = EX[id]; sets += s.length; for (const [a, b] of s) kg += a * b; for (const m of e.s) tint[m] ||= [...RED, .35]; for (const m of e.m) tint[m] = [...RED, .9]; const now = B.records([w]).find(r => r[0] === id)[1]; if (before[id] && now.v > before[id].v + .01) rec.push(`${e.n}: ${setText(e, [now.kg, now.n])}`); }
  const wk = B.week(), back_ = ['lats', 'traps', 'glutes', 'hams', 'lowback', 'triceps'], front = ['chest', 'quads', 'abs', 'biceps', 'delts'], side = back_.filter(m => tint[m]?.[3] > .5).length > front.filter(m => tint[m]?.[3] > .5).length ? F.N / 2 : 0;
  show(`<div class="page"><h1>Готово</h1><p>${w.n}: ${Math.max(1, Math.round(w.d / 60))} мин, ${pl(sets, 'подход', 'подхода', 'подходов')}${kg ? `, поднято ${Math.round(kg).toLocaleString('ru')} кг` : ''}</p><div class="heat"><canvas width="${F.W}" height="${F.H}" role="img" aria-label="Мышцы, которые сегодня работали"></canvas></div>${rec.length ? `<p class="warn"><b>${rec.length > 1 ? 'Новые рекорды' : 'Новый рекорд'}.</b> ${rec.join('; ')}</p>` : ''}<h2>${wk.n >= p.days ? 'Неделя закрыта' : `На этой неделе: ${wk.n} из ${p.days}`}</h2>${barbell(wk.n, p.days)}<button class="btn">Хорошо</button></div>`, { back: () => go('map') });
  Promise.all([F.frame('white', side), F.loadMask(side)]).then(() => F.draw($('.heat canvas'), side, tint)).catch(() => {}); buzz('ok'); $('.btn').onclick = () => go('map');
}
// Штанга недели: каждая тренировка навешивает по блину с двух сторон
function barbell(n, goal) { const P_ = [[46, '#e8323a'], [46, '#3353dc'], [40, '#ffc81e'], [34, '#1c8a4d'], [28, '#16224f'], [24, '#8d98bb']]; let o = ''; for (let i = 0; i < Math.max(goal, Math.min(n, 6)) && i < 6; i++) { const [h, c] = P_[i], on_ = i < n; for (const s of [-1, 1]) o += `<rect x="${s > 0 ? 238 + i * 16 : 122 - i * 16 - 13}" y="${56 - h}" width="13" height="${h * 2}" rx="4" ${on_ ? `fill="${c}"` : 'fill="none" stroke="#b9c4e6" stroke-width="1.6" stroke-dasharray="4 4"'}/>`; } return `<svg class="barbell" viewBox="0 0 360 112" role="img" aria-label="Тренировок на этой неделе: ${n} из ${goal}"><rect x="8" y="53" width="344" height="6" rx="3" fill="#9aa5c4"/><rect x="126" y="49" width="7" height="14" rx="2" fill="#5a6485"/><rect x="227" y="49" width="7" height="14" rx="2" fill="#5a6485"/>${o}</svg>`; }

/* ---------- прогресс ---------- */
function prog_(keep) {
  const bl = U.block();
  const ws = S.workouts(), wk = B.week(ws), rec = B.records(ws), d = t => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
  show(`<div class="page"><h1>Прогресс</h1>${ws.length ? `<p>${pl(ws.length, 'тренировка', 'тренировки', 'тренировок')} всего</p>` : '<p>Здесь появятся тренировки и рекорды. Начни с любой.</p>'}<h2>Эта неделя: ${wk.n} из ${p.days}</h2>${barbell(wk.n, p.days)}<div class="days">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((n, i) => `<span class="${wk.on[i] ? 'on' : ''} ${i === wk.now ? 'td' : ''}">${n}</span>`).join('')}</div>
  <h2>Какие мышцы отдохнули</h2><div class="heat"><canvas width="${F.W}" height="${F.H}" aria-label="Усталость спереди" role="img"></canvas><canvas width="${F.W}" height="${F.H}" aria-label="Усталость сзади" role="img"></canvas></div><div class="legend"><span><i style="background:#f07a80"></i>ещё устали</span><span><i style="background:#e6eaf2;border:1px solid #b9c4e6"></i>отдохнули, можно нагружать</span></div>
  ${rec.length ? `<h2>Рекорды</h2><div class="lst">${rec.slice(0, 12).map(([id, r]) => item(EX[id], `${setText(EX[id], [r.kg, r.n])}, ${d(r.t)}`)).join('')}</div>` : ''}
  ${bl.html}
  ${ws.length ? `<h2>История</h2><table class="facts">${ws.slice(0, 30).map(w => `<tr><td>${w.n}<small>${d(w.t)}, ${Math.max(1, Math.round(w.d / 60))} мин, ${pl(w.e.reduce((a, e) => a + e[1].length, 0), 'подход', 'подхода', 'подходов')}</small></td><td><button class="ico" style="display:inline-grid" data-del="${w.k}" aria-label="Удалить тренировку">${ico('x')}</button></td></tr>`).join('')}</table>` : ''}</div>`, { tab: 1, keep: keep === true });
  const h = heat(); app.querySelectorAll('.heat canvas').forEach((c, i) => { const f = i * F.N / 2; Promise.all([F.frame('white', f), F.loadMask(f)]).then(() => F.draw(c, f, h)).catch(() => {}); });
  on('[data-ex]', b => exercise(b.dataset.ex)); on('[data-del]', b => ask('Удалить эту тренировку?', () => { S.del(b.dataset.del); prog_(true); })); bl.wire(() => prog_(true));
}

/* ---------- настройки ---------- */
function me_() {
  const c = B.calc(p), G = { lose: 'похудеть', keep: 'быть в форме', gain: 'набрать мышцы' };
  show(`<div class="page"><h1>Профиль</h1><div class="kcal"><div class="num">${c.kcal}</div><p>ккал в день. Белок ${c.prot} г, вода ${B.KG(c.water)} л</p></div><button class="btn line" data-e="calc">Как посчитано</button><table class="facts">${[['body', 'Тело', `${p.age} лет, ${p.h} см, ${B.KG(p.kg)} кг`], ['goal', 'Цель', G[p.goal]], ['how', 'Тренировки', `${p.days} в неделю по ${p.min} мин`], ['gear', 'Инвентарь и здоровье', `${p.gear.length ? p.gear.map(g => GEAR[g].toLowerCase()).join(', ') : 'без инвентаря'}${p.pain.length ? '. Бережём: ' + p.pain.map(x => PAIN[x].toLowerCase()).join(', ') : ''}`]].map(([k, n, t]) => `<tr><td>${n}<small>${t}</small></td><td><button class="link" data-e="${k}" style="font:600 17px var(--txt)">Изменить</button></td></tr>`).join('')}</table><h2>Звуки таймера</h2><p class="note">Звук вверх: начинай. Звук вниз: стоп. Нажми, чтобы послушать.</p><div class="snds">${[['ready,ready,ready,go', 'Приготовься и старт', 'Три низких сигнала, потом звук вверх'], ['tick,tick,tick', 'Время идёт', 'Тихий тик каждую секунду'], ['last,last,last,stop', 'Последние 3 секунды и стоп', 'Три громких, потом звук вниз']].map(([k, n, d]) => `<button data-play="${k}"><i class="ico">${ico('play')}</i><span>${n}<small>${d}</small></span></button>`).join('')}</div><div class="pick two"><button data-sn="on" aria-pressed="${A_.prefs().on}">Звук</button><button data-sn="tick" aria-pressed="${A_.prefs().tick}">Тик каждую секунду</button></div><p class="note">Не слышно? Проверь громкость и беззвучный режим телефона.</p><h2>Мои данные</h2><p class="note">Хранятся на телефоне и в твоём облаке Телеграма. Больше нигде.</p><button class="btn line" data-e="copy">Скопировать все тренировки</button><button class="btn line" data-e="tour">Показать подсказки</button><button class="btn line" data-e="intro">Показать заставку</button><button class="btn bad" data-e="wipe">Удалить всё</button><p class="note">Приложение не заменяет врача и тренера.</p></div>`, { tab: 1 });
  on('[data-play]', b => { buzz(); A_.sample(b.dataset.play.split(',')); }); on('[data-sn]', b => { const k = b.dataset.sn, o = !A_.prefs()[k]; A_.setPrefs({ [k]: o }); b.setAttribute('aria-pressed', o); buzz('sel'); });
  on('[data-e]', b => { const k = b.dataset.e; if (k === 'calc') return result(false); if (k === 'tour') { angle = 0; return go('map', true); } if (k === 'intro') return intro(() => go('me')); if (k === 'wipe') return ask('Удалить профиль и все тренировки? Вернуть их будет нельзя.', () => { S.wipe(); p = B.prof(); W = null; intro(); }); if (k === 'copy') { const rows = ['Дата;Тренировка;Упражнение;Подход;Вес, кг;Повторы или секунды']; for (const w of S.workouts().reverse()) for (const [id, s] of w.e) s.forEach((x, i) => rows.push([new Date(w.t).toLocaleString('ru'), w.n, EX[id]?.n, i + 1, B.KG(x[0]), x[1]].join(';'))); if (rows.length < 2) return toast('Пока нет ни одной тренировки'); return copy(rows.join('\n')); } edit(k); });
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Скопировано. Вставь в заметки или таблицу.'); } catch { openSheet(`<h2>Твои тренировки</h2><p class="note">Выдели текст и скопируй.</p><textarea class="field" rows="10" readonly></textarea>`); const a = $('textarea', sheet); a.value = t; a.select(); } }
function edit(k) { show(`<div class="page"><h1>${{ body: 'Тело', goal: 'Цель', how: 'Тренировки', gear: 'Инвентарь и здоровье' }[k]}</h1>${A[k]()}<button class="btn" style="margin-top:26px">Сохранить</button></div>`, { back: () => { p = B.prof(); go('me'); } }); wire(); allGear(); $('#app .btn').onclick = () => { S.set('profile', p); buzz('ok'); go('me'); }; }

const patch = o => { p = { ...p, ...o }; S.set('profile', p); };
const weight = n => { patch({ kg: Math.round(n * 2) / 2 }); };
const U = bodyUi({ $, on, show, openSheet, closeSheet, buzz, toast, ask, pl, ico, go, range, ruler, sheet, app, p: () => p, patch, weight, dots });
// вес из старой версии переносим в замеры один раз
for (const [t, kg] of S.get('kglog', [])) if (!S.get('m_' + t.toString(36))) S.set('m_' + t.toString(36), { t, v: { kg } }); if (S.get('kglog')) S.del('kglog');

/* ---------- запуск ---------- */
try { tg?.ready(); tg?.expand(); v('7.7') && tg.disableVerticalSwipes(); v('6.1') && tg.BackButton.onClick(() => { if (!sheet.hidden) return closeSheet(); back[0]?.(); }); v('6.1') && tg.setBackgroundColor('#ffffff'); } catch {}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// Только внутри Телеграма: в обычном браузере показываем дверь в бота. На ноутбуке разработчика открыто.
const inside = !!tg?.initData || ['localhost', '127.0.0.1'].includes(location.hostname);
const door = () => { show(`<div class="stage intro done"><canvas width="${F.W}" height="${F.H}" role="img" aria-label="Белая фигура человека"></canvas><div class="name"><h1>MuscleMap</h1><p>Приложение работает внутри Телеграма</p></div><a class="btn" href="https://t.me/muscle_map_bot" style="text-decoration:none">Открыть в Телеграме</a></div>`, { dark: 1 }); const st = $('.stage'), cv = $('canvas'); cv.style.height = Math.min(st.clientHeight * .86, st.clientWidth * 2.24) + 'px'; F.img('img/t72/white/00.webp').then(i => cv.getContext('2d').drawImage(i, 0, 0)).catch(() => {}); };
const boot = () => !inside ? door() : S.get('profile') ? go('map') : intro(); await Promise.race([Promise.all([document.fonts?.load('900 34px "Sofia Sans Extra Condensed"', 'Нажми'), document.fonts?.load('600 17px "Sofia Sans"', 'Нажми')]).catch(() => {}), new Promise(r => setTimeout(r, 900))]); boot();
if (inside) S.sync().then(f => { if (!f) return; p = B.prof(); if (tab === 'map' && !W && sheet.hidden && (tabs.hidden ? $('.intro') : true)) go('map'); });

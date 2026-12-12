// Сколько чего нужно в день: белок по питанию и дозы добавок. Считаем от веса, роста, возраста, цели и того, что человек ест.
import * as S from './store.js?v=4';
import * as B from './brain.js?v=4';
// порция -> граммы белка
export const FOOD = [
  ['meat', 'Мясо, птица, рыба', 'порция с ладонь', 30], ['egg', 'Яйца', 'штука', 6], ['curd', 'Творог', 'пачка 200 г', 32], ['milk', 'Молоко, кефир, йогурт', 'стакан', 7],
  ['cheese', 'Сыр', '2 ломтика', 9], ['bean', 'Фасоль, чечевица, горох', 'тарелка', 14], ['grain', 'Каша, макароны, рис', 'тарелка', 7], ['bread', 'Хлеб', '2 куска', 5], ['nut', 'Орехи', 'горсть', 6],
];
export const diet = () => S.get('diet'), eaten = (d = diet()) => d ? FOOD.reduce((a, f) => a + (d[f[0]] || 0) * f[3], 0) : null;
/** Белок: норма, из еды, сколько не хватает, сколько закрыть порошком. */
export function protein(p, pct = 75) {
  const norm = B.calc(p).prot, food = eaten(), gap = food == null ? null : Math.max(0, norm - food), cap = p.age < 18 ? 25 : 50, give = gap == null ? 0 : gap < 8 ? 0 : Math.min(gap, cap);
  let g = Math.round(give / pct * 100 / 5) * 5; const per = g > 40 ? 2 : 1, dose = Math.round(g / per / 5) * 5; g = dose * per; return { norm, food, gap, per, dose, g, give: Math.round(g * pct / 100), rest: gap == null ? 0 : Math.max(0, Math.round(gap - g * pct / 100)) };
}
/** Чем добрать белок едой, коротко. */
export const foodHint = g => g < 8 ? '' : g < 18 ? '2 яйца и стакан кефира' : g < 30 ? 'порция мяса или рыбы' : g < 45 ? 'пачка творога и яйцо' : g < 70 ? 'порция мяса и пачка творога' : 'две порции мяса или рыбы и пачка творога';
// when: w завтрак, p перед тренировкой, a после, e вечером, s перекус
export const SLOT = { w: 'С завтраком', p: 'За 30 минут до тренировки', a: 'После тренировки или на полдник', e: 'С ужином' }, ORDER = ['w', 'p', 'a', 'e'];
/** Доза добавки: {dose, per, when, why, no} — no: причина, почему не нужна */
export function need(id, p, str) {
  if (id === 'protein') { const q = protein(p, str || 75); if (q.food == null) return { ask: 1, dose: 30, per: 1, when: ['a'], why: `Тебе нужно ${q.norm} г белка в день. Скажи, что ты ешь, и я посчитаю, сколько добрать порошком.` }; if (!q.g) return { dose: 0, per: 1, when: ['a'], no: 1, why: `Нужно ${q.norm} г белка, с едой выходит ${q.food} г. Порошок не нужен.` }; return { dose: q.dose, per: q.per, when: q.per > 1 ? ['w', 'a'] : ['a'], why: `Нужно ${q.norm} г белка, с едой ${q.food} г. Не хватает ${q.gap} г. ${q.g} г порошка дадут ${q.give} г${q.rest >= 8 ? `, ещё ${q.rest} г добери едой: ${foodHint(q.rest)}` : ''}.` }; }
  if (id === 'creatine') { const d = Math.min(5, Math.max(3, Math.round(p.kg * .05))); return { dose: d, per: 1, when: ['a'], why: `${d} г на твой вес, каждый день, даже без тренировки. Запивай стаканом воды.` }; }
  if (id === 'omega') { if ((diet()?.fish || 0) >= 2) return { dose: 0, per: 1, when: ['w'], no: 1, why: 'Ты ешь жирную рыбу два раза в неделю, этого хватает.' }; const c = Math.min(4, Math.max(1, Math.ceil(250 / (str || 300)))); return { dose: c, per: 1, when: ['w'], why: 'Ориентир: 250 мг EPA и DHA в день. Если ешь жирную рыбу два раза в неделю, не нужна.' }; }
  if (id === 'vitd') { const t = p.age > 70 ? 800 : 600, q = str || 1000; if (q > 4000) return { dose: 0, per: 1, when: ['w'], no: 1, why: `В капсуле ${q} МЕ. Больше 4000 МЕ в день только по назначению врача.` }; return { dose: Math.max(1, Math.ceil(t / q)), per: 1, when: ['w'], why: `Норма ${t} МЕ в день, без врача не больше 4000. Лучше сдать анализ.` }; }
  if (id === 'magn') { const q = str || 200; if (q > 350) return { dose: 0, per: 1, when: ['e'], no: 1, why: `В капсуле ${q} мг. Больше 350 мг из добавок не советуют без врача.` }; return { dose: Math.max(1, Math.floor(200 / q)), per: 1, when: ['e'], why: 'Хватит 100–200 мг в день, остальное даёт еда. Из добавок не больше 350 мг.' }; }
  if (id === 'pre') { const q = str || 200, top = Math.min(200, Math.round(p.kg * 3)), d = Math.floor(top / q * 2) / 2; return d < .5 ? { dose: 0, per: 1, when: ['p'], no: 1, why: `В порции ${q} мг кофеина, а тебе за раз можно до ${top} мг.` } : { dose: d, per: 1, when: ['p'], train: 1, why: `За раз до ${top} мг кофеина на твой вес. Только в день тренировки и не вечером.` }; }
  return { dose: 1, per: 1, when: ['w'], why: 'Дозу смотри на упаковке.' };
}

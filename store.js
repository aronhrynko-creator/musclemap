// Память: сразу на телефоне (localStorage) и копией в облаке Телеграма. Каждая тренировка лежит отдельной записью w_<время>.
const tg = window.Telegram?.WebApp, cloud = tg?.initData && tg.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
const P = 'mm_' + (tg?.initDataUnsafe?.user?.id || 'me') + '_';
const ls = { get: k => { try { return localStorage.getItem(P + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(P + k, v); } catch {} }, del: k => { try { localStorage.removeItem(P + k); } catch {} } };
const mem = new Map(), synced = new Set(JSON.parse(ls.get('synced') || '[]'));
const keys = () => { const r = new Set(mem.keys()); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P)) r.add(k.slice(P.length)); } } catch {} r.delete('synced'); return [...r]; };
const call = (m, ...a) => new Promise((ok, no) => { const t = setTimeout(() => no(Error('timeout')), 8000); cloud[m](...a, (e, v) => { clearTimeout(t); e ? no(Error(e)) : ok(v); }); });
const mark = (k, on) => { on ? synced.add(k) : synced.delete(k); ls.set('synced', JSON.stringify([...synced])); };
export const get = (k, d = null) => { const v = mem.get(k) ?? ls.get(k); try { return v == null ? d : JSON.parse(v); } catch { return d; } };
export function set(k, v, local) { const s = JSON.stringify(v); mem.set(k, s); ls.set(k, s); if (cloud && !local) { mark(k, false); if (s.length <= 4096) call('setItem', k, s).then(() => mark(k, true)).catch(() => {}); } }
export function del(k) { mem.delete(k); ls.del(k); if (cloud) { const was = synced.has(k); call('removeItem', k).then(() => mark(k, false)).catch(() => {}); if (was) mark(k, true); } }
export async function sync() { // слить облако и телефон; true, если появилось новое
  if (!cloud) return false;
  try {
    const remote = new Set(await call('getKeys')), local = keys().filter(k => k !== 'active'); let fresh = false;
    for (const k of local) if (!remote.has(k)) { if (synced.has(k)) { mem.delete(k); ls.del(k); mark(k, false); fresh = true; } else { const s = mem.get(k) ?? ls.get(k); if (s && s.length <= 4096) call('setItem', k, s).then(() => mark(k, true)).catch(() => {}); } }
    const need = [...remote].filter(k => k !== 'active' && (!local.includes(k) || (!/^[wm]_/.test(k) && synced.has(k))));
    for (let i = 0; i < need.length; i += 50) { const got = await call('getItems', need.slice(i, i + 50)); for (const [k, v] of Object.entries(got)) if (v) { if ((mem.get(k) ?? ls.get(k)) !== v) fresh = true; mem.set(k, v); ls.set(k, v); mark(k, true); } }
    return fresh;
  } catch { return false; }
}
// тренировка: {t начало, d секунд, n название, e: [[id, [[вес, повторы], ...]], ...]}
export const workouts = () => keys().filter(k => k.startsWith('w_')).map(k => { const w = get(k); return w && { ...w, k }; }).filter(Boolean).sort((a, b) => b.t - a.t);
export function wipe() { for (const k of keys()) del(k); }
/** Все записи с ключом на prefix (например, замеры m_...). */
export const list = prefix => keys().filter(k => k.startsWith(prefix)).map(k => { const w = get(k); return w && { ...w, k }; }).filter(Boolean);

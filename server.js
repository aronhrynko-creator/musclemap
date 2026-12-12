// Связь с сервером напоминаний. Отправляем только настройки напоминаний и дату тренировки; вес, замеры и добавки остаются у человека.
import * as S from './store.js?v=4';
const tg = window.Telegram?.WebApp, URL_ = 'https://musclemap.aron-hrynko.workers.dev/sync';
export const can = () => !!tg?.initData;
async function send(body) { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ init: tg.initData, ...body }), signal: c.signal }); return r.ok ? await r.json() : { ok: false }; } catch { return { ok: false, net: true }; } finally { clearTimeout(t); } }
const today = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Разрешение писать в личку: Телеграм сам покажет вопрос. */
const allow = () => new Promise(ok => { try { if (!tg.isVersionAtLeast('6.9')) return ok(true); const t = setTimeout(() => ok(false), 60000); tg.requestWriteAccess(r => { clearTimeout(t); ok(r !== false); }); } catch { ok(true); } });
/** 'on' включено, 'start' надо нажать «Старт» в чате, 'net' нет связи, 'fail' не вышло */
export async function remindOn(r) { await allow(); const s = await send({ remind: r, done: S.workouts().some(w => today(w.t) === today()) ? today() : undefined }); return s.ok && s.on ? 'on' : s.start ? 'start' : s.net ? 'net' : 'fail'; }
export const remindOff = async () => (await send({ remind: false })).ok;
/** Тренировка сделана. Без связи запоминаем и отправим в следующий раз. */
export async function trained(t) { if (!S.get('remind')?.on) return; S.set('told', today(t), true); await flush(); }
export async function flush() { const d = S.get('told'); if (!d || !can()) return; const r = await send({ done: d }); if (r.ok) S.del('told'); }

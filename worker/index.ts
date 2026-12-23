import { Hono } from 'hono';
import type { Context } from 'hono';
import { z } from 'zod';
import { SCHEMA, DOC_KEYS, CATEGORIES, cleanDoc, lookCss, newId } from '../shared/schema';

type Env = { DB: D1Database; ASSETS: Fetcher };
type App = { Bindings: Env; Variables: { admin: { id: number; email: string } } };
const app = new Hono<App>();
const DAY = 864e5, PART = 768 * 1024, MAX_IMG = 15 * 1024 * 1024, MAX_VID = 40 * 1024 * 1024;

/* ---------- helpers ---------- */
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(b instanceof Uint8Array ? b : new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
// The browser stretches the password first (600,000 rounds); the server salts and hashes that again.
async function hashKey(key: string, salt: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 5000 }, k, 256));
}
const same = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
const cookie = (c: Context, n: string) => (c.req.header('cookie') || '').split(/;\s*/).find(x => x.startsWith(n + '='))?.slice(n.length + 1) || '';
const ipOf = (c: Context) => c.req.header('cf-connecting-ip') || 'local';
async function tooMany(db: D1Database, key: string, max: number, ms: number) {
  const now = Date.now(), k = await sha(key);
  await db.prepare('DELETE FROM attempts WHERE at < ?').bind(now - DAY).run();
  const r = await db.prepare('SELECT COUNT(*) n FROM attempts WHERE key = ? AND at > ?').bind(k, now - ms).first<{ n: number }>();
  return { blocked: (r?.n || 0) >= max, hit: () => db.prepare('INSERT INTO attempts (key, at) VALUES (?, ?)').bind(k, now).run(), clear: () => db.prepare('DELETE FROM attempts WHERE key = ?').bind(k).run() };
}
async function whoami(c: Context<App>) {
  const t = cookie(c, 'airo_session'); if (!/^[0-9a-f]{64}$/.test(t)) return null;
  return c.env.DB.prepare('SELECT a.id, a.email FROM sessions s JOIN admins a ON a.id = s.admin_id WHERE s.token = ? AND s.expires_at > ?').bind(await sha(t), Date.now()).first<{ id: number; email: string }>();
}
const setCookie = (c: Context, v: string, age: number) => c.header('set-cookie', `airo_session=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${new URL(c.req.url).protocol === 'https:' ? '; Secure' : ''}`);
const fail = (c: Context, m: string, s: 400 | 401 | 403 | 404 | 409 | 413 | 429 = 400) => c.json({ error: m }, s);
const parse = <T>(s: string, d: T): T => { try { return JSON.parse(s); } catch { return d; } };
const row = (m: any) => ({ id: m.id, kind: m.kind, title: m.title, alt: m.alt, credit: m.credit, category: m.category, w: m.w, h: m.h, sizes: parse(m.sizes, []), seed: !!m.seed, ver: m.ver, published: !!m.published, gallery: !!m.gallery, at: m.created_at });

async function siteData(db: D1Database, draft: boolean) {
  const [d, m] = await db.batch<any>([db.prepare(`SELECT key, ${draft ? 'draft' : 'published'} body FROM docs`), db.prepare('SELECT * FROM media WHERE deleted_at IS NULL AND published = 1 AND ready = 1 ORDER BY created_at DESC')]);
  const docs: any = {}; for (const r of d.results) if (SCHEMA[r.key]) docs[r.key] = parse(r.body, {});
  for (const k of DOC_KEYS) docs[k] ||= cleanDoc(k, {});
  docs.projects.items = docs.projects.items.filter((p: any) => p.published);
  return { docs, media: Object.fromEntries(m.results.map((x: any) => [x.id, row(x)])), preview: draft };
}

/* ---------- security for every request ---------- */
app.use('*', async (c, next) => {
  if (c.req.path.startsWith('/api/') && !['GET', 'HEAD'].includes(c.req.method)) {
    if (c.req.header('origin') !== new URL(c.req.url).origin) return fail(c, 'This request came from another website.', 403);
  }
  await next();
  const h = c.res.headers;
  h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin'); h.set('x-frame-options', 'SAMEORIGIN');
  if (c.req.path.startsWith('/api/')) h.set('cache-control', 'no-store');
});
app.onError((e, c) => { console.error(e); return c.json({ error: 'Something went wrong. Please try again.' }, 500); });

/* ---------- public API ---------- */
app.get('/api/content', async c => {
  const draft = c.req.query('preview') === '1' && !!(await whoami(c));
  return c.json(await siteData(c.env.DB, draft));
});
const Enquiry = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100), phone: z.string().trim().regex(/^[+\d][\d\s()-]{7,19}$/, 'Please enter a valid phone number.'),
  email: z.union([z.literal(''), z.string().trim().max(200).email('Please check the email address.')]).default(''), type: z.string().max(60).default(''), budget: z.string().max(100).default(''),
  message: z.string().max(3000, 'Please shorten the message.').default(''), page: z.string().max(200).default(''), company_url: z.string().max(500).default(''),
});
app.post('/api/enquiry', async c => {
  const p = Enquiry.safeParse(await c.req.json().catch(() => ({})));
  if (!p.success) return c.json({ error: p.error.issues[0].message, field: p.error.issues[0].path[0] }, 400);
  const v = p.data; if (v.company_url) return c.json({ ok: true });
  const lim = await tooMany(c.env.DB, 'enq:' + ipOf(c), 6, 36e5);
  if (lim.blocked) return fail(c, 'You have sent several enquiries already. Please call the studio instead.', 429);
  await lim.hit();
  await c.env.DB.prepare('INSERT INTO enquiries (name, phone, email, type, budget, message, page, at) VALUES (?,?,?,?,?,?,?,?)').bind(v.name, v.phone, v.email, v.type, v.budget, v.message, v.page, Date.now()).run();
  return c.json({ ok: true });
});

/* ---------- login ---------- */
const Cred = z.object({ email: z.string().trim().toLowerCase().max(200).email(), key: z.string().regex(/^[0-9a-f]{64}$/) });
app.post('/api/login', async c => {
  const p = Cred.safeParse(await c.req.json().catch(() => ({}))); const bad = 'The email or password is not correct.';
  if (!p.success) return fail(c, bad, 401);
  const db = c.env.DB, a = await tooMany(db, 'ip:' + ipOf(c), 5, 9e5), b = await tooMany(db, 'em:' + p.data.email, 5, 9e5);
  if (a.blocked || b.blocked) return fail(c, 'Too many tries. Please wait 15 minutes and try again.', 429);
  await a.hit(); await b.hit(); // counted first, so many tries at once cannot slip through
  const u = await db.prepare('SELECT * FROM admins WHERE email = ?').bind(p.data.email).first<any>();
  const h = await hashKey(p.data.key, u?.salt || 'none');
  if (!u || !same(h, u.hash)) return fail(c, bad, 401);
  await a.clear(); await b.clear();
  const t = rand(32);
  await db.batch([db.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()), db.prepare('INSERT INTO sessions (token, admin_id, expires_at) VALUES (?,?,?)').bind(await sha(t), u.id, Date.now() + 7 * DAY)]);
  setCookie(c, t, 7 * 86400); return c.json({ email: u.email });
});
app.post('/api/logout', async c => { const t = cookie(c, 'airo_session'); if (t) await c.env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha(t)).run(); setCookie(c, '', 0); return c.json({ ok: true }); });

/* ---------- admin API: every route below needs a valid session ---------- */
const ad = new Hono<App>();
ad.use('*', async (c, next) => { const u = await whoami(c); if (!u) return fail(c, 'Please log in again.', 401); c.set('admin', u); await next(); });
ad.get('/me', async c => c.json(c.get('admin')));
ad.get('/all', async c => {
  const [d, m, e] = await c.env.DB.batch<any>([c.env.DB.prepare('SELECT * FROM docs'), c.env.DB.prepare('SELECT * FROM media WHERE deleted_at IS NULL AND ready = 1 ORDER BY created_at DESC'), c.env.DB.prepare("SELECT COUNT(*) n FROM enquiries WHERE status = 'new'")]);
  const docs: any = {}; for (const r of d.results) docs[r.key] = { draft: parse(r.draft, {}), changed: r.draft !== r.published, rev: r.rev, updated: r.updated_at, published: r.published_at };
  return c.json({ docs, media: m.results.map(row), newEnquiries: e.results[0].n, admin: c.get('admin') });
});
ad.put('/doc/:key', async c => {
  const key = c.req.param('key'); if (!SCHEMA[key]) return fail(c, 'Unknown page.', 404);
  const b = await c.req.json<any>().catch(() => null); if (!b?.body) return fail(c, 'Nothing to save.');
  const db = c.env.DB, now = Date.now(), body = JSON.stringify(cleanDoc(key, b.body));
  if (body.length > 900_000) return fail(c, 'This page has become too large to save.', 413);
  const cur = await db.prepare('SELECT * FROM docs WHERE key = ?').bind(key).first<any>();
  if (cur && b.rev !== cur.rev) return fail(c, 'Someone else changed this page. Reload it to see the latest version.', 409);
  const pub = !!b.publish;
  const w = await db.prepare(`INSERT INTO docs (key, draft, published, rev, updated_at, published_at) VALUES (?1, ?2, ?3, 1, ?4, ?5) ON CONFLICT(key) DO UPDATE SET draft = ?2, published = CASE WHEN ?6 THEN ?2 ELSE published END, rev = rev + 1, updated_at = ?4, published_at = CASE WHEN ?6 THEN ?4 ELSE published_at END WHERE rev = ?7`)
    .bind(key, body, pub ? body : '{}', now, pub ? now : 0, pub ? 1 : 0, b.rev ?? 0).run();
  if (cur && !w.meta.changes) return fail(c, 'Someone else changed this page. Reload it to see the latest version.', 409);
  if (pub && cur && cur.published !== body) await db.batch([
    db.prepare('INSERT INTO versions (key, body, by, at) VALUES (?,?,?,?)').bind(key, cur.published, c.get('admin').email, now),
    db.prepare('DELETE FROM versions WHERE key = ?1 AND id NOT IN (SELECT id FROM versions WHERE key = ?1 ORDER BY id DESC LIMIT 10)').bind(key)]);
  return c.json({ rev: cur ? cur.rev + 1 : 1, draft: JSON.parse(body), changed: pub ? false : body !== cur?.published });
});
ad.get('/versions/:key', async c => c.json((await c.env.DB.prepare('SELECT id, by, at FROM versions WHERE key = ? ORDER BY id DESC').bind(c.req.param('key')).all()).results));
ad.get('/version/:id', async c => { const v = await c.env.DB.prepare('SELECT key, body FROM versions WHERE id = ?').bind(+c.req.param('id')).first<any>(); return v ? c.json({ body: cleanDoc(v.key, parse(v.body, {})) }) : fail(c, 'That version is gone.', 404); });

/* trash */
ad.post('/trash', async c => {
  const b = z.object({ key: z.string().max(40), path: z.string().max(200), label: z.string().max(300), item: z.any() }).safeParse(await c.req.json().catch(() => ({})));
  if (!b.success || !SCHEMA[b.data.key]) return fail(c, 'Could not delete that.');
  await c.env.DB.prepare('INSERT INTO trash (key, path, label, body, at) VALUES (?,?,?,?,?)').bind(b.data.key, b.data.path, b.data.label, JSON.stringify(b.data.item).slice(0, 200_000), Date.now()).run();
  return c.json({ ok: true });
});
ad.get('/trash', async c => {
  const db = c.env.DB, old = Date.now() - 30 * DAY;
  await db.batch([db.prepare('DELETE FROM trash WHERE at < ?').bind(old),
    ...['chunks', 'files'].map(t => db.prepare(`DELETE FROM ${t} WHERE media_id IN (SELECT id FROM media WHERE deleted_at < ?)`).bind(old)), db.prepare('DELETE FROM media WHERE deleted_at < ?').bind(old)]);
  const [t, m] = await db.batch<any>([db.prepare('SELECT * FROM trash ORDER BY id DESC'), db.prepare('SELECT * FROM media WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC')]);
  return c.json({ items: t.results.map((x: any) => ({ ...x, body: parse(x.body, {}) })), media: m.results.map((x: any) => ({ ...row(x), deleted: x.deleted_at })) });
});
ad.delete('/trash/:id', async c => { await c.env.DB.prepare('DELETE FROM trash WHERE id = ?').bind(+c.req.param('id')).run(); return c.json({ ok: true }); });

/* media */
const Meta = z.object({ title: z.string().max(200), alt: z.string().max(400), credit: z.string().max(200), category: z.enum(CATEGORIES.map(x => x[0]) as [string, ...string[]]), published: z.boolean(), gallery: z.boolean() });
const Dim = z.object({ w: z.number().int().min(1).max(20000), h: z.number().int().min(1).max(20000), sizes: z.array(z.number().int().min(1).max(4000)).min(1).max(4) });
ad.post('/media', async c => {
  const b = Dim.extend({ kind: z.enum(['image', 'video']), title: z.string().max(200), replaces: z.string().max(90).optional() }).safeParse(await c.req.json().catch(() => ({})));
  if (!b.success) return fail(c, 'This file could not be read.');
  const v = b.data, db = c.env.DB;
  if (v.replaces) { const m = await db.prepare('SELECT id, ver, kind FROM media WHERE id = ? AND deleted_at IS NULL').bind(v.replaces).first<any>(); if (!m || m.kind !== v.kind) return fail(c, v.kind === 'video' ? 'A photo can only be replaced by a photo.' : 'A video can only be replaced by a video.'); return c.json({ id: m.id, ver: m.ver + 1 }); }
  const id = 'm-' + newId() + newId();
  await db.prepare('INSERT INTO media (id, kind, title, w, h, sizes, ready, created_at) VALUES (?,?,?,?,?,?,0,?)').bind(id, v.kind, v.title, v.w, v.h, JSON.stringify(v.sizes), Date.now()).run();
  return c.json({ id, ver: 1 });
});
// The first bytes show what a file really is, whatever its name says.
function sniff(b: Uint8Array) {
  const s = String.fromCharCode(...b.slice(0, 16));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp';
  if (s.slice(4, 8) === 'ftyp') return 'video/mp4';
  return '';
}
const NAME = /^(video|\d{1,4})$/;
ad.put('/media/:id/:ver/:name/:n', async c => {
  const { id, name } = c.req.param(), ver = +c.req.param('ver'), n = +c.req.param('n'), total = +(c.req.query('size') || 0), db = c.env.DB;
  if (!NAME.test(name) || !Number.isInteger(n) || n < 0) return fail(c, 'This file could not be saved.');
  const m = await db.prepare('SELECT ver, ready, kind FROM media WHERE id = ? AND deleted_at IS NULL').bind(id).first<any>();
  if (!m || ver !== (m.ready ? m.ver + 1 : m.ver) || (name === 'video' && m.kind !== 'video')) return fail(c, 'This upload has expired. Please try again.', 409);
  if (!(total > 0) || total > (name === 'video' ? MAX_VID : MAX_IMG)) return fail(c, name === 'video' ? 'Videos can be up to 40 MB.' : 'Photos can be up to 15 MB.', 413);
  const parts = Math.ceil(total / PART), buf = new Uint8Array(await c.req.arrayBuffer());
  if (n >= parts || buf.length !== (n === parts - 1 ? total - n * PART : PART)) return fail(c, 'Part of the file is missing. Please try again.');
  const q = [db.prepare('INSERT OR REPLACE INTO chunks (media_id, ver, name, n, data) VALUES (?,?,?,?,?)').bind(id, ver, name, n, Buffer.from(buf).toString('base64'))];
  if (n === 0) {
    const t = sniff(buf); if (!t || t.startsWith('video') !== (name === 'video')) return fail(c, 'Only JPG, PNG, WebP and MP4 files can be added.');
    q.push(db.prepare('INSERT OR REPLACE INTO files (media_id, ver, name, type, size, parts) VALUES (?,?,?,?,?,?)').bind(id, ver, name, t, total, parts));
  }
  await db.batch(q); return c.json({ ok: true });
});
ad.post('/media/:id/:ver/done', async c => {
  const id = c.req.param('id'), ver = +c.req.param('ver'), db = c.env.DB, b = Dim.safeParse(await c.req.json().catch(() => ({})));
  const m = await db.prepare('SELECT * FROM media WHERE id = ? AND deleted_at IS NULL').bind(id).first<any>();
  if (!b.success || !m || ver !== (m.ready ? m.ver + 1 : m.ver)) return fail(c, 'This upload has expired. Please try again.', 409);
  const f = (await db.prepare('SELECT f.name, f.parts, (SELECT COUNT(*) FROM chunks k WHERE k.media_id = f.media_id AND k.ver = f.ver AND k.name = f.name) got FROM files f WHERE f.media_id = ? AND f.ver = ?').bind(id, ver).all<any>()).results;
  const need = [...b.data.sizes.map(String), ...(m.kind === 'video' ? ['video'] : [])];
  if (!need.every(x => f.some(y => y.name === x && y.got === y.parts))) return fail(c, 'The upload did not finish. Please try again.');
  await db.batch([db.prepare('UPDATE media SET w = ?, h = ?, sizes = ?, ver = ?, ready = 1, seed = 0 WHERE id = ?').bind(b.data.w, b.data.h, JSON.stringify(b.data.sizes), ver, id),
    db.prepare('DELETE FROM chunks WHERE media_id = ? AND ver < ?').bind(id, ver), db.prepare('DELETE FROM files WHERE media_id = ? AND ver < ?').bind(id, ver)]);
  return c.json(row(await db.prepare('SELECT * FROM media WHERE id = ?').bind(id).first()));
});
ad.patch('/media/:id', async c => {
  const b = Meta.safeParse(await c.req.json().catch(() => ({}))); if (!b.success) return fail(c, 'Please check the details.'); const v = b.data;
  await c.env.DB.prepare('UPDATE media SET title = ?, alt = ?, credit = ?, category = ?, published = ?, gallery = ? WHERE id = ?').bind(v.title, v.alt, v.credit, v.category, +v.published, +v.gallery, c.req.param('id')).run();
  return c.json({ ok: true });
});
ad.delete('/media/:id', async c => { await c.env.DB.prepare('UPDATE media SET deleted_at = ? WHERE id = ?').bind(Date.now(), c.req.param('id')).run(); return c.json({ ok: true }); });
ad.post('/media/:id/restore', async c => { await c.env.DB.prepare('UPDATE media SET deleted_at = NULL WHERE id = ?').bind(c.req.param('id')).run(); return c.json({ ok: true }); });

/* enquiries */
ad.get('/enquiries', async c => c.json((await c.env.DB.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 2000').all()).results));
ad.patch('/enquiries/:id', async c => {
  const b = z.object({ status: z.enum(['new', 'contacted', 'closed']), notes: z.string().max(3000) }).safeParse(await c.req.json().catch(() => ({}))); if (!b.success) return fail(c, 'Please check the details.');
  await c.env.DB.prepare('UPDATE enquiries SET status = ?, notes = ? WHERE id = ?').bind(b.data.status, b.data.notes, +c.req.param('id')).run(); return c.json({ ok: true });
});
ad.delete('/enquiries/:id', async c => { await c.env.DB.prepare('DELETE FROM enquiries WHERE id = ?').bind(+c.req.param('id')).run(); return c.json({ ok: true }); });
ad.get('/enquiries.csv', async c => {
  const r = (await c.env.DB.prepare('SELECT * FROM enquiries ORDER BY id DESC').all<any>()).results;
  const cell = (v: any) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const lines = [['Date', 'Name', 'Phone', 'Email', 'Property', 'Budget', 'Message', 'Status', 'Notes'], ...r.map(e => [new Date(e.at + 198e5).toISOString().slice(0, 16).replace('T', ' '), e.name, e.phone, e.email, e.type, e.budget, e.message, e.status, e.notes])];
  return c.body('\ufeff' + lines.map(l => l.map(cell).join(',')).join('\r\n'), 200, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="airo-enquiries.csv"' });
});

/* account */
ad.get('/admins', async c => c.json((await c.env.DB.prepare('SELECT id, email, created_at FROM admins ORDER BY id').all()).results));
const mine = async (c: Context<App>, key: unknown) => {
  const lim = await tooMany(c.env.DB, 'pw:' + c.get('admin').id, 8, 9e5); if (lim.blocked) return false; await lim.hit();
  const u = await c.env.DB.prepare('SELECT salt, hash FROM admins WHERE id = ?').bind(c.get('admin').id).first<any>();
  const ok = typeof key === 'string' && key.length === 64 && same(await hashKey(key, u.salt), u.hash); if (ok) await lim.clear(); return ok;
};
ad.post('/admins', async c => {
  const j = await c.req.json<any>().catch(() => ({})), b = Cred.safeParse(j); if (!b.success) return fail(c, 'Please check the email address.');
  if (!(await mine(c, j.current))) return fail(c, 'Your own password is not correct.', 403);
  if (await c.env.DB.prepare('SELECT 1 FROM admins WHERE email = ?').bind(b.data.email).first()) return fail(c, 'This person is already an admin.');
  const s = rand(16); await c.env.DB.prepare('INSERT INTO admins (email, salt, hash, created_at) VALUES (?,?,?,?)').bind(b.data.email, s, await hashKey(b.data.key, s), Date.now()).run(); return c.json({ ok: true });
});
ad.delete('/admins/:id', async c => {
  const id = +c.req.param('id'); if (id === c.get('admin').id) return fail(c, 'You cannot remove yourself.');
  await c.env.DB.batch([c.env.DB.prepare('DELETE FROM sessions WHERE admin_id = ?').bind(id), c.env.DB.prepare('DELETE FROM admins WHERE id = ?').bind(id)]); return c.json({ ok: true });
});
ad.post('/password', async c => {
  const j = await c.req.json<any>().catch(() => ({})), me = c.get('admin'); if (!/^[0-9a-f]{64}$/.test(j.key)) return fail(c, 'Please choose another password.');
  if (!(await mine(c, j.current))) return fail(c, 'Your current password is not correct.', 403);
  const s = rand(16), t = await sha(cookie(c, 'airo_session'));
  await c.env.DB.batch([c.env.DB.prepare('UPDATE admins SET salt = ?, hash = ? WHERE id = ?').bind(s, await hashKey(j.key, s), me.id), c.env.DB.prepare('DELETE FROM sessions WHERE admin_id = ? AND token <> ?').bind(me.id, t)]); return c.json({ ok: true });
});
ad.post('/logout-all', async c => { await c.env.DB.prepare('DELETE FROM sessions WHERE admin_id = ?').bind(c.get('admin').id).run(); setCookie(c, '', 0); return c.json({ ok: true }); });
app.route('/api/admin', ad);
app.all('/api/*', c => fail(c, 'Not found.', 404));

/* ---------- uploaded photos and videos ---------- */
app.get('/media/:id/:ver/:name', async c => {
  const { id, name } = c.req.param(), ver = +c.req.param('ver'), db = c.env.DB;
  const f = await db.prepare('SELECT f.*, m.deleted_at, m.published FROM files f JOIN media m ON m.id = f.media_id WHERE f.media_id = ? AND f.ver = ? AND f.name = ?').bind(id, ver, name).first<any>();
  if (!f || ((f.deleted_at || !f.published) && !(await whoami(c)))) return c.text('Not found', 404);
  const get = async (n: number) => new Uint8Array(Buffer.from((await db.prepare('SELECT data FROM chunks WHERE media_id = ? AND ver = ? AND name = ? AND n = ?').bind(id, ver, name, n).first<any>()).data, 'base64'));
  const h: any = { 'content-type': f.type, 'accept-ranges': 'bytes', 'cache-control': f.published ? 'public, max-age=31536000, immutable' : 'private, no-store', 'content-security-policy': "default-src 'none'" };
  let a = 0, b = f.size - 1, status: 200 | 206 = 200;
  const r = /^bytes=(\d*)-(\d*)$/.exec(c.req.header('range') || '');
  if (r && (r[1] || r[2])) {
    if (r[1]) { a = +r[1]; if (r[2]) b = Math.min(b, +r[2]); } else a = Math.max(0, f.size - +r[2]);
    if (a > b) return c.body(null, 416, { 'content-range': `bytes */${f.size}` });
    b = Math.min(b, a + 4 * PART - 1); status = 206; h['content-range'] = `bytes ${a}-${b}/${f.size}`;
  }
  let n = Math.floor(a / PART); const last = Math.floor(b / PART);
  const body = new ReadableStream({ async pull(s) { if (n > last) return s.close(); const d = await get(n), o = n * PART; s.enqueue(d.subarray(Math.max(0, a - o), Math.min(d.length, b - o + 1))); if (n++ >= last) s.close(); } });
  h['content-length'] = String(b - a + 1);
  return c.body(body.pipeThrough(new FixedLengthStream(b - a + 1)), status, h);
});

/* ---------- robots, sitemap and pages ---------- */
const PAGES = ['/', '/about', '/services', '/projects', '/gallery', '/contact'];
app.get('/robots.txt', async c => { const { docs } = await siteData(c.env.DB, false); return c.text(docs.seo.index ? `User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${new URL('/sitemap.xml', c.req.url)}\n` : 'User-agent: *\nDisallow: /\n'); });
const esc = (s: string) => String(s ?? '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]!));
app.get('/sitemap.xml', async c => { const { docs } = await siteData(c.env.DB, false), o = new URL(c.req.url).origin; return c.body(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...PAGES, ...docs.projects.items.map((p: any) => '/projects/' + p.slug)].map(u => `<url><loc>${esc(o + u)}</loc></url>`).join('')}</urlset>`, 200, { 'content-type': 'application/xml' }); });
const CSP = "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-src https://www.google.com https://maps.google.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
const fileUrl = (m: any, w: number) => { const s = m.sizes.find((x: number) => x >= w) || m.sizes.at(-1); return m.seed ? `/seed/${m.id}-${s}.webp` : `/media/${m.id}/${m.ver}/${s}`; };
app.get('*', async c => {
  const url = new URL(c.req.url), path = url.pathname.replace(/\/+$/, '') || '/';
  if (/\.[a-z0-9]{2,5}$/i.test(path)) return c.env.ASSETS.fetch(c.req.raw);
  const shell = await (await c.env.ASSETS.fetch(new URL('/index.html', url))).text();
  if (!shell.includes('<!--data-->')) return c.text('The website is being updated. Please refresh in a moment.', 503);
  const head = (h: string, body = '', theme = 'light') => shell.replace('<!--head-->', () => h).replace('<!--data-->', () => body).replace('data-theme="light"', `data-theme="${theme}"`);
  c.header('content-security-policy', CSP);
  if (path === '/admin' || path.startsWith('/admin/')) { c.header('x-robots-tag', 'noindex'); c.header('cache-control', 'no-store'); return c.html(head('<title>Admin</title>')); }
  const preview = url.searchParams.get('preview') === '1' && !!(await whoami(c));
  const data = await siteData(c.env.DB, preview), { docs, media } = data;
  const seo = docs.seo.pages.find((p: any) => p.path === path), pr = path.startsWith('/projects/') ? docs.projects.items.find((p: any) => '/projects/' + p.slug === path) : null;
  const found = PAGES.includes(path) || !!pr, base = docs.seo.pages[0] || {};
  const title = pr ? `${pr.title} | ${docs.contact.name}` : seo?.title || docs.contact.name, desc = pr ? pr.text : seo?.desc || base.desc, img = media[pr?.cover || seo?.image || base.image];
  const saved = cookie(c, 'theme'), theme = saved === 'dark' || saved === 'light' ? saved : docs.look.theme;
  if (!docs.seo.index || preview || !found) c.header('x-robots-tag', 'noindex');
  c.header('cache-control', 'no-cache, private');
  const hero = path === '/' ? media[docs.home.hero[theme]] : null, icon = media[docs.look.favicon], ct = docs.contact;
  const ld = { '@context': 'https://schema.org', '@type': 'InteriorDesigner', name: ct.name, url: url.origin, telephone: ct.phone || undefined, email: ct.email || undefined, address: ct.address ? { '@type': 'PostalAddress', streetAddress: ct.address, addressCountry: 'IN' } : undefined, hasMap: ct.mapUrl || undefined, sameAs: ct.social.map((s: any) => s.url).filter(Boolean), image: img ? url.origin + fileUrl(img, 960) : undefined };
  const json = (o: any) => JSON.stringify(o).replace(/</g, '\\u003c');
  const h = `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url.origin + path)}"><meta property="og:type" content="website"><meta property="og:site_name" content="${esc(ct.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url.origin + path)}">${img ? `<meta property="og:image" content="${esc(url.origin + fileUrl(img, 960))}"><meta name="twitter:card" content="summary_large_image">` : ''}<link rel="icon" href="${icon ? esc(fileUrl(icon, 480)) : '/favicon.svg'}"><style id="look">${lookCss(docs.look)}</style>${hero ? `<link rel="preload" as="image" fetchpriority="high" imagesrcset="${hero.sizes.map((s: number) => `${esc(fileUrl(hero, s))} ${s}w`).join(', ')}" imagesizes="(max-width: 800px) 92vw, 66vw">` : ''}<script type="application/ld+json">${json(ld)}</script>`;
  return c.html(head(h, `<script type="application/json" id="site-data">${json(data)}</script>`, theme), found ? 200 : 404);
});
export default app;

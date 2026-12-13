// Guestbook server for fear.moe.page.
// Keeps the public book (name, drawn signature, short note, time) and, separately, each signer's contact,
// which only the site owner can read. Checks every signature for rude words and links before saving it.
// The owner proves who they are with the same GitHub key their site editor already uses: anyone whose key can
// push to the site's repository may read contacts and delete signatures. No other secret is needed.

const MAX_BOOK = 300;
const MAX_CONTACTS = 600;
const WAIT_SECONDS = 600; // one signature per visitor every 10 minutes
const MAX_MESSAGES = 500;
const MESSAGE_WAIT = 90; // one contact message per visitor every minute and a half

const BAD = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'penis', 'vagina', 'porn', 'nude', 'nudes', 'sex', 'sexy', 'boob', 'tits', 'titty',
  'whore', 'slut', 'rape', 'rapist', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'tranny', 'kike', 'spic', 'chink', 'wetback', 'coon', 'dyke',
  'kys', 'killyourself', 'hitler', 'nazi', 'cum', 'jizz', 'anal', 'asshole', 'bastard', 'wank', 'twat', 'onlyfans', 'horny', 'milf', 'hentai', 'pedo', 'molest'];
// words also caught when hidden inside other letters; only ones that never sit inside ordinary words
const LONG = ['nigger', 'nigga', 'faggot', 'killyourself', 'onlyfans', 'hentai', 'molest', 'rapist', 'tranny', 'wetback'];

function squash(s) {
  return String(s || '').toLowerCase().replace(/[0@4]/g, (c) => (c === '0' ? 'o' : 'a')).replace(/[1!|]/g, 'i').replace(/3/g, 'e')
    .replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b');
}
function rude(s) {
  const t = squash(s), words = t.split(/[^a-z]+/), joined = t.replace(/[^a-z]/g, '');
  if (words.some((w) => w && BAD.includes(w))) return true;
  if (words.some((w) => BAD.some((b) => w === b + 's' || w === b + 'es' || (b.length >= 5 && w.startsWith(b) && w.length <= b.length + 3)))) return true;
  return LONG.some((b) => joined.includes(b));
}
function hasLink(s) { return /(https?:\/\/|www\.|\.(com|net|xyz|ru|io|gg|ly)\b)/i.test(s); }
function okPath(d) { return typeof d === 'string' && d.length > 6 && d.length <= 7000 && /^[ML0-9 ]+$/.test(d); }
function points(d) { return (d.match(/\d+/g) || []).length / 2; }
function tidy(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }

function corsHeaders(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = String(env.ORIGINS || '*').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes('*') || allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? (origin || '*') : allowed[0],
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
function json(req, env, data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(req, env), ...extra } });
}
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
async function list(env, key) { try { return (await env.GB.get(key, 'json')) || []; } catch (e) { return []; } }

// the owner is whoever's GitHub key can push to the site's repository
async function isOwner(req, env) {
  const m = (req.headers.get('Authorization') || '').match(/^Bearer\s+([A-Za-z0-9_]{20,255})$/);
  if (!m || !env.REPO) return false;
  const r = await fetch('https://api.github.com/repos/' + env.REPO, {
    headers: { Authorization: 'Bearer ' + m[1], Accept: 'application/vnd.github+json', 'User-Agent': 'fear-guestbook' },
  });
  if (!r.ok) return false;
  const j = await r.json().catch(() => ({}));
  return !!(j.permissions && (j.permissions.push || j.permissions.admin));
}

async function sign(req, env) {
  let b;
  try { b = await req.json(); } catch (e) { return json(req, env, { ok: false, error: 'bad request' }, 400); }
  if (!b || typeof b !== 'object') return json(req, env, { ok: false, error: 'bad request' }, 400);
  if (b.hp) return json(req, env, { ok: true, entry: null }); // the hidden box bots fill in
  const name = tidy(b.name, 24), contact = tidy(b.c, 80), note = tidy(b.n, 120), s = String(b.s || '');
  if (name.length < 1) return json(req, env, { ok: false, error: 'Add your name.' }, 400);
  if (contact.length < 3) return json(req, env, { ok: false, error: 'Add a way to reach you.' }, 400);
  if (!okPath(s) || points(s) < 12) return json(req, env, { ok: false, error: 'That signature looks too short. Try signing again.' }, 400);
  if (rude(name) || rude(note) || rude(contact)) return json(req, env, { ok: false, error: 'Please keep it friendly. Try different words.' }, 400);
  if (hasLink(name) || hasLink(note)) return json(req, env, { ok: false, error: 'Links can\'t go in your name or note.' }, 400);

  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = 'rl:' + (await sha(ip + '|' + (env.REPO || '')));
  if (await env.GB.get(rl)) return json(req, env, { ok: false, error: 'You signed a moment ago. Try again in a few minutes.' }, 429);

  const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, s, n: note, t: Date.now() };
  const book = await list(env, 'book');
  book.unshift(entry);
  const people = await list(env, 'contacts');
  people.unshift({ id: entry.id, name, c: contact, t: entry.t });
  try {
    await env.GB.put('book', JSON.stringify(book.slice(0, MAX_BOOK)));
    await env.GB.put('contacts', JSON.stringify(people.slice(0, MAX_CONTACTS)));
    await env.GB.put(rl, '1', { expirationTtl: WAIT_SECONDS });
  } catch (e) {
    return json(req, env, { ok: false, error: 'The guestbook is full for today. Please try again tomorrow.' }, 503);
  }
  return json(req, env, { ok: true, entry });
}

// a private message from the contact form; only the owner can read these
async function contact(req, env) {
  let b;
  try { b = await req.json(); } catch (e) { return json(req, env, { ok: false, error: 'bad request' }, 400); }
  if (!b || typeof b !== 'object') return json(req, env, { ok: false, error: 'bad request' }, 400);
  if (b.hp) return json(req, env, { ok: true });
  const name = tidy(b.name, 24), back = tidy(b.back, 80), text = String(b.text == null ? '' : b.text).replace(/[\u0000-\u0008\u000b-\u001f\u007f<>]/g, ' ').trim().slice(0, 1000);
  if (name.length < 1) return json(req, env, { ok: false, error: 'Add your name.' }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(back)) return json(req, env, { ok: false, error: 'Add your email so Codax can reply.' }, 400);
  if (text.length < 2) return json(req, env, { ok: false, error: 'Write a message first.' }, 400);
  if (rude(name) || rude(back) || rude(text)) return json(req, env, { ok: false, error: 'Please keep it friendly. Try different words.' }, 400);
  if (hasLink(name) || /(https?:\/\/|www\.)/i.test(text)) return json(req, env, { ok: false, error: 'Links can\'t go in your name or message.' }, 400);
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = 'rc:' + (await sha(ip + '|' + (env.REPO || '')));
  if (await env.GB.get(rl)) return json(req, env, { ok: false, error: 'You sent one a moment ago. Try again in a minute or two.' }, 429);
  const msg = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, back, text, mail: tidy(b.mail, 140), t: Date.now() };
  const all = await list(env, 'messages');
  all.unshift(msg);
  try {
    await env.GB.put('messages', JSON.stringify(all.slice(0, MAX_MESSAGES)));
    await env.GB.put(rl, '1', { expirationTtl: MESSAGE_WAIT });
  } catch (e) {
    return json(req, env, { ok: false, error: 'Messages are full for today. Please try again tomorrow.' }, 503);
  }
  return json(req, env, { ok: true, id: msg.id });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(req, env) });
    if (!env.GB) return json(req, env, { ok: false, error: 'storage is not connected' }, 500);

    if (req.method === 'GET' && path === '/') return json(req, env, { ok: true, guestbook: true, contact: true });
    if (req.method === 'GET' && path === '/entries') {
      const book = await list(env, 'book');
      return json(req, env, { ok: true, entries: book }, 200, { 'Cache-Control': 'public, max-age=10' });
    }
    if (req.method === 'POST' && path === '/sign') return sign(req, env);
    if (req.method === 'POST' && path === '/contact') return contact(req, env);

    if (path === '/admin' || path.startsWith('/entries/') || path === '/messages' || path.startsWith('/messages/')) {
      if (!(await isOwner(req, env))) return json(req, env, { ok: false, error: 'not allowed' }, 401);
      if (req.method === 'GET' && path === '/admin') {
        return json(req, env, { ok: true, entries: await list(env, 'book'), contacts: await list(env, 'contacts') }, 200, { 'Cache-Control': 'no-store' });
      }
      if (req.method === 'DELETE' && path.startsWith('/entries/')) {
        const id = path.slice('/entries/'.length).replace(/[^a-z0-9]/gi, '');
        const book = (await list(env, 'book')).filter((e) => e.id !== id);
        const people = (await list(env, 'contacts')).filter((e) => e.id !== id);
        await env.GB.put('book', JSON.stringify(book));
        await env.GB.put('contacts', JSON.stringify(people));
        return json(req, env, { ok: true });
      }
      if (req.method === 'GET' && path === '/messages') {
        return json(req, env, { ok: true, messages: await list(env, 'messages') }, 200, { 'Cache-Control': 'no-store' });
      }
      if (req.method === 'DELETE' && path.startsWith('/messages/')) {
        const id = path.slice('/messages/'.length).replace(/[^a-z0-9]/gi, '');
        await env.GB.put('messages', JSON.stringify((await list(env, 'messages')).filter((m) => m.id !== id)));
        return json(req, env, { ok: true });
      }
    }
    return json(req, env, { ok: false, error: 'not found' }, 404);
  },
};

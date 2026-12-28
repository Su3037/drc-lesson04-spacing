// Versioned, validated lab state for links and QR codes: #state=1.<base64url(JSON)>.
// The link carries only the input (layout, deck, step, selection) plus a small digest of what the sender saw.
// The receiver validates every field, recomputes the check itself and marks the link stale if its own result differs.
import {check, validateShapes, validateDeck, recKey, LIMITS, clone} from './domain.js';

export const STATE_VERSION = 1;
export const MODEL = 'drc04-spacing/1';
export const MAX_STATE_CHARS = 1024; // encoded length cap for a QR-friendly link
export const CANONICAL = 'https://su3037.github.io/drc-lesson04-spacing/';

const b64u = {
  enc(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  dec(s) {
    if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('bad-chars');
    const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
    const bin = atob(pad);
    return new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
  },
};

/** A short digest of a result, so the receiver can tell whether its recomputation agrees with the sender's. */
export function digest(result) {
  if (!result?.ok) return 'x';
  const keys = result.violations.map(v => `${recKey(v)}:${v.value}`).sort().join(',');
  let h = 2166136261;
  for (const ch of keys) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return `${result.violations.length}.${h.toString(36)}`;
}

/** Lab state -> compact object (schema v1). Only space rules travel; other rule types are context, not checked. */
export const FILMS = ['story', 'concise', 'advanced', 'lab'];
export function pack(st, {sel = null, film = null, ts = null} = {}) {
  const deck = st.deck.filter(r => r.type === 'space');
  const layout = {units: 'DBU', chip: st.chip, shapes: st.shapes, deck};
  return {
    v: STATE_VERSION, m: MODEL, s: st.scene,
    c: [st.chip.x0, st.chip.y0, st.chip.x1, st.chip.y1],
    r: deck.map(r => [r.id, r.layer, r.limit]),
    h: st.shapes.map(s => [s.id, s.layer, s.x0, s.y0, s.x1, s.y1]),
    k: st.step ?? null, sel: sel ?? null, hid: st.hidden?.length ? st.hidden : undefined,
    d: digest(check(layout, {trace: false})),
    ts: ts ?? Math.floor(Date.now() / 1000),
    f: film && FILMS.includes(film.film) ? [film.film, String(film.cue).slice(0, 8), Math.round(film.t * 100) / 100] : undefined,
  };
}
export function encodeState(st, opts) {
  const s = b64u.enc(JSON.stringify(pack(st, opts)));
  return `${STATE_VERSION}.${s}`;
}

const isInt = v => typeof v === 'number' && Number.isInteger(v);
const str = (v, n = LIMITS.idLen) => typeof v === 'string' && v.length > 0 && v.length <= n;

/**
 * Decode and validate a #state value. Returns {ok, state, errors, stale, warnings}.
 * Never throws; never trusts the sender's result.
 */
export function decodeState(raw, {scenes = []} = {}) {
  const fail = (code, extra = {}) => ({ok: false, errors: [{code, ...extra}], state: null, stale: false});
  if (typeof raw !== 'string' || !raw) return fail('empty');
  if (raw.length > MAX_STATE_CHARS + 2) return fail('too-long', {n: raw.length, max: MAX_STATE_CHARS});
  const dot = raw.indexOf('.');
  if (dot < 1) return fail('no-version');
  const ver = Number(raw.slice(0, dot));
  if (ver !== STATE_VERSION) return fail('version', {got: raw.slice(0, dot)});
  let o;
  try { o = JSON.parse(b64u.dec(raw.slice(dot + 1))); } catch { return fail('not-decodable'); }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return fail('not-an-object');
  if (o.v !== STATE_VERSION) return fail('version', {got: String(o.v)});
  if (!Array.isArray(o.c) || o.c.length !== 4 || !o.c.every(isInt) || o.c.some(v => Math.abs(v) > LIMITS.coord) || o.c[0] >= o.c[2] || o.c[1] >= o.c[3]) return fail('view');
  if (!Array.isArray(o.h) || o.h.length > LIMITS.shapes) return fail('shapes');
  if (!Array.isArray(o.r) || o.r.length > LIMITS.rules) return fail('rules');
  if (!o.h.every(x => Array.isArray(x) && x.length === 6)) return fail('shapes');
  if (!o.r.every(x => Array.isArray(x) && x.length === 3)) return fail('rules');
  const shapes = o.h.map(([id, layer, x0, y0, x1, y1]) => ({id, layer, x0, y0, x1, y1}));
  const deck = o.r.map(([id, layer, limit]) => ({id, type: 'space', layer, limit}));
  const vs = validateShapes(shapes), vd = validateDeck(deck);
  if (!vs.ok || !vd.ok) return {ok: false, errors: [...vs.errors, ...vd.errors], state: null, stale: false};
  const warnings = [];
  const scene = typeof o.s === 'string' && scenes.includes(o.s) ? o.s : 'play';
  if (o.s !== scene) warnings.push({code: 'unknown-scene'});
  const step = o.k === null || o.k === undefined ? null : isInt(o.k) && o.k >= 0 && o.k < 100000 ? o.k : null;
  const sel = str(o.sel) && shapes.some(s => s.id === o.sel) ? o.sel : null;
  const hidden = Array.isArray(o.hid) ? o.hid.filter(x => str(x)).slice(0, 8) : [];
  let film = null;
  if (Array.isArray(o.f) && o.f.length === 3 && FILMS.includes(o.f[0]) && typeof o.f[1] === 'string' && /^[a-z0-9]{1,8}$/.test(o.f[1]) && typeof o.f[2] === 'number' && Number.isFinite(o.f[2]) && o.f[2] >= 0 && o.f[2] <= 3600) film = {film: o.f[0], cue: o.f[1], t: o.f[2]};
  const ts = isInt(o.ts) && o.ts > 1.6e9 && o.ts < 4e9 ? o.ts : null;
  const state = {scene, chip: {x0: o.c[0], y0: o.c[1], x1: o.c[2], y1: o.c[3]}, shapes, deck, step, sel, hidden, film, ts};
  const mine = digest(check({units: 'DBU', chip: state.chip, shapes, deck}, {trace: false}));
  const stale = o.m !== MODEL || o.d !== mine;
  if (o.m !== MODEL) warnings.push({code: 'model', got: String(o.m).slice(0, 24)});
  return {ok: true, errors: [], state: clone(state), stale, warnings, digest: {sent: typeof o.d === 'string' ? o.d.slice(0, 24) : null, mine}};
}

/** Is a base URL safe to put in a QR code? Never localhost, LAN, file: or a private path. */
export function shareableBase(href) {
  let u;
  try { u = new URL(href); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  const h = u.hostname;
  if (h === 'localhost' || h.endsWith('.local') || h === '0.0.0.0' || h === '[::1]' || /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h) || /^169\.254\./.test(h)) return false;
  return true;
}
/** The base used in shared links: the page's own address if it is public, else the canonical site. */
export function shareBase(href = typeof location !== 'undefined' ? location.href : CANONICAL) {
  // Documented override for local previews and recordings: window.DRC_SHARE_BASE = the canonical public URL.
  if (!shareableBase(href)) return {base: CANONICAL, local: globalThis.DRC_SHARE_BASE !== CANONICAL};
  const u = new URL(href); u.search = ''; u.hash = '';
  return {base: u.href, local: false};
}
export function courseUrl(lang, base = CANONICAL) { return `${base}?view=mobile&lang=${lang}#films`; }
export function benchUrl(st, lang, {sel = null, base = CANONICAL, film = null, ts = null} = {}) {
  const enc = encodeState(st, {sel, film, ts});
  if (enc.length > MAX_STATE_CHARS) return {url: `${base}?view=lab&lang=${lang}&scene=${encodeURIComponent(st.scene)}&fb=1`, fallback: true, chars: enc.length};
  return {url: `${base}?view=lab&lang=${lang}#state=${enc}`, fallback: false, chars: enc.length};
}

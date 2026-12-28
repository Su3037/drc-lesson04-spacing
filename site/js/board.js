// Shared SVG board for layered rectangles and spacing pairs. The film renderer, the live lab, the phone bench, the
// Try-it panel, the lesson figures, the slides and the Python result view all call Board(). It only DRAWS a view;
// every gap, limit, verdict and count it prints comes from domain.js (check / partialAt / horizGap).
// World coordinates are integer DBU with +Y upwards; the flip to screen Y happens only in frame().toScreen().
import {check, sceneLayout, horizGap, gapEdges, sharedY, yOverlap, rectsOverlap, euclidGap} from './domain.js';

// House palette (dark technical films): ivory text, gold focus, teal main accent, rose for a violation.
export const THEME = {bg: '#081a22', plot: '#0c2129', grid: '#12303a', gridMajor: '#1d3a44', axis: '#3d5d64', tick: '#6f8a8c', ink: '#eeeadd', muted: '#8fa3a3',
  gold: '#ddbd78', teal: '#76cbb5', rose: '#e08f8f', sage: '#9fc79a', blue: '#86a9e0'};
export const LAYER_COLOR = {M1: '#7fa7d9', M2: '#c9a0dc', VIA: '#9fc79a', M3: '#d7c08a'};
const EXTRA = ['#d7c08a', '#e3a98b', '#8fd0d6', '#b9c98a'];
export const layerColor = (L, i = 0) => LAYER_COLOR[L] ?? EXTRA[Math.abs([...String(L)].reduce((a, c) => a + c.charCodeAt(0), i)) % EXTRA.length];
export const ROLE_COLOR = {student: '#e0b0ff', ref: THEME.gold};
export const VERDICT_COLOR = {violation: THEME.rose, allowed: THEME.teal, skip: THEME.muted};

export const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const E = escapeText;
const n1 = v => Math.round(v * 10) / 10;
const isWide = ch => /[⺀-鿿豈-﫿＀-￯]/.test(ch);
export const textWidth = (str, fs, mono = true) => { let w = 0; for (const ch of String(str)) w += isWide(ch) ? fs : fs * (mono ? 0.6 : 0.56); return w; };

const L = {
  zh: {partial: (k, n) => `检查进行中：第 ${k} / ${n} 步`, invalid: '输入无效：先修正', yup: 'y ↑', hidden: n => `已隐藏 ${n} 个层（数据仍在）`, gap: g => `间距 ${g}`, limit: l => `限值 ${l}`,
    skip: 'y 不重叠 → 跳过', touch: 'y 只相接 → 跳过', overlapY: n => `y 重叠 ${n}`, ok: '允许', viol: '违规', area: '面积重叠（另行诊断）', euclid: d => `二维距离 ${d}`, centre: d => `中心距离 ${d}：不是间距`, ctx: '其他层：仅作背景'},
  en: {partial: (k, n) => `check in progress: step ${k} of ${n}`, invalid: 'invalid input: fix it first', yup: 'y ↑', hidden: n => `${n} layer(s) hidden (data kept)`, gap: g => `gap ${g}`, limit: l => `limit ${l}`,
    skip: 'no y overlap → skipped', touch: 'y only touches → skipped', overlapY: n => `y overlap ${n}`, ok: 'allowed', viol: 'violation', area: 'area overlap (separate diagnostic)', euclid: d => `2-D distance ${d}`, centre: d => `centre distance ${d}: not the gap`, ctx: 'other layers: context only'},
};

/** Plot geometry for a view: the SAME formula draws and inverts taps. camera = {zoom, cx, cy} (lab / phone only). */
export function frame(view, {width = 840, height = 600, compact = false} = {}) {
  let c = view.scene.chip ?? bboxOf(view.scene.shapes ?? []);
  const cam = view.camera;
  if (cam && cam.zoom > 1) {
    const w = (c.x1 - c.x0) / cam.zoom, h = (c.y1 - c.y0) / cam.zoom;
    const cx = cam.cx ?? (c.x0 + c.x1) / 2, cy = cam.cy ?? (c.y0 + c.y1) / 2;
    c = {x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2};
  }
  const headed = !!(view.header || view.invalid || (view.partial && view.partial.k < view.partial.n) || (view.hidden ?? []).length);
  const padL = compact ? 30 : 64, padR = compact ? 14 : 34, padT = headed ? (compact ? 32 : 70) : (compact ? 14 : 36), padB = compact ? 26 : 56;
  const wx = Math.max(1, c.x1 - c.x0), wy = Math.max(1, c.y1 - c.y0);
  const s = Math.min((width - padL - padR) / wx, (height - padT - padB) / wy);
  const ox = padL + (width - padL - padR - s * wx) / 2, oy = padT + (height - padT - padB - s * wy) / 2;
  const toScreen = (x, y) => ({x: ox + (x - c.x0) * s, y: oy + (c.y1 - y) * s});
  const toWorld = (px, py) => ({x: c.x0 + (px - ox) / s, y: c.y1 - (py - oy) / s});
  return {c, s, ox, oy, wx, wy, toScreen, toWorld, headed};
}
function bboxOf(shapes) {
  if (!shapes.length) return {x0: 0, y0: 0, x1: 10, y1: 8};
  return {x0: Math.min(...shapes.map(s => s.x0)) - 1, y0: Math.min(...shapes.map(s => s.y0)) - 1, x1: Math.max(...shapes.map(s => s.x1)) + 1, y1: Math.max(...shapes.map(s => s.y1)) + 1};
}
const arrowHead = (x, y, dir, size, color) => `<path d="M${n1(x)} ${n1(y)} L${n1(x - dir * size)} ${n1(y - size * 0.55)} L${n1(x - dir * size)} ${n1(y + size * 0.55)} Z" fill="${color}"/>`;

/**
 * Board(view, opts) -> SVG string.
 * view: {scene: layout {chip, layers, shapes}, layer: the active rule's layer (other layers drawn as faint context),
 *        hidden: [layer], selShape, ghost: [shapes] (dashed outline, e.g. before a move), dims: shape id,
 *        pair: {a, b, phase: 'pair' | 'ytest' | 'gap' | 'verdict', limit} (the pair being compared now),
 *        violations: [records] (marked with rose brackets), done: [pair ops] (finished pairs, faint ticks),
 *        student: draw violations in the learner colour, overlay: [records] (reference, dashed gold),
 *        showOverlap: hatch same-layer area overlaps, euclid: {a, b} 2-D distance (comparison only),
 *        header, partial: {k, n}, invalid, coords (default true), labels (default true), camera}
 */
export function Board(view, {width = 840, height = 600, lang = 'zh', compact = false, id = 'board', pickable = false, font = null} = {}) {
  const t = L[lang] ?? L.zh;
  const sc = view.scene;
  const F = frame(view, {width, height, compact});
  const {c, s, toScreen: P} = F;
  const fs = font ?? (compact ? 12 : 20);
  const hidden = new Set(view.hidden ?? []);
  const clipId = `${id}-clip`;
  const parts = [`<rect x="0" y="0" width="${width}" height="${height}" fill="${THEME.bg}"/>`];
  const tl = P(c.x0, c.y1), br = P(c.x1, c.y0);
  parts.push(`<defs><clipPath id="${E(clipId)}"><rect x="${n1(tl.x)}" y="${n1(tl.y)}" width="${n1(br.x - tl.x)}" height="${n1(br.y - tl.y)}"/></clipPath>
    <pattern id="${E(id)}-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${THEME.rose}" stroke-width="2.4" opacity=".7"/></pattern></defs>`);
  parts.push(`<rect x="${n1(tl.x)}" y="${n1(tl.y)}" width="${n1(br.x - tl.x)}" height="${n1(br.y - tl.y)}" fill="${THEME.plot}" stroke="${THEME.gridMajor}" stroke-width="1"/>`);
  const g = [];
  // grid: every unit when the unit is at least 9 px, else every 2 / 5
  const step = s >= 9 ? 1 : s >= 4.5 ? 2 : 5;
  const major = step === 1 ? (F.wx > 16 ? 4 : 2) : step * 2;
  for (let x = Math.ceil(c.x0 / step) * step; x <= c.x1 + 1e-9; x += step) { const a = P(x, c.y0), b = P(x, c.y1); g.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="${x % major === 0 ? THEME.gridMajor : THEME.grid}" stroke-width="${x === 0 ? 1.6 : 1}"/>`); }
  for (let y = Math.ceil(c.y0 / step) * step; y <= c.y1 + 1e-9; y += step) { const a = P(c.x0, y), b = P(c.x1, y); g.push(`<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}" stroke="${y % major === 0 ? THEME.gridMajor : THEME.grid}" stroke-width="${y === 0 ? 1.6 : 1}"/>`); }
  const shapes = sc.shapes ?? [];
  const byId = new Map(shapes.map(x => [x.id, x]));
  const layerIdx = new Map((sc.layers ?? []).map((l, i) => [l, i]));
  const pair = view.pair && byId.has(view.pair.a) && byId.has(view.pair.b) ? view.pair : null;
  const A = pair ? byId.get(pair.a) : null, B = pair ? byId.get(pair.b) : null;
  const elig = pair ? yOverlap(A, B) : false;
  // y overlap band of the current pair (drawn under the shapes)
  if (pair && pair.phase !== 'pair') {
    if (elig) {
      const sy = sharedY(A, B), p0 = P(c.x0, sy.y1), p1 = P(c.x1, sy.y0);
      g.push(`<rect x="${n1(p0.x)}" y="${n1(p0.y)}" width="${n1(p1.x - p0.x)}" height="${n1(p1.y - p0.y)}" fill="${THEME.gold}" opacity=".08"/>`);
      g.push(`<line x1="${n1(p0.x)}" y1="${n1(p0.y)}" x2="${n1(p1.x)}" y2="${n1(p0.y)}" stroke="${THEME.gold}" stroke-width="1" stroke-dasharray="3 6" opacity=".55"/><line x1="${n1(p0.x)}" y1="${n1(p1.y)}" x2="${n1(p1.x)}" y2="${n1(p1.y)}" stroke="${THEME.gold}" stroke-width="1" stroke-dasharray="3 6" opacity=".55"/>`);
    }
  }
  // ghosts (the position before a move)
  for (const gh of view.ghost ?? []) { const a = P(gh.x0, gh.y1), d = P(gh.x1, gh.y0); g.push(`<rect x="${n1(a.x)}" y="${n1(a.y)}" width="${n1(d.x - a.x)}" height="${n1(d.y - a.y)}" fill="none" stroke="${THEME.muted}" stroke-width="1.5" stroke-dasharray="5 5"/>`); }
  // shapes
  const active = view.layer ?? null;
  for (const sh of shapes) {
    const off = hidden.has(sh.layer);
    const a = P(sh.x0, sh.y1), d = P(sh.x1, sh.y0);
    const col = layerColor(sh.layer, layerIdx.get(sh.layer) ?? 0);
    const sel = view.selShape === sh.id;
    const inPair = pair && (sh.id === pair.a || sh.id === pair.b);
    const ctx = active && sh.layer !== active;
    const pk = pickable ? ` class="shape${sel ? ' sel' : ''}" data-shape="${E(sh.id)}" tabindex="0" role="button" aria-label="${E(`${sh.id} ${sh.layer} [${sh.x0}, ${sh.y0}, ${sh.x1}, ${sh.y1}]`)}"` : '';
    if (off) { g.push(`<rect${pk} x="${n1(a.x)}" y="${n1(a.y)}" width="${n1(d.x - a.x)}" height="${n1(d.y - a.y)}" fill="none" stroke="${THEME.axis}" stroke-width="1" stroke-dasharray="2 5" opacity=".7"/>`); continue; }
    const fo = ctx ? 0.07 : sel || inPair ? 0.36 : 0.22;
    g.push(`<rect${pk} x="${n1(a.x)}" y="${n1(a.y)}" width="${n1(d.x - a.x)}" height="${n1(d.y - a.y)}" fill="${col}" fill-opacity="${fo}" stroke="${inPair ? THEME.gold : col}" stroke-opacity="${ctx ? 0.4 : 0.95}" stroke-width="${inPair ? (compact ? 2.4 : 4) : sel ? (compact ? 2.2 : 3.2) : (compact ? 1.2 : 1.8)}" ${ctx ? 'stroke-dasharray="6 5"' : ''}/>`);
  }
  // separate diagnostic: same-layer area overlaps, hatched
  if (view.showOverlap) for (let i = 0; i < shapes.length; i++) for (let j = i + 1; j < shapes.length; j++) {
    const a = shapes[i], b = shapes[j];
    if (a.layer !== b.layer || hidden.has(a.layer) || !rectsOverlap(a, b)) continue;
    const q0 = P(Math.max(a.x0, b.x0), Math.min(a.y1, b.y1)), q1 = P(Math.min(a.x1, b.x1), Math.max(a.y0, b.y0));
    g.push(`<rect x="${n1(q0.x)}" y="${n1(q0.y)}" width="${n1(q1.x - q0.x)}" height="${n1(q1.y - q0.y)}" fill="url(#${E(id)}-hatch)" stroke="${THEME.rose}" stroke-width="1.5"/>`);
  }
  const labels = [];
  const lf = compact ? 11 : Math.round(fs * 0.82);
  const tag = (x, y, txt, color, {anchor = 'middle', size = lf, weight = 600, mono = true} = {}) => labels.push({x, y, txt, color, anchor, size, weight, mono});
  // finished violations: rose bracket between the facing edges at the middle of the shared y range
  const brk = (rec, color, dash = '') => {
    const a = byId.get(rec.shapes[0]), b = byId.get(rec.shapes[1]);
    if (!a || !b || hidden.has(a.layer)) return;
    const ge = gapEdges(a, b), sy = sharedY(a, b);
    const ym = (sy.y0 + sy.y1) / 2;
    if (ge.left === null || ge.to === ge.from) { // x overlap or touch: a short cross at the touching / overlapping x
      const p = P(ge.from, ym), r = compact ? 6 : 12;
      g.push(`<path d="M${n1(p.x - r)} ${n1(p.y - r)} L${n1(p.x + r)} ${n1(p.y + r)} M${n1(p.x + r)} ${n1(p.y - r)} L${n1(p.x - r)} ${n1(p.y + r)}" stroke="${color}" stroke-width="${compact ? 2.4 : 4}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
      return;
    }
    const p = P(ge.from, ym), q = P(ge.to, ym);
    const hy = compact ? 5 : 10;
    g.push(`<path d="M${n1(p.x)} ${n1(p.y - hy)} V${n1(p.y + hy)} M${n1(p.x)} ${n1(p.y)} H${n1(q.x)} M${n1(q.x)} ${n1(q.y - hy)} V${n1(q.y + hy)}" stroke="${color}" stroke-width="${compact ? 2.4 : 4}" fill="none" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`);
  };
  for (const v of view.overlay ?? []) brk(v, ROLE_COLOR.ref, compact ? '4 3' : '9 6');
  for (const v of view.violations ?? []) {
    if (pair && v.shapes.includes(pair.a) && v.shapes.includes(pair.b) && v.rule_id === pair.rule) continue; // the live arrow shows it
    brk(v, view.student ? ROLE_COLOR.student : THEME.rose);
  }
  // the current pair: compared edges, gap arrow, limit ruler, verdict
  if (pair && !hidden.has(A.layer)) {
    const ph = pair.phase;
    if (ph === 'pair') {
      const pa = P((A.x0 + A.x1) / 2, (A.y0 + A.y1) / 2), pb = P((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2);
      g.push(`<line x1="${n1(pa.x)}" y1="${n1(pa.y)}" x2="${n1(pb.x)}" y2="${n1(pb.y)}" stroke="${THEME.gold}" stroke-width="${compact ? 1.4 : 2}" stroke-dasharray="2 7" opacity=".9"/>`);
    }
    // y projections at the left edge of the plot
    if (ph !== 'pair') {
      const xr = P(c.x0, 0).x + (compact ? 7 : 16);
      for (const [S0, k] of [[A, 0], [B, 1]]) {
        const p = P(c.x0, S0.y1), q = P(c.x0, S0.y0), x = xr + k * (compact ? 7 : 14);
        g.push(`<line x1="${n1(x)}" y1="${n1(p.y)}" x2="${n1(x)}" y2="${n1(q.y)}" stroke="${layerColor(S0.layer)}" stroke-width="${compact ? 4 : 7}" stroke-linecap="round"/>`);
      }
      if (!elig) {
        const touch = A.y1 === B.y0 || B.y1 === A.y0;
        const low = A.y0 <= B.y0 ? A : B;
        const mid = P((low.x0 + low.x1) / 2, low.y0);
        tag(mid.x, mid.y + lf + (compact ? 6 : 14), touch ? t.touch : t.skip, THEME.muted, {mono: false});
      }
    }
    if (elig && (ph === 'gap' || ph === 'verdict')) {
      const ge = gapEdges(A, B), sy = sharedY(A, B), gap = horizGap(A, B);
      const ym = (sy.y0 + sy.y1) / 2;
      const viol = gap < pair.limit;
      const vc = ph === 'verdict' ? (viol ? THEME.rose : THEME.teal) : THEME.gold;
      if (ge.left !== null && ge.to > ge.from) {
        // the two facing edges, over the shared y range
        for (const x of [ge.from, ge.to]) { const p = P(x, sy.y1), q = P(x, sy.y0); g.push(`<line x1="${n1(p.x)}" y1="${n1(p.y)}" x2="${n1(q.x)}" y2="${n1(q.y)}" stroke="${THEME.gold}" stroke-width="${compact ? 3 : 6}"/>`); }
        const p = P(ge.from, ym), q = P(ge.to, ym), ah = compact ? 6 : 13;
        if (q.x - p.x > 2 * ah + 2) g.push(`<line x1="${n1(p.x + ah)}" y1="${n1(p.y)}" x2="${n1(q.x - ah)}" y2="${n1(q.y)}" stroke="${vc}" stroke-width="${compact ? 2 : 3.2}"/>${arrowHead(p.x, p.y, -1, ah, vc)}${arrowHead(q.x, q.y, 1, ah, vc)}`);
        else g.push(`<line x1="${n1(p.x)}" y1="${n1(p.y)}" x2="${n1(q.x)}" y2="${n1(q.y)}" stroke="${vc}" stroke-width="${compact ? 2 : 3.2}"/>`);
        // the limit as a dashed ruler under the arrow, from the left edge
        if (!compact || ph === 'verdict') {
          const r0 = P(ge.from, sy.y0), r1 = P(ge.from + pair.limit, sy.y0), ry = r0.y + (compact ? 9 : 20);
          g.push(`<path d="M${n1(r0.x)} ${n1(ry - 5)} V${n1(ry + 5)} M${n1(r0.x)} ${n1(ry)} H${n1(r1.x)} M${n1(r1.x)} ${n1(ry - 5)} V${n1(ry + 5)}" stroke="${THEME.ink}" stroke-width="${compact ? 1.2 : 1.8}" stroke-dasharray="${compact ? '3 3' : '6 5'}" fill="none" opacity=".85"/>`);
          tag((r0.x + r1.x) / 2, ry + lf + 4, t.limit(pair.limit), THEME.ink, {weight: 400});
        }
        tag((p.x + q.x) / 2, P(0, sy.y1).y - (compact ? 6 : 12), ph === 'verdict' ? `${t.gap(gap)} ${viol ? '<' : '≥'} ${pair.limit} · ${viol ? t.viol : t.ok}` : t.gap(gap), vc);
      } else {
        const p = P(ge.from, ym), r = compact ? 7 : 14;
        g.push(`<circle cx="${n1(p.x)}" cy="${n1(p.y)}" r="${r}" fill="none" stroke="${vc}" stroke-width="${compact ? 2 : 3.5}"/>`);
        tag(p.x, P(0, Math.max(A.y1, B.y1)).y - (compact ? 6 : 12), ph === 'verdict' ? `${t.gap(0)} ${viol ? '<' : '≥'} ${pair.limit} · ${viol ? t.viol : t.ok}` : t.gap(0), vc);
      }
    }
  }
  if (view.euclid) {
    const a = byId.get(view.euclid.a), b = byId.get(view.euclid.b);
    if (a && b) {
      // nearest corners (or edges) of the two rectangles
      const near = (lo0, hi0, lo1, hi1) => (hi0 <= lo1 ? [hi0, lo1] : hi1 <= lo0 ? [lo0, hi1] : [Math.max(lo0, lo1), Math.max(lo0, lo1)]);
      const [ax, bx] = near(a.x0, a.x1, b.x0, b.x1), [ay, by] = near(a.y0, a.y1, b.y0, b.y1);
      const p = P(ax, ay), q = P(bx, by);
      g.push(`<line x1="${n1(p.x)}" y1="${n1(p.y)}" x2="${n1(q.x)}" y2="${n1(q.y)}" stroke="${THEME.blue}" stroke-width="${compact ? 2 : 3}" stroke-dasharray="7 5"/>`);
      tag(Math.max(p.x, q.x) + (compact ? 6 : 14), Math.max(p.y, q.y) + lf, t.euclid(Math.round(euclidGap(a, b) * 100) / 100), THEME.blue, {anchor: 'start'});
    }
  }
  if (view.centres) {
    const a = byId.get(view.centres.a), b = byId.get(view.centres.b);
    if (a && b) {
      const pa = P((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2), pb = P((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
      g.push(`<line x1="${n1(pa.x)}" y1="${n1(pa.y)}" x2="${n1(pb.x)}" y2="${n1(pb.y)}" stroke="${THEME.muted}" stroke-width="${compact ? 1.5 : 2.5}" stroke-dasharray="4 6"/><circle cx="${n1(pa.x)}" cy="${n1(pa.y)}" r="${compact ? 3 : 6}" fill="${THEME.muted}"/><circle cx="${n1(pb.x)}" cy="${n1(pb.y)}" r="${compact ? 3 : 6}" fill="${THEME.muted}"/>`);
      const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2, r = compact ? 6 : 12;
      g.push(`<path d="M${n1(mx - r)} ${n1(my - r)} L${n1(mx + r)} ${n1(my + r)} M${n1(mx + r)} ${n1(my - r)} L${n1(mx - r)} ${n1(my + r)}" stroke="${THEME.rose}" stroke-width="${compact ? 2 : 3.5}"/>`);
      tag(mx, P(0, Math.min(a.y0, b.y0)).y + (compact ? 32 : 76), t.centre(Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2)), THEME.muted, {weight: 400});
    }
  }
  // dimensions of one shape
  const dimShape = shapes.find(x => x.id === view.dims);
  if (dimShape && !hidden.has(dimShape.layer)) {
    const a = P(dimShape.x0, dimShape.y0), b = P(dimShape.x1, dimShape.y0), d = P(dimShape.x0, dimShape.y1);
    const gg = compact ? 10 : 22;
    g.push(`<line x1="${n1(a.x)}" y1="${n1(a.y + gg)}" x2="${n1(b.x)}" y2="${n1(b.y + gg)}" stroke="${THEME.ink}" stroke-width="1"/>`);
    tag((a.x + b.x) / 2, a.y + gg + lf + 2, `x ${dimShape.x0}…${dimShape.x1}`, THEME.ink, {weight: 400});
    g.push(`<line x1="${n1(a.x - gg)}" y1="${n1(a.y)}" x2="${n1(d.x - gg)}" y2="${n1(d.y)}" stroke="${THEME.ink}" stroke-width="1"/>`);
    tag(a.x - gg - 6, (a.y + d.y) / 2 + lf * 0.36, `y ${dimShape.y0}…${dimShape.y1}`, THEME.ink, {weight: 400, anchor: 'end'});
  }
  parts.push(`<g clip-path="url(#${E(clipId)})">${g.join('')}</g>`);
  // axes
  if (view.coords !== false) {
    const af = compact ? 10 : Math.max(17, Math.round(fs * 0.7));
    for (let x = Math.ceil(c.x0 / major) * major; x <= c.x1 + 1e-9; x += major) { const p = P(x, c.y0); parts.push(`<text x="${n1(p.x)}" y="${n1(p.y + af + (compact ? 4 : 8))}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.tick}" text-anchor="middle">${x}</text>`); }
    for (let y = Math.ceil(c.y0 / major) * major; y <= c.y1 + 1e-9; y += major) { const p = P(c.x0, y); parts.push(`<text x="${n1(p.x - (compact ? 5 : 10))}" y="${n1(p.y + af * 0.36)}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.tick}" text-anchor="end">${y}</text>`); }
    if (!compact) { const p = P(c.x1, c.y0); parts.push(`<text x="${n1(p.x)}" y="${n1(p.y + af * 2 + 14)}" font-family="JetBrains Mono" font-size="${af}" fill="${THEME.axis}" text-anchor="end">x →</text>`); }
  }
  // shape labels (inside when they fit, else above); pushed apart if they collide with each other
  const placed = [];
  const collide = (x, y, w, h) => placed.some(b => Math.abs(x - b.x) < (w + b.w) / 2 + 2 && Math.abs(y - b.y) < (h + b.h) / 2);
  if (view.labels !== false) for (const sh of shapes) {
    if (hidden.has(sh.layer)) continue;
    const a = P(sh.x0, sh.y1), d = P(sh.x1, sh.y0);
    const wpx = d.x - a.x, hpx = d.y - a.y;
    const sf = compact ? 12 : Math.round(fs * 1.05);
    const full = `${sh.id} · ${sh.layer}`;
    const txt = !compact && wpx >= textWidth(full, sf, false) + 14 && hpx >= sf * 1.6 ? full : sh.id;
    const tw = textWidth(txt, sf, false);
    let lx = (a.x + d.x) / 2, ly = (a.y + d.y) / 2 + sf * 0.36;
    // another shape drawn over part of this one (a via inside metal, an overlapping neighbour): put the label in the
    // widest x strip of this shape that no other shape covers (if there is none, keep the centre)
    const inner = shapes.filter(o => o !== sh && !hidden.has(o.layer) && o.x0 < sh.x1 && sh.x0 < o.x1 && o.y0 < sh.y1 && sh.y0 < o.y1);
    if (inner.length) {
      const cuts = inner.map(o => [Math.max(sh.x0, o.x0), Math.min(sh.x1, o.x1)]).sort((p, q) => p[0] - q[0]);
      let best = null, cur = sh.x0;
      for (const [u, v] of [...cuts, [sh.x1, sh.x1]]) { if (u - cur > (best ? best[1] - best[0] : 0)) best = [cur, u]; cur = Math.max(cur, v); }
      if (best) { const pa = P(best[0], 0), pb = P(best[1], 0); if (pb.x - pa.x >= textWidth(sh.id, sf, false) + 6) lx = (pa.x + pb.x) / 2; }
    }
    // the centre-to-centre comparison line runs through the middle: lift the label off it when there is room
    if (view.centres && (view.centres.a === sh.id || view.centres.b === sh.id) && hpx >= sf * 3) ly -= sf * 0.95;
    if (wpx < tw + 6 || hpx < sf + 4) { ly = a.y - (compact ? 5 : 9); }
    let guard = 0;
    while (collide(lx, ly - sf * 0.35, tw, sf) && guard++ < 6) ly -= sf * 1.15;
    placed.push({x: lx, y: ly - sf * 0.35, w: tw, h: sf * 1.1});
    const ctx = view.layer && sh.layer !== view.layer;
    parts.push(`<text x="${n1(lx)}" y="${n1(ly)}" font-family="Newsreader, Noto Serif SC" font-size="${sf}" font-weight="600" fill="${ctx ? THEME.muted : THEME.ink}" text-anchor="middle" stroke="${THEME.bg}" stroke-width="${compact ? 3 : 5}" stroke-opacity=".85" paint-order="stroke">${E(txt)}</text>`);
  }
  // measurement labels, pushed apart so none overlaps a shape label or another measurement
  for (const lb of labels) {
    const w = textWidth(lb.txt, lb.size, lb.mono);
    let x = lb.anchor === 'middle' ? lb.x : lb.anchor === 'end' ? lb.x - w / 2 : lb.x + w / 2;
    x = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, x));
    let y = Math.max(lb.size + 2, Math.min(height - 4, lb.y));
    // also keep clear of the visible rectangles (a narrow neighbour must not sit under a measurement)
    const boxes = shapes.filter(o => !hidden.has(o.layer)).map(o => { const p0 = P(o.x0, o.y1), p1 = P(o.x1, o.y0); return {x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y}; });
    const onShape = (cx, cy) => boxes.some(r => cx + w / 2 > r.x0 && cx - w / 2 < r.x1 && cy + lb.size * 0.4 > r.y0 && cy - lb.size * 0.8 < r.y1);
    let guard = 0;
    while ((collide(x, y - lb.size * 0.35, w, lb.size) || (lb.avoid !== false && onShape(x, y))) && guard++ < 8) y -= lb.size * 1.25;
    if (guard > 8) {
      // no clear spot above: slide sideways at the original height instead
      const y0 = Math.max(lb.size + 2, Math.min(height - 4, lb.y));
      const xs = [];
      for (let k = 1; k <= 8; k++) xs.push(x - k * w / 6, x + k * w / 6);
      const hit = xs.map(v => Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, v))).find(v => !onShape(v, y0) && !collide(v, y0 - lb.size * 0.35, w, lb.size));
      y = y0; if (hit !== undefined) x = hit;
    }
    placed.push({x, y: y - lb.size * 0.35, w, h: lb.size});
    parts.push(`<text x="${n1(x)}" y="${n1(y)}" font-family="${lb.mono ? 'JetBrains Mono' : 'Noto Sans SC'}" font-size="${lb.size}" font-weight="${lb.weight}" fill="${lb.color}" text-anchor="middle" stroke="${THEME.bg}" stroke-width="${compact ? 3 : 6}" paint-order="stroke">${E(lb.txt)}</text>`);
  }
  // header
  const head = [];
  if (view.header) head.push(view.header);
  if (view.invalid) head.push(t.invalid);
  else if (view.partial && view.partial.k < view.partial.n) head.push(t.partial(view.partial.k, view.partial.n));
  if (hidden.size && !compact) head.push(t.hidden(hidden.size));
  if (head.length) parts.push(`<text x="${compact ? 8 : 22}" y="${compact ? 20 : 44}" font-family="Noto Sans SC" font-size="${compact ? 12.5 : 23}" fill="${view.invalid ? THEME.rose : view.partial && view.partial.k < view.partial.n ? THEME.gold : THEME.muted}">${E(head.join(' · '))}</text>`);
  return `<svg id="${E(id)}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${E(sc.title?.[lang] ?? sc.id ?? 'layout')}">${parts.join('')}</svg>`;
}

/** World point under a screen point (the lab inverts taps with the SAME frame used to draw). */
export function worldAt(view, opts, px, py) { return frame(view, opts).toWorld(px, py); }

/** A board for a scene with its full check result (lesson figures, slides). */
export function sceneBoard(scene, opts = {}, extra = {}) {
  const r = check(sceneLayout(scene), {trace: false});
  return Board({scene, violations: r.ok ? r.violations : [], ...extra}, opts);
}

/** Legend next to boards. */
export function legendHtml(lang = 'zh', layers = ['M1', 'M2', 'VIA']) {
  const zh = lang === 'zh';
  const sw = (c, s, dash = false) => `<span class="lg"><i style="--c:${c}${dash ? ';border-top-style:dashed' : ''}"></i>${E(s)}</span>`;
  return `<div class="legend">${layers.map(l => sw(layerColor(l), l)).join('')}${sw(THEME.gold, zh ? '当前比较的一对与它们相对的边' : 'pair being compared and its facing edges')}${sw(THEME.rose, zh ? '违规（间距 < 限值）' : 'violation (gap < limit)')}${sw(THEME.teal, zh ? '允许（间距 ≥ 限值）' : 'allowed (gap ≥ limit)')}${sw(THEME.ink, zh ? '限值标尺（虚线）' : 'limit ruler (dashed)', true)}</div>`;
}

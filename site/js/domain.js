// DRC Lesson 04 domain model: the same-layer horizontal spacing checker.
// Axis-aligned integer rectangles on named layers + a rule deck -> spacing violation records, a full list of every
// pair operation (skipped / measured / violation), and a step trace for the film, the lab and the Try-it panel.
// Pure functions only (no DOM): shared by the page, the lab, the film timeline, the slides, the phone bench and tests.
//
// Contract (docs/model-spec.md):
//   input  layout {units: 'DBU', chip?: {x0, y0, x1, y1} (a view; never used to move or clip shapes),
//                  layers?: [declared layer names] (a palette only),
//                  shapes: [{id, layer, x0, y0, x1, y1}],
//                  deck: [{id, type, layer?, limit?, ...}]}
//          World coordinates, +Y upwards, integer database units (DBU); x0 < x1 and y0 < y1; ids unique and nonempty.
//          Rules of type 'space' need a nonempty layer and a nonnegative integer limit. Other rule types (width,
//          enclosure, boolean, ...) are context: they are listed, never checked by this lesson.
//   output {ok, errors[], warnings[], violations: [record], pairs: [pair op], trace: [step]}
//          record = {rule_id, type: 'space', layer, shapes: [leftId, rightId], value: gap, limit}
//          pair op = {rule, layer, limit, i, j, a, b, yOverlap, branch, gap, verdict: 'skip' | 'allowed' | 'violation'}
//   For every space rule (deck order), the shapes on its layer (input order) are compared as unordered pairs
//   i < j, exactly once each. A pair is ELIGIBLE iff its y intervals overlap STRICTLY: a.y0 < b.y1 && b.y0 < a.y1
//   (touching is not overlap). For an eligible pair the horizontal edge-to-edge gap is b.x0 - a.x1 if a is wholly
//   left of b, a.x0 - b.x1 if b is wholly left of a, otherwise 0 (x overlap or touch). A violation iff gap < limit;
//   equality is allowed. Left/right in a record: the shape with the smaller x0 first; ties keep input order.
//   Records are emitted in loop order (rule, then i, then j). Graders compare them as a set (canonical key).

export const clone = v => JSON.parse(JSON.stringify(v));
const isInt = v => typeof v === 'number' && Number.isInteger(v);
export const fmtRect = s => `[${s.x0}, ${s.y0}, ${s.x1}, ${s.y1}]`;
export const fmtIv = (a, b) => `[${a}, ${b}]`;
export const width = s => s.x1 - s.x0;
export const height = s => s.y1 - s.y0;
/** Limits that keep a pasted / scanned layout small enough for the page and the phone bench. */
export const LIMITS = {shapes: 40, rules: 8, idLen: 16, coord: 100000};

const ID_RE = /^[A-Za-z0-9_.\-]+$/;

/** Validate the rectangles. Never throws. Errors are codes the UI translates (docs/model-spec.md). */
export function validateShapes(shapes) {
  const errors = [];
  const err = (code, detail = {}) => errors.push({code, ...detail});
  if (!Array.isArray(shapes)) return {ok: false, errors: [{code: 'shapes-not-list'}]};
  if (shapes.length > LIMITS.shapes) return {ok: false, errors: [{code: 'too-many-shapes', n: shapes.length, max: LIMITS.shapes}]};
  const seen = new Map();
  shapes.forEach((s, i) => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) { err('not-a-shape', {index: i}); return; }
    const sid = typeof s.id === 'string' && s.id.trim() ? s.id : null;
    if (!sid) err('id', {index: i});
    else if (sid.length > LIMITS.idLen || !ID_RE.test(sid)) err('id-chars', {index: i, shape: sid.slice(0, LIMITS.idLen)});
    else if (seen.has(sid)) err('dup-id', {index: i, shape: sid, first: seen.get(sid)});
    else seen.set(sid, i);
    if (typeof s.layer !== 'string' || !s.layer.trim()) err('layer', {index: i, shape: sid});
    else if (s.layer.length > LIMITS.idLen || !ID_RE.test(s.layer)) err('layer-chars', {index: i, shape: sid});
    let coordsOk = true;
    for (const k of ['x0', 'y0', 'x1', 'y1']) {
      const v = s[k];
      if (v === undefined || v === null) { err('missing', {index: i, shape: sid, field: k}); coordsOk = false; }
      else if (typeof v !== 'number' || !Number.isFinite(v)) { err('not-finite', {index: i, shape: sid, field: k, value: String(v)}); coordsOk = false; }
      else if (!isInt(v)) { err('not-integer', {index: i, shape: sid, field: k, value: v}); coordsOk = false; }
      else if (Math.abs(v) > LIMITS.coord) { err('too-large', {index: i, shape: sid, field: k, value: v}); coordsOk = false; }
    }
    if (!coordsOk) return;
    if (s.x0 === s.x1) err('zero-width', {index: i, shape: sid});
    else if (s.x0 > s.x1) err('reversed-x', {index: i, shape: sid});
    if (s.y0 === s.y1) err('zero-height', {index: i, shape: sid});
    else if (s.y0 > s.y1) err('reversed-y', {index: i, shape: sid});
  });
  return {ok: errors.length === 0, errors};
}

/** Validate the rule deck. Space rules must be checkable; other types are passed through as context. */
export function validateDeck(deck) {
  const errors = [];
  const err = (code, detail = {}) => errors.push({code, ...detail});
  if (!Array.isArray(deck)) return {ok: false, errors: [{code: 'deck-not-list'}]};
  if (deck.length > LIMITS.rules * 2) return {ok: false, errors: [{code: 'too-many-rules', n: deck.length, max: LIMITS.rules * 2}]};
  const seen = new Set();
  deck.forEach((r, i) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) { err('not-a-rule', {index: i}); return; }
    const rid = typeof r.id === 'string' && r.id.trim() ? r.id : null;
    if (!rid) err('rule-id', {index: i});
    else if (rid.length > LIMITS.idLen || !ID_RE.test(rid)) err('rule-id-chars', {index: i, rule: rid.slice(0, LIMITS.idLen)});
    else if (seen.has(rid)) err('dup-rule', {index: i, rule: rid});
    else seen.add(rid);
    if (typeof r.type !== 'string' || !r.type) { err('rule-type', {index: i, rule: rid}); return; }
    if (r.type !== 'space') return;
    if (typeof r.layer !== 'string' || !r.layer.trim() || r.layer.length > LIMITS.idLen || !ID_RE.test(r.layer)) err('rule-layer', {index: i, rule: rid});
    if (r.limit === undefined || r.limit === null) err('limit-missing', {index: i, rule: rid});
    else if (typeof r.limit !== 'number' || !Number.isFinite(r.limit)) err('limit-not-finite', {index: i, rule: rid, value: String(r.limit)});
    else if (!isInt(r.limit)) err('limit-not-integer', {index: i, rule: rid, value: r.limit});
    else if (r.limit < 0) err('limit-negative', {index: i, rule: rid, value: r.limit});
    else if (r.limit > LIMITS.coord) err('too-large', {index: i, rule: rid, field: 'limit', value: r.limit});
  });
  if (deck.filter(r => r?.type === 'space').length > LIMITS.rules) err('too-many-rules', {n: deck.length, max: LIMITS.rules});
  return {ok: errors.length === 0, errors};
}

/** Validate a whole layout. Warnings never block the check. */
export function validateLayout(layout) {
  if (!layout || typeof layout !== 'object' || Array.isArray(layout)) return {ok: false, errors: [{code: 'not-a-layout'}], warnings: []};
  const v = validateShapes(layout.shapes);
  const d = validateDeck(layout.deck);
  const errors = [...v.errors, ...d.errors];
  const warnings = [];
  const c = layout.chip;
  if (v.ok && c && [c.x0, c.y0, c.x1, c.y1].every(isInt)) {
    for (const s of layout.shapes) if (s.x0 < c.x0 || s.y0 < c.y0 || s.x1 > c.x1 || s.y1 > c.y1) warnings.push({code: 'outside-view', shape: s.id});
  }
  if (d.ok) for (const r of layout.deck) if (r.type !== 'space') warnings.push({code: 'context-rule', rule: r.id, type: r.type});
  return {ok: errors.length === 0, errors, warnings};
}

/** Strict overlap of the y projections (touching is NOT overlap). The source helper calls this projects_overlap_x. */
export const yOverlap = (a, b) => a.y0 < b.y1 && b.y0 < a.y1;
/** Which gap branch applies to an eligible pair: 'aLeft' (a wholly left of b), 'bLeft', or 'xOverlap' (overlap or touch -> 0). */
export const gapBranch = (a, b) => (a.x1 <= b.x0 ? 'aLeft' : b.x1 <= a.x0 ? 'bLeft' : 'xOverlap');
/** Horizontal edge-to-edge gap of a pair whose y projections overlap. Never a centre distance, never negative. */
export function horizGap(a, b) {
  const br = gapBranch(a, b);
  return br === 'aLeft' ? b.x0 - a.x1 : br === 'bLeft' ? a.x0 - b.x1 : 0;
}
/** The two x coordinates the gap is measured between (for the dimension arrow): [from, to] with from <= to. */
export function gapEdges(a, b) {
  const br = gapBranch(a, b);
  if (br === 'aLeft') return {left: a.id, right: b.id, from: a.x1, to: b.x0};
  if (br === 'bLeft') return {left: b.id, right: a.id, from: b.x1, to: a.x0};
  return {left: null, right: null, from: Math.max(a.x0, b.x0), to: Math.max(a.x0, b.x0)};
}
/** y range shared by an eligible pair (where the gap arrow is drawn). */
export const sharedY = (a, b) => ({y0: Math.max(a.y0, b.y0), y1: Math.min(a.y1, b.y1)});
export const spaceRules = deck => (deck ?? []).filter(r => r.type === 'space');
export const onLayer = (shapes, layer) => shapes.filter(s => s.layer === layer);
/** Order a pair as in the source: smaller x0 first, ties keep input order (a before b). */
export const leftRight = (a, b) => (a.x0 <= b.x0 ? [a, b] : [b, a]);
/** Canonical key of a violation record, for order-free comparison. */
export const recKey = v => `${v.rule_id}|${[...v.shapes].sort().join('~')}`;

/**
 * check(layout, {trace}) -> the full result used everywhere (lab, film, panel, phone bench, grading).
 * Pseudocode lines (site/js/pseudo.js): 1 validate · 2 V ← [] · 3 for rule · 4 S ← shapes on layer ·
 * 5 for pair i < j · 6 strict y test (skip) · 7 gap (three branches) · 8 compare with limit, append · 9 return V.
 */
export function check(layout, {trace = true} = {}) {
  const v = validateLayout(layout);
  const base = {ok: v.ok, errors: v.errors, warnings: v.warnings ?? []};
  if (!v.ok) return {...base, violations: null, pairs: null, rules: null, trace: []};
  const shapes = layout.shapes;
  const rules = spaceRules(layout.deck);
  const steps = [], violations = [], pairs = [];
  let compared = 0, skipped = 0;
  const snap = () => ({violations: violations.length, pairs: pairs.length, compared, skipped});
  const T = (op, line, extra = {}) => { if (trace) steps.push({op, line, ...extra, counts: snap()}); };
  T('validate', 1, {n: shapes.length, rules: rules.length});
  T('init', 2);
  const perRule = [];
  rules.forEach((r, ri) => {
    T('rule', 3, {rule: r.id, ri, layer: r.layer, limit: r.limit});
    const S = onLayer(shapes, r.layer);
    perRule.push({rule: r.id, layer: r.layer, limit: r.limit, ids: S.map(s => s.id), pairs: S.length * (S.length - 1) / 2});
    T('filter', 4, {rule: r.id, ri, layer: r.layer, ids: S.map(s => s.id)});
    for (let i = 0; i < S.length; i++) {
      for (let j = i + 1; j < S.length; j++) {
        const a = S[i], b = S[j];
        const p = {rule: r.id, ri, layer: r.layer, limit: r.limit, i, j, a: a.id, b: b.id, ay: [a.y0, a.y1], by: [b.y0, b.y1]};
        T('pair', 5, {...p});
        p.yOverlap = yOverlap(a, b);
        if (!p.yOverlap) {
          p.verdict = 'skip'; p.gap = null; p.branch = null;
          pairs.push(p); skipped++;
          T('skip', 6, {...p});
          continue;
        }
        T('ytest', 6, {...p});
        p.branch = gapBranch(a, b);
        p.gap = horizGap(a, b);
        p.ax = [a.x0, a.x1]; p.bx = [b.x0, b.x1];
        compared++;
        T('gap', 7, {...p});
        if (p.gap < r.limit) {
          const [L, R] = leftRight(a, b);
          const rec = {rule_id: r.id, type: 'space', layer: r.layer, shapes: [L.id, R.id], value: p.gap, limit: r.limit};
          violations.push(rec);
          p.verdict = 'violation';
          pairs.push(p);
          T('violation', 8, {...p, rec: clone(rec)});
        } else {
          p.verdict = 'allowed';
          pairs.push(p);
          T('allowed', 8, {...p});
        }
      }
    }
  });
  T('done', 9, {count: violations.length});
  return {...base, violations, pairs, rules: perRule, trace: steps};
}

/** Pair-operation counts: P = sum_r C(n_r, 2). */
export function pairCount(layout) {
  return spaceRules(layout.deck).reduce((a, r) => { const n = onLayer(layout.shapes, r.layer).length; return a + n * (n - 1) / 2; }, 0);
}

/** The check state after trace step k (inclusive). Kept partial; never silently completed. */
export function partialAt(result, k) {
  if (!result?.ok) return null;
  const tr = result.trace;
  const n = Math.max(0, Math.min(tr.length - 1, k));
  const st = tr[n];
  const done = result.pairs.slice(0, st.counts.pairs);
  const viol = result.violations.slice(0, st.counts.violations);
  const inPair = ['pair', 'skip', 'ytest', 'gap', 'violation', 'allowed'].includes(st.op);
  return {k: n, of: tr.length - 1, step: st, pairs: done, violations: viol, current: inPair ? {rule: st.rule, a: st.a, b: st.b} : null,
    rule: st.rule ?? null, counts: st.counts, complete: n >= tr.length - 1};
}
/** Trace index of the final step of pair #p (0-based over all pair operations), or -1. */
export function stepAfterPair(result, p) {
  let seen = -1;
  for (let i = 0; i < result.trace.length; i++) {
    const s = result.trace[i];
    if (s.op === 'skip' || s.op === 'violation' || s.op === 'allowed') { seen++; if (seen === p) return i; }
  }
  return -1;
}
/** Trace index of the next pair verdict after step k (for "Step: one pair"), else the last step. */
export function nextPairEnd(result, k) {
  for (let i = k + 1; i < result.trace.length; i++) if (['skip', 'violation', 'allowed'].includes(result.trace[i].op)) return i;
  return result.trace.length - 1;
}
/** Trace index of the end of rule ri's pairs (the step before the next rule, or done). */
export function ruleEnd(result, ri) {
  const nxt = result.trace.findIndex(s => s.op === 'rule' && s.ri === ri + 1);
  return nxt < 0 ? result.trace.length - 1 : nxt - 1;
}

// ---------- labelled comparison views: NOT the lesson's output and never graded as it ----------

/** Euclidean (true 2-D) edge-to-edge distance between two rectangles. Shown only to explain the model's limit. */
export function euclidGap(a, b) {
  const dx = Math.max(0, b.x0 - a.x1, a.x0 - b.x1);
  const dy = Math.max(0, b.y0 - a.y1, a.y0 - b.y1);
  return Math.hypot(dx, dy);
}
/** Vertical gap of a pair whose x projections overlap strictly (a different rule direction, not checked here). */
export function vertGap(a, b) {
  if (!(a.x0 < b.x1 && b.x0 < a.x1)) return null;
  return a.y1 <= b.y0 ? b.y0 - a.y1 : b.y1 <= a.y0 ? a.y0 - b.y1 : 0;
}
/** Area overlap of two rectangles (a separate diagnostic: spacing reports gap 0 and a zero limit never flags it). */
export const rectsOverlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/** All same-layer area overlaps (separate diagnostic, never mixed into spacing records). */
export function overlapDiagnostics(shapes) {
  const out = [];
  for (let i = 0; i < shapes.length; i++) for (let j = i + 1; j < shapes.length; j++) {
    const a = shapes[i], b = shapes[j];
    if (a.layer === b.layer && rectsOverlap(a, b)) out.push({layer: a.layer, shapes: [a.id, b.id]});
  }
  return out;
}

// ---------- metamorphic transforms (tests, advanced film) ----------
export const translate = (shapes, dx, dy) => shapes.map(s => ({...s, x0: s.x0 + dx, x1: s.x1 + dx, y0: s.y0 + dy, y1: s.y1 + dy}));
export const mirrorX = shapes => shapes.map(s => ({...s, x0: -s.x1, x1: -s.x0}));
export const scale = (shapes, k) => shapes.map(s => ({...s, x0: s.x0 * k, x1: s.x1 * k, y0: s.y0 * k, y1: s.y1 * k}));

// ---------- checking a learner's returned violation list (Python practice, challenges) ----------

/**
 * Compare returned violation records with the expected ones as a SET keyed by (rule_id, unordered pair). Never trusts
 * a reported count or a success flag. Reports missing / extra / duplicate records, wrong gap value, wrong limit,
 * wrong layer, wrong left/right order (a separate, softer problem), wrong type and malformed rows.
 */
export function diffViolations(got, expected, {checkOrder = true} = {}) {
  const problems = [];
  if (!Array.isArray(got)) return {ok: false, problems: [{code: 'not-a-list'}], matched: 0, expected: expected.length, got: 0};
  const exp = new Map(expected.map(e => [recKey(e), e]));
  const seen = new Set();
  let matched = 0;
  got.forEach((r, i) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) { problems.push({code: 'malformed', at: i}); return; }
    if (typeof r.rule_id !== 'string' || !Array.isArray(r.shapes) || r.shapes.length !== 2 || !r.shapes.every(x => typeof x === 'string')) { problems.push({code: 'malformed', at: i}); return; }
    if (r.shapes[0] === r.shapes[1]) { problems.push({code: 'self-pair', at: i, key: `${r.rule_id}|${r.shapes[0]}`}); return; }
    const key = recKey(r);
    if (seen.has(key)) { problems.push({code: 'duplicate', at: i, key}); return; }
    seen.add(key);
    const e = exp.get(key);
    if (!e) { problems.push({code: 'extra', at: i, key, got: r.value}); return; }
    let ok = true;
    if (!isInt(r.value) || r.value !== e.value) { problems.push({code: 'gap', at: i, key, got: r.value, want: e.value}); ok = false; }
    if (r.limit !== e.limit) { problems.push({code: 'limit', at: i, key, got: r.limit, want: e.limit}); ok = false; }
    if (r.layer !== e.layer) { problems.push({code: 'layer', at: i, key, got: r.layer, want: e.layer}); ok = false; }
    if (r.type !== undefined && r.type !== 'space') { problems.push({code: 'type', at: i, key, got: r.type, want: 'space'}); ok = false; }
    if (checkOrder && (r.shapes[0] !== e.shapes[0] || r.shapes[1] !== e.shapes[1])) { problems.push({code: 'order', at: i, key, got: r.shapes.join(','), want: e.shapes.join(',')}); ok = false; }
    if (ok) matched++;
  });
  for (const k of exp.keys()) if (!seen.has(k)) problems.push({code: 'missing', key: k});
  return {ok: problems.length === 0, problems, matched, expected: expected.length, got: got.length};
}

// ---------- upstream compatibility view (reported separately, never used for grading) ----------
// Written independently from the audited behaviour (docs/source-audit.md); it is not the original code.
/** Source Python horiz_gap: int() of the computed gap (truncation toward zero), no validation. JS source: no int(). */
export function legacyPythonGap(a, b) {
  if (!yOverlap(a, b)) return null;
  return Math.trunc(horizGap(a, b));
}

// ---------- fixtures ----------
/** Prepare the fixture file: every scene keeps its declared layout. */
export function prepareFixtures(raw) {
  const out = {};
  for (const [id, s] of Object.entries(raw.scenes)) out[id] = {...clone(s), id};
  out._source = clone(raw.source ?? null);
  out._malformed = clone(raw.malformed ?? []);
  return out;
}
/** The layout object of a scene, ready for check(). */
export const sceneLayout = (s, over = {}) => ({units: 'DBU', chip: s.chip, layers: s.layers, shapes: s.shapes, deck: s.deck, ...over});

// ---------- wrong implementations used as counterexamples (films, Try-it, tests, Python wrong-solution tests) ----------
function wrongCheck(layout, {pred = yOverlap, gap = horizGap, cmp = (g, l) => g < l, pairs = 'unordered', layerFilter = true} = {}) {
  const out = [];
  for (const r of spaceRules(layout.deck)) {
    const S = layerFilter ? onLayer(layout.shapes, r.layer) : layout.shapes;
    for (let i = 0; i < S.length; i++) for (let j = 0; j < S.length; j++) {
      if (pairs === 'unordered' ? j <= i : j === i) continue;
      const a = S[i], b = S[j];
      if (!pred(a, b)) continue;
      const g = gap(a, b);
      if (cmp(g, r.limit)) { const [L, R] = leftRight(a, b); out.push({rule_id: r.id, type: 'space', layer: r.layer, shapes: [L.id, R.id], value: g, limit: r.limit}); }
    }
  }
  return out;
}
export const WRONG = {
  /** <= instead of <: equality is reported. */
  lessEqual: L => wrongCheck(L, {cmp: (g, l) => g <= l}),
  /** touching y counts as overlap. */
  touchY: L => wrongCheck(L, {pred: (a, b) => a.y0 <= b.y1 && b.y0 <= a.y1}),
  /** no y test at all: vertical neighbours get a horizontal "gap". */
  noYTest: L => wrongCheck(L, {pred: () => true}),
  /** centre distance instead of edge-to-edge. */
  centre: L => wrongCheck(L, {gap: (a, b) => Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2)}),
  /** signed gap: b.x0 - a.x1 always (negative when b is left of a). */
  signed: L => wrongCheck(L, {gap: (a, b) => b.x0 - a.x1}),
  /** ordered pairs: every pair twice. */
  bothOrders: L => wrongCheck(L, {pairs: 'ordered'}),
  /** ignores the layer: all shapes compared under every rule. */
  anyLayer: L => wrongCheck(L, {layerFilter: false}),
};

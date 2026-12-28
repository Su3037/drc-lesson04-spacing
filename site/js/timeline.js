// Deterministic random-access timeline: stateAt(t) depends only on t, the fixtures, the script and the clock.
// No wall clock, no randomness, no accumulated history. Every gap, verdict and count is recomputed by domain.js.
import {check, sceneLayout, partialAt, clone, translate} from './domain.js';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = v => { const p = clamp(v); return p * p * (3 - 2 * p); };

/** Index of the cue whose picture window contains t (windows are contiguous and half-open). */
export function cueIndexAt(t, clock) {
  const segs = clock.segments;
  for (let i = 0; i < segs.length; i++) if (t < segs[i].sceneEnd) return i;
  return segs.length - 1;
}

export function validateClock(clock, script, {allowProvisional = false} = {}) {
  if (!clock || !Array.isArray(clock.segments) || !clock.segments.length) throw new TypeError('clock.segments required');
  if (clock.provisional && !allowProvisional) throw new Error('final film cannot use a provisional clock');
  let prev = 0;
  clock.segments.forEach((s, i) => {
    if (s.id !== script.cues[i]?.id) throw new Error(`clock/script order mismatch at ${i}: ${s.id}`);
    if (!(s.start >= 0 && s.start <= s.end && s.end <= s.sceneEnd && s.sceneEnd <= clock.duration)) throw new Error(`bad times in ${s.id}`);
    if (Math.abs(s.start - prev) > 1e-9) throw new Error(`gap before ${s.id}`);
    if (s.lines.length !== script.cues[i].lines.length) throw new Error(`line count mismatch in ${s.id}`);
    for (const L of s.lines) if (!(L.start >= s.start - 1e-9 && L.end <= s.end + 1e-9 && L.start < L.end)) throw new Error(`bad line in ${s.id}`);
    prev = s.sceneEnd;
  });
  if (Math.abs(prev - clock.duration) > 1e-9) throw new Error('clock does not end at duration');
  return true;
}

const PAIR_OPS = ['pair', 'skip', 'ytest', 'gap', 'violation', 'allowed'];
const PHASE = {pair: 'pair', skip: 'ytest', ytest: 'ytest', gap: 'gap', violation: 'verdict', allowed: 'verdict'};
/** Trace index of the step `op` of pair a–b (under rule, default the first rule that has it), in a scene with optional moves. */
function stepOf(FX, scene, a, b, op, {moves = null, rule = null} = {}) {
  const r = check(layoutOf(FX[scene], moves));
  const i = r.trace.findIndex(s => PAIR_OPS.includes(s.op) && s.a === a && s.b === b && (op === 'end' ? ['skip', 'violation', 'allowed'].includes(s.op) : s.op === op || (op === 'ytest' && s.op === 'skip')) && (!rule || s.rule === rule));
  if (i < 0) throw new Error(`no step ${op} for ${a}–${b} in ${scene}`);
  return i;
}
const lastStep = (FX, scene, moves = null) => check(layoutOf(FX[scene], moves)).trace.length - 1;
/** Walk one pair through its phases as p goes 0..1: pair -> y test -> gap -> verdict. */
function pairWalk(FX, scene, a, b, p, opt = {}) {
  const ops = ['pair', 'ytest', 'gap', 'end'];
  const k = Math.min(3, Math.floor(clamp(p) * 4));
  try { return stepOf(FX, scene, a, b, ops[k], opt); } catch { return stepOf(FX, scene, a, b, 'end', opt); }
}
function layoutOf(base, moves) {
  if (!moves) return sceneLayout(base);
  const shapes = base.shapes.map(s => (moves[s.id] ? translate([s], moves[s.id][0], moves[s.id][1])[0] : s));
  return sceneLayout({...base, shapes});
}
const B = (scene, o = {}) => ({scene, ...o});

/** Build the cue-specific picture. `c` holds timing helpers for this cue. */
const CUES = {
  // ---------- concise ----------
  title() { return {board: B('hand', {}), panel: {kind: 'title'}}; },
  problem(FX, c) { return {board: B('hand', {selShape: c.li >= 1 ? 'A' : null}), panel: {kind: 'contract', reveal: c.li + 1}}; },
  terms(FX, c) {
    const op = c.li === 0 ? 'ytest' : 'gap';
    return {board: B('hand', {step: c.li === 2 ? stepOf(FX, 'hand', 'A', 'B', 'end') : stepOf(FX, 'hand', 'A', 'B', op)}), panel: {kind: 'terms', step: c.li}, intermediate: true};
  },
  code(FX, c) {
    const n = lastStep(FX, 'hand');
    const k = c.li === 0 ? Math.round(c.lp(0, 0.1, 0.8)) : c.li === 1 ? 2 + Math.floor(c.lp(1, 0.05, 0.85) * 3) : Math.min(n, stepOf(FX, 'hand', 'A', 'B', 'ytest') + Math.floor(c.lp(2, 0.05, 0.9) * 3));
    return {board: B('hand', {step: Math.min(n, k)}), panel: {kind: 'code'}, intermediate: k < n};
  },
  pair_ab(FX, c) {
    const k = c.li === 0 ? stepOf(FX, 'hand', 'A', 'B', 'pair') : c.li === 1 ? (c.lp(1, 0, 0.45) < 0.5 ? stepOf(FX, 'hand', 'A', 'B', 'ytest') : stepOf(FX, 'hand', 'A', 'B', 'gap')) : stepOf(FX, 'hand', 'A', 'B', 'end');
    return {board: B('hand', {step: k}), panel: {kind: 'pair', show: c.li}, intermediate: true};
  },
  pair_rest(FX, c) {
    const [a, b] = c.li === 0 ? ['A', 'C'] : ['B', 'C'];
    const k = pairWalk(FX, 'hand', a, b, c.lp(c.li, 0, 0.85) * 0.99 + (c.raw(c.li) > 0.85 ? 0.01 : 0));
    return {board: B('hand', {step: c.raw(c.li) > 0.6 ? stepOf(FX, 'hand', a, b, 'end') : k}), panel: {kind: 'pair', show: 2}, intermediate: true};
  },
  table(FX, c) { return {board: B('hand', {}), panel: {kind: 'exec', scene: 'hand', reveal: c.li + 1}}; },
  source(FX, c) {
    const k = c.li === 0 ? 2 : c.li === 1 ? [stepOf(FX, 'tiny', 'A', 'B', 'end'), stepOf(FX, 'tiny', 'A', 'D', 'end'), stepOf(FX, 'tiny', 'B', 'D', 'end')][Math.min(2, Math.floor(c.lp(1, 0.05, 0.9) * 3))] : lastStep(FX, 'tiny');
    return {board: B('tiny', {step: k}), panel: {kind: 'exec', scene: 'tiny', reveal: c.li === 2 ? 3 : 2, rules: true}, intermediate: k < lastStep(FX, 'tiny')};
  },
  skip(FX, c) {
    const pick = ['A', 'B', 'C'][Math.min(2, Math.floor(c.lp(1, 0, 0.9) * 3))];
    const k = c.li === 0 ? stepOf(FX, 'mix', 'B', 'E', 'pair') : stepOf(FX, 'mix', pick, 'E', 'end');
    return {board: B('mix', {step: k}), panel: {kind: 'pairs', scene: 'mix'}, intermediate: true};
  },
  proof(FX, c) { return {board: B('hand', {}), panel: {kind: 'notes', set: 'proof', reveal: c.li + 1}}; },
  complexity(FX, c) { return {board: B('big', {}), panel: {kind: 'complexity', reveal: c.li + 1}}; },
  counter(FX, c) {
    const sc = c.li === 0 ? (c.lp(0, 0, 0.5) < 0.5 ? 'equal' : 'ytouch') : c.li === 1 ? (c.lp(1, 0, 0.5) < 0.5 ? 'diagonal' : 'layers') : 'diagonal';
    const end = sc === 'layers' ? lastStep(FX, sc) : stepOf(FX, sc, 'A', 'B', 'end');
    return {board: B(sc, {step: end, euclid: sc === 'diagonal' && c.li === 2 ? {a: 'A', b: 'B'} : null}), panel: {kind: 'counter', scene: sc, step: c.li}, intermediate: sc !== 'layers'};
  },
  overlap(FX, c) {
    const sc = c.li === 0 ? 'overlap' : 'overlap0';
    return {board: B(sc, {step: stepOf(FX, sc, 'A', 'B', 'end'), showOverlap: c.li >= 1}), panel: {kind: 'overlap', scene: sc, step: c.li}, intermediate: true};
  },
  takeaway(FX, c) { return {board: B('hand', {}), panel: {kind: 'notes', set: 'summary', reveal: c.li + 1}}; },
  // ---------- advanced ----------
  equal(FX, c) { return {board: B('equal', {step: stepOf(FX, 'equal', 'A', 'B', c.li === 0 ? 'gap' : 'end'), wrong: c.li === 1 ? 'lessEqual' : null}), panel: {kind: 'wrongcmp', scene: 'equal', wrong: 'lessEqual', step: c.li}, intermediate: true}; },
  xtouch(FX, c) { return {board: B('xtouch', {step: stepOf(FX, 'xtouch', 'A', 'B', c.li === 0 ? 'end' : 'gap')}), panel: {kind: 'branch', scene: 'xtouch', step: c.li}, intermediate: true}; },
  ytouch(FX, c) { return {board: B('ytouch', {step: stepOf(FX, 'ytouch', 'A', 'B', 'end')}), panel: {kind: 'wrongcmp', scene: 'ytouch', wrong: 'touchY', step: c.li, ytest: true}, intermediate: true}; },
  diagonal(FX, c) { return {board: B('diagonal', {step: stepOf(FX, 'diagonal', 'A', 'B', 'end'), euclid: c.li >= 1 ? {a: 'A', b: 'B'} : null}), panel: {kind: 'limits', scene: 'diagonal', step: c.li}, intermediate: true}; },
  vertical(FX, c) { return {board: B('vertical', {step: stepOf(FX, 'vertical', 'A', 'B', 'end')}), panel: {kind: 'limits', scene: 'vertical', step: c.li}, intermediate: true}; },
  layers(FX, c) { return {board: B('layers', {}), panel: {kind: 'rules', scene: 'layers', step: c.li}}; },
  reversed(FX, c) {
    const k = c.li === 0 ? 2 : c.li === 1 ? Math.min(lastStep(FX, 'reversed'), Math.floor(c.lp(1, 0.05, 0.9) * (lastStep(FX, 'reversed') + 1))) : lastStep(FX, 'reversed');
    return {board: B('reversed', {step: k}), panel: {kind: 'pairs', scene: 'reversed', compare: 'hand'}, intermediate: k < lastStep(FX, 'reversed')};
  },
  multi(FX, c) { return {board: B('multi', {step: c.li === 0 ? 2 : lastStep(FX, 'multi')}), panel: {kind: 'rules', scene: 'multi', step: c.li}, intermediate: c.li === 0}; },
  overlap0(FX, c) { return {board: B('overlap0', {step: stepOf(FX, 'overlap0', 'A', 'B', 'end'), showOverlap: c.li >= 1}), panel: {kind: 'overlap', scene: 'overlap0', step: c.li + 1}, intermediate: true}; },
  audit(FX, c) { return {board: B('hand', {step: stepOf(FX, 'hand', 'A', 'B', c.li === 0 ? 'ytest' : 'gap')}), panel: {kind: 'audit', step: c.li}, intermediate: true}; },
  cost(FX, c) { return {board: B('big', {}), panel: {kind: 'cost', scene: 'big', step: c.li}}; },
  // ---------- popular-science film (cut to music) ----------
  layout_story(FX, c) { return {board: B('big', {labels: c.li >= 1}), panel: {kind: 'story', set: 'layout', reveal: c.li + 1}}; },
  bridge_story(FX, c) { return {board: B('xtouch', {step: c.raw(0) < 0.45 ? 2 : stepOf(FX, 'xtouch', 'A', 'B', 'end')}), panel: {kind: 'story', set: 'bridge', reveal: 1}, intermediate: true}; },
  rule_story(FX, c) { return {board: B('hand', {}), panel: {kind: 'story', set: 'rule', reveal: c.li + 1, rule: c.li >= 1}}; },
  title_story(FX, c) {
    const hits = c.hits.filter(h => h >= c.seg.start - 0.05 && h <= (c.sections.lock ?? c.seg.start + 2) + 0.05);
    const shown = hits.filter(h => h <= c.T).length;
    return {board: B('hand', {}), panel: {kind: 'title', shown: c.T >= (c.sections.lock ?? c.seg.start) + 0.8 ? 99 : shown}};
  },
  ruler_story(FX, c) { return {board: B('hand', {step: stepOf(FX, 'hand', 'A', 'B', 'gap'), centres: c.li >= 1}), panel: {kind: 'story', set: 'ruler', reveal: c.li + 1}, intermediate: true}; },
  first_story(FX, c) { return {board: B('hand', {step: pairWalk(FX, 'hand', 'A', 'B', c.lp(0, 0, 0.8))}), panel: {kind: 'story', set: 'first', reveal: 1}, intermediate: true}; },
  pairs_story(FX, c) {
    const [a, b] = c.li === 0 ? ['A', 'C'] : ['B', 'C'];
    return {board: B('hand', {step: c.li === 2 ? stepOf(FX, 'hand', 'B', 'C', 'end') : pairWalk(FX, 'hand', a, b, c.lp(c.li, 0, 0.8))}), panel: {kind: 'story', set: 'pairs', reveal: c.li + 1}, intermediate: true};
  },
  result_story(FX, c) { return {board: B('hand', {}), panel: {kind: 'exec', scene: 'hand', reveal: 3, story: true}}; },
  skip_story(FX, c) { return {board: B('mix', {step: c.li === 0 ? stepOf(FX, 'mix', 'B', 'E', 'pair') : stepOf(FX, 'mix', 'B', 'E', 'end')}), panel: {kind: 'story', set: 'skip', reveal: c.li + 1}, intermediate: true}; },
  diagonal_story(FX, c) { return {board: B('diagonal', {step: stepOf(FX, 'diagonal', 'A', 'B', 'end'), euclid: c.li >= 1 ? {a: 'A', b: 'B'} : null}), panel: {kind: 'story', set: 'diagonal', reveal: c.li + 1}, intermediate: true}; },
  equal_story(FX, c) { return {board: B('equal', {step: stepOf(FX, 'equal', 'A', 'B', 'end')}), panel: {kind: 'story', set: 'equal', reveal: 1}, intermediate: true}; },
  repair_story(FX, c) {
    const d = c.li === 0 ? Math.round(c.lp(0, 0.1, 0.8)) : 1;
    const moves = d ? {B: [1, 0]} : null;
    const k = c.li <= 1 ? (d ? stepOf(FX, 'repair', 'A', 'B', 'end', {moves}) : lastStep(FX, 'repair')) : c.li === 2 ? stepOf(FX, 'repair', 'B', 'C', 'end', {moves}) : lastStep(FX, 'repair', moves);
    return {board: B('repair', {moves, ghost: d ? ['B'] : null, step: k}), panel: {kind: 'story', set: 'repair', reveal: c.li + 1}, intermediate: k < lastStep(FX, 'repair', moves)};
  },
  fix_story(FX, c) {
    const d = c.li === 0 ? Math.round(c.lp(0, 0.1, 0.8)) : 1;
    const moves = {B: [1, 0], C: [d, 0]};
    return {board: B('repair', {moves, ghost: ['B', 'C']}), panel: {kind: 'story', set: 'fix', reveal: c.li + 1}, intermediate: c.li === 0 && d === 0};
  },
  next_story(FX, c) { return {board: B('hand', {}), panel: {kind: 'story', set: 'next', reveal: c.li + 1}}; },
  end_story(FX, c) { return {board: B('hand', {}), panel: {kind: 'end', credit: c.li >= 1}}; },
  // Lab walkthrough: recorded screenshots of the real page (scripts/record-walk.mjs), a cursor that travels between
  // the recorded pointer positions, and a click ring. Still a pure function of t and the recorded data.
  walk(FX, c) {
    const shots = c.walk?.shots?.[c.cue.id] ?? [];
    const u = clamp((c.T - c.seg.start) / Math.max(0.001, c.seg.sceneEnd - c.seg.start));
    let k = 0;
    shots.forEach((s, i) => { if (s.at <= u) k = i; });
    const cur = shots[k] ?? null, prev = shots[k - 1] ?? cur;
    const since = cur ? (c.T - (c.seg.start + cur.at * (c.seg.sceneEnd - c.seg.start))) : 0;
    const move = ease(since / 0.45);
    const cursor = cur && prev ? [prev.cursor[0] + (cur.cursor[0] - prev.cursor[0]) * move, prev.cursor[1] + (cur.cursor[1] - prev.cursor[1]) * move].map(v => +v.toFixed(2)) : null;
    const full = [0, 0, c.walk?.viewport?.w ?? 1440, c.walk?.viewport?.h ?? 810];
    const f0 = prev?.focus ?? full, f1 = cur?.focus ?? full;
    const focus = f0.map((v, i) => +(v + (f1[i] - v) * move).toFixed(2));
    const shown = cur && since < 0.45 && prev !== cur ? prev : cur;
    const click = cur?.click && since >= 0.45 && since < 0.95 ? +((since - 0.45) / 0.5).toFixed(3) : null;
    return {board: null, panel: {kind: 'walk', step: c.cue.id, n: Object.keys(c.walk?.shots ?? {}).length || 8}, walk: shown ? {img: shown.img, cursor, click, focus, viewport: c.walk.viewport} : null};
  },
};

/** stateAt(t, fixtures, script, clock): the complete semantic state at time t. */
export function stateAt(time, fixtures, script, clock, {walk = null} = {}) {
  if (!Number.isFinite(time)) throw new TypeError('A finite time is required.');
  const t = clamp(time, 0, clock.duration);
  const i = cueIndexAt(t, clock);
  const seg = clock.segments[i], cue = script.cues[i];
  if (!cue || cue.id !== seg.id) throw new Error(`Missing script cue for ${seg.id}`);
  const L = seg.lines;
  let li = 0;
  for (let k = 0; k < L.length; k++) if (L[k].start <= t) li = k;
  const raw = k => (k < li ? 1 : k > li ? 0 : clamp((t - L[k].start) / (L[k].end - L[k].start)));
  const lp = (k, a = 0, b = 1) => ease((raw(k) - a) / (b - a));
  const scene = cue.scene ?? cue.id;
  const build = CUES[scene];
  if (!build) throw new Error(`No picture for scene ${scene} (cue ${cue.id})`);
  const pic = build(fixtures, {li, raw, lp, T: t, seg, hits: clock.track?.hits ?? [], sections: clock.track?.sections ?? {}, cue, walk});
  const captionOn = t >= L[li].start && t < L[li].end && Boolean(cue.lines[li].zh || cue.lines[li].en);
  const board = pic.board ? resolveBoard(fixtures, pic.board) : null;
  return {
    time: t, duration: clock.duration, cueIndex: i, cueId: cue.id, chapter: cue.chapter, layout: cue.layout,
    lineIndex: li, lineProgress: raw(li), cueProgress: clamp((t - seg.start) / (seg.sceneEnd - seg.start)),
    caption: captionOn ? {zh: cue.lines[li].zh, en: cue.lines[li].en, id: `${cue.id}-${li + 1}`} : null,
    intermediate: Boolean(pic.intermediate),
    board, panel: pic.panel, report: board?.info ?? null, walk: pic.walk ?? null,
  };
}

/**
 * resolveBoard(fixtures, request) -> {view (for Board), info (computed numbers for the panel), request}.
 * Everything is recomputed here from the scene layout; nothing is stored in the films.
 */
export function resolveBoard(FX, req) {
  const base = FX[req.scene];
  if (!base) throw new Error(`unknown scene ${req.scene}`);
  const scene = clone(base);
  const before = clone(scene.shapes);
  const layout = layoutOf(scene, req.moves);
  scene.shapes = layout.shapes;
  const result = check(layout);
  const n = Math.max(0, result.trace.length - 1);
  const k = typeof req.step === 'number' ? Math.max(0, Math.min(n, req.step)) : n;
  const part = result.ok ? partialAt(result, k) : null;
  const st = part?.step;
  const inPair = st && PAIR_OPS.includes(st.op);
  const pair = inPair ? {a: st.a, b: st.b, rule: st.rule, limit: st.limit, phase: PHASE[st.op]} : null;
  const activeRule = part && !part.complete && st?.rule ? st.rule : null;
  const ruleLayer = activeRule ? layout.deck.find(r => r.id === activeRule)?.layer : null;
  const view = {
    scene, layer: ruleLayer, pair: part && !part.complete ? pair : null,
    violations: part ? part.violations : [], selShape: req.selShape ?? null, hidden: req.hidden ?? [], dims: req.dims ?? null,
    labels: req.labels !== false, showOverlap: Boolean(req.showOverlap), euclid: req.euclid ?? null, centres: req.centres ? {a: 'A', b: 'B'} : null,
    ghost: req.ghost ? before.filter(s => req.ghost.includes(s.id)) : [],
    partial: part && !part.complete ? {k: part.k, n: part.of} : null,
  };
  const info = {scene: req.scene, layout, ok: result.ok, violations: result.violations, pairs: result.pairs, rules: result.rules, trace: result.trace, k, n,
    partial: Boolean(part && !part.complete), step: st ?? null, counts: part?.counts ?? null, emitted: part?.violations ?? [], done: part?.pairs ?? [], wrong: req.wrong ?? null, moved: Boolean(req.moves)};
  return {...view, info, request: clone(req)};
}

/** What "Try this frame" hands to the lab: the actual layout, check step, selection and filter on screen. */
export function labHandoff(state) {
  const b = state.board;
  if (!b || !b.info?.ok || state.layout === 'title') return null;
  return {
    scene: b.info.scene, layout: clone(b.info.layout), step: b.info.partial ? b.info.k : null,
    selShape: b.selShape ?? null, hidden: clone(b.hidden ?? []),
    cueId: state.cueId, time: state.time, intermediate: state.intermediate,
  };
}

/** Frame index <-> time mapping used by both the renderer and the web player. */
export const frameTime = (frame, fps) => frame / fps;
export const frameAt = (seconds, fps) => Math.floor(seconds * fps + 1e-6);

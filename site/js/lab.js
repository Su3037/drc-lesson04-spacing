// Live spacing-check lab. Draws with the shared Board() and recomputes with domain.check() after every edit.
// State = one layout (view box, declared layers, rectangles, rule deck) + a check step (null = complete) + a layer
// filter + a camera. Every record, count and verdict shown is computed from that state; nothing is typed in.
import {Board, worldAt, escapeText as E, legendHtml, layerColor} from './board.js';
import {check, partialAt, nextPairEnd, ruleEnd, validateShapes, validateDeck, clone, fmtRect, width, height, recKey, spaceRules} from './domain.js';
import {PSEUDO} from './pseudo.js';

// Board size: the desktop board, or a taller, compact one in the mobile view (labels stay readable on a phone).
let W = 900, H = 600, COMPACT = false;
const sizeBoard = () => { const m = typeof document !== 'undefined' && document.documentElement.classList.contains('m'); W = m ? 560 : 900; H = m ? 470 : 600; COMPACT = m; };
export const LAB_SCENES = ['play', 'hand', 'mix', 'tiny', 'equal', 'xtouch', 'ytouch', 'diagonal', 'vertical', 'overlap', 'overlap0', 'layers', 'multi', 'reversed', 'single', 'emptyL', 'transfer', 'repair', 'big'];
const MAX_ROWS = 80;

const LT = {
  zh: {scene: '场景', show: '显示的层', shape: '选中的形状', none: '无', layer: '层', apply: '应用坐标', add: '添加矩形', remove: '删除选中',
    nudge: [['左移 1', -1, 0], ['右移 1', 1, 0], ['上移 1', 0, 1], ['下移 1', 0, -1]], grow: [['宽 −1', -1, 0], ['宽 +1', 1, 0], ['高 −1', 0, -1], ['高 +1', 0, 1]],
    stepPair: '单步：一对', stepRule: '单步：一条规则', all: '全部检查', restart: '从头', prevPair: '上一对', undo: '撤销', redo: '重做', reset: '重置场景', snap: '存快照', export: '导出 JSON',
    fit: '适配视图', zoomIn: '放大', zoomOut: '缩小', phone: '在手机上继续',
    rules: '规则（space）', ruleHead: ['规则', '层', '限值', ''], setLimit: '改限值', ruleChange: '改规则', other: n => `另有 ${n} 条非 space 规则（本课不检查）`,
    out: {shapes: '形状', rules: 'space 规则', pairs: '同层配对', compared: '量了间距', skipped: 'y 不重叠，跳过', viol: '违规'},
    partial: (k, n, v) => `检查到一半：第 ${k} / ${n} 步，已记录 ${v} 条违规。结论要等检查完。`, invalid: '输入无效：',
    err: {'shapes-not-list': '形状不是列表', 'too-many-shapes': '形状太多', 'not-a-shape': '第 {i} 项不是矩形', id: '第 {i} 项缺少 ID', 'id-chars': '{s} 的 ID 含不允许的字符', 'dup-id': '{s} 的 ID 重复', layer: '{s} 缺少层名', 'layer-chars': '{s} 的层名含不允许的字符', missing: '{s} 缺少 {f}', 'not-finite': '{s} 的 {f} 不是有限数', 'not-integer': '{s} 的 {f} 不是整数 DBU', 'too-large': '{s} 的 {f} 超出范围', 'zero-width': '{s} 宽度为 0', 'zero-height': '{s} 高度为 0', 'reversed-x': '{s} 的 x0 > x1', 'reversed-y': '{s} 的 y0 > y1',
      'deck-not-list': '规则表不是列表', 'too-many-rules': '规则太多', 'not-a-rule': '第 {i} 条不是规则', 'rule-id': '第 {i} 条规则缺少 ID', 'rule-id-chars': '规则 ID 含不允许的字符', 'dup-rule': '规则 {s} 重复', 'rule-type': '规则缺少类型', 'rule-layer': '规则 {s} 缺少层', 'limit-missing': '规则 {s} 缺少限值', 'limit-not-finite': '规则 {s} 的限值不是有限数', 'limit-not-integer': '规则 {s} 的限值不是整数', 'limit-negative': '规则 {s} 的限值为负'},
    pairHead: ['规则', 'a', 'b', 'y 重叠？', 'gap', '限值', '结论'], violHead: ['规则', '层', '左', '右', 'gap', '限值'], traceHead: ['#', '行', '操作', '内容'],
    verdict: {skip: '跳过', allowed: '允许', violation: '违规'}, yes: '是', no: '否',
    ops: {validate: '检查输入', init: '建空列表', rule: '取一条规则', filter: '取本层形状', pair: '取一对', skip: 'y 不重叠，跳过', ytest: 'y 重叠', gap: '量间距', violation: '记一条违规', allowed: '允许', done: '完成'},
    why: {start: '改一个形状或一条规则，这里会说明违规列表为什么变了。', move: (s, dx, dy) => `${s} 平移了 (${dx}, ${dy})。`, resize: (s, a, b) => `${s} 从 ${a} 改成 ${b}。`, layer: (s, a, b) => `${s} 的层从 ${a} 改成 ${b}。`, add: s => `添加了 ${s}。`, remove: s => `删除了 ${s}。`,
      limit: (r, a, b) => `这是改规则，不是修几何：${r} 的限值 ${a} → ${b}。`, gone: k => `消失：${k}。`, added: k => `新增：${k}。`, changed: (k, a, b) => `${k} 的 gap ${a} → ${b}。`, same: n => `违规列表没变（${n} 条）。`, count: (a, b) => `违规 ${a} → ${b} 条。`, filter: (L, on) => `${on ? '显示' : '隐藏'} ${L}：只改变画面，检查结果不变。`},
    snapTitle: '快照对比（之前 → 现在）', snapNone: '还没有快照。按“存快照”记住当前状态，再改形状或规则。', snapHead: ['', '快照', '现在'], snapRows: {viol: '违规条数', list: '违规', changed: '变了的形状', rules: '变了的规则'},
    fromFilm: (cue, t, partial) => `来自影片 ${cue}（${t}）的画面${partial ? '，检查到一半，保持部分状态' : ''}。`, fromLink: '来自链接里的状态，已在本机重新计算。', back: '回到影片', challenge: t => `挑战：${t}。`, locked: '这个挑战不允许改这一项。',
    keys: '点矩形选中；拖动、方向键或下面的按钮按整数 DBU 移动；Shift + 方向键改宽高。放大后拖空白处平移。点配对表的一行可以在图上看这一对。', undone: '已撤销。', resetDone: '已重置。', snapSaved: '已保存快照。', rejected: '没有应用：', moreRows: n => `（还有 ${n} 行未列出）`, bad: '无效', emptyV: '没有违规（在这个参考模型里）。', selPair: '选中的配对'},
  en: {scene: 'Scene', show: 'Layers shown', shape: 'Selected shape', none: 'none', layer: 'layer', apply: 'Apply bounds', add: 'Add rectangle', remove: 'Remove selected',
    nudge: [['Left 1', -1, 0], ['Right 1', 1, 0], ['Up 1', 0, 1], ['Down 1', 0, -1]], grow: [['W −1', -1, 0], ['W +1', 1, 0], ['H −1', 0, -1], ['H +1', 0, 1]],
    stepPair: 'Step: one pair', stepRule: 'Step: one rule', all: 'Check all', restart: 'Restart', prevPair: 'Previous pair', undo: 'Undo', redo: 'Redo', reset: 'Reset scene', snap: 'Snapshot', export: 'Export JSON',
    fit: 'Fit view', zoomIn: 'Zoom in', zoomOut: 'Zoom out', phone: 'Continue on phone',
    rules: 'Rules (space)', ruleHead: ['rule', 'layer', 'limit', ''], setLimit: 'Set limit', ruleChange: 'rule change', other: n => `${n} other non-space rule${n === 1 ? '' : 's'} (not checked here)`,
    out: {shapes: 'shapes', rules: 'space rules', pairs: 'same-layer pairs', compared: 'gap measured', skipped: 'skipped (no y overlap)', viol: 'violations'},
    partial: (k, n, v) => `Half-way through the check: step ${k} of ${n}, ${v} violation${v === 1 ? '' : 's'} so far. The verdict waits until it is complete.`, invalid: 'Invalid input: ',
    err: {'shapes-not-list': 'shapes is not a list', 'too-many-shapes': 'too many shapes', 'not-a-shape': 'item {i} is not a rectangle', id: 'item {i} has no id', 'id-chars': 'id {s} has characters that are not allowed', 'dup-id': 'id {s} is used twice', layer: '{s} has no layer', 'layer-chars': 'layer of {s} has characters that are not allowed', missing: '{s} has no {f}', 'not-finite': '{f} of {s} is not a finite number', 'not-integer': '{f} of {s} is not an integer DBU', 'too-large': '{f} of {s} is out of range', 'zero-width': '{s} has zero width', 'zero-height': '{s} has zero height', 'reversed-x': '{s} has x0 > x1', 'reversed-y': '{s} has y0 > y1',
      'deck-not-list': 'deck is not a list', 'too-many-rules': 'too many rules', 'not-a-rule': 'rule {i} is not a rule', 'rule-id': 'rule {i} has no id', 'rule-id-chars': 'a rule id has characters that are not allowed', 'dup-rule': 'rule {s} is used twice', 'rule-type': 'a rule has no type', 'rule-layer': 'rule {s} has no layer', 'limit-missing': 'rule {s} has no limit', 'limit-not-finite': 'limit of {s} is not finite', 'limit-not-integer': 'limit of {s} is not an integer', 'limit-negative': 'limit of {s} is negative'},
    pairHead: ['rule', 'a', 'b', 'y overlap?', 'gap', 'limit', 'verdict'], violHead: ['rule', 'layer', 'left', 'right', 'gap', 'limit'], traceHead: ['#', 'line', 'operation', 'detail'],
    verdict: {skip: 'skip', allowed: 'allowed', violation: 'violation'}, yes: 'yes', no: 'no',
    ops: {validate: 'validate', init: 'empty list', rule: 'next rule', filter: 'shapes on the layer', pair: 'next pair', skip: 'no y overlap: skip', ytest: 'y overlap', gap: 'measure gap', violation: 'record a violation', allowed: 'allowed', done: 'done'},
    why: {start: 'Change a shape or a rule and this note explains why the violation list changed.', move: (s, dx, dy) => `${s} was translated by (${dx}, ${dy}).`, resize: (s, a, b) => `${s} changed from ${a} to ${b}.`, layer: (s, a, b) => `${s} moved from layer ${a} to ${b}.`, add: s => `Added ${s}.`, remove: s => `Removed ${s}.`,
      limit: (r, a, b) => `This is a rule change, not a geometry fix: limit of ${r} ${a} → ${b}.`, gone: k => `Gone: ${k}.`, added: k => `New: ${k}.`, changed: (k, a, b) => `${k}: gap ${a} → ${b}.`, same: n => `The violation list did not change (${n}).`, count: (a, b) => `Violations ${a} → ${b}.`, filter: (L, on) => `${on ? 'Showing' : 'Hiding'} ${L}: only the picture changes; the check result does not.`},
    snapTitle: 'Snapshot comparison (before → now)', snapNone: 'No snapshot yet. Press Snapshot to remember this state, then change a shape or a rule.', snapHead: ['', 'snapshot', 'now'], snapRows: {viol: 'violations', list: 'records', changed: 'shapes that changed', rules: 'rules that changed'},
    fromFilm: (cue, t, partial) => `Frame from film cue ${cue} (${t})${partial ? ', half-way through the check: kept as a partial state' : ''}.`, fromLink: 'State from a link, recomputed on this device.', back: 'Back to the film', challenge: t => `Challenge: ${t}.`, locked: 'This challenge does not allow changing that.',
    keys: 'Tap a rectangle to select it; drag, use the arrow keys or the buttons below to move it by whole DBU; Shift + arrows resizes. When zoomed, drag empty space to pan. Tap a row of the pair table to see that pair on the board.', undone: 'Undone.', resetDone: 'Reset.', snapSaved: 'Snapshot saved.', rejected: 'Not applied: ', moreRows: n => `(${n} more rows not listed)`, bad: 'invalid', emptyV: 'No violations in this reference model.', selPair: 'Selected pair'},
};
export const LAB_TEXT = LT;

export function errText(T, e) {
  return (T.err[e.code] ?? e.code).replace('{i}', e.index ?? '?').replace('{s}', e.shape ?? e.rule ?? `#${e.index}`).replace('{f}', e.field ?? '');
}
const recLabel = v => `${v.rule_id} ${v.shapes[0]}–${v.shapes[1]}`;

/** Explain how the violation list changed between two computed results (shared by the lab, the phone bench and tests). */
export function explainDiff(T, b, a) {
  if (!a.ok || !b.ok) return '';
  const B = new Map(b.violations.map(v => [recKey(v), v])), A = new Map(a.violations.map(v => [recKey(v), v]));
  const out = [];
  for (const [k, v] of B) if (!A.has(k)) out.push(T.why.gone(recLabel(v)));
  for (const [k, v] of A) if (!B.has(k)) out.push(T.why.added(`${recLabel(v)} (gap ${v.value} < ${v.limit})`));
  for (const [k, v] of A) if (B.has(k) && B.get(k).value !== v.value) out.push(T.why.changed(recLabel(v), B.get(k).value, v.value));
  out.push(b.violations.length === a.violations.length && out.length === 0 ? T.why.same(a.violations.length) : T.why.count(b.violations.length, a.violations.length));
  return out.join(' ');
}

export function createLab(root, {fixtures, text, lang = 'zh', onChange = () => {}, onPhone = null}) {
  const T = LT[lang];
  const fromScene = id => { const s = fixtures[id]; return {scene: id, chip: clone(s.chip), layers: clone(s.layers), shapes: clone(s.shapes), deck: clone(s.deck), step: null, hidden: []}; };
  let st = fromScene('play');
  let ui = {selShape: 'A', selPair: null, message: '', banner: '', snapshot: null, challenge: null, returnTo: null, why: null, camera: null};
  const undo = [], redo = [];
  let spec = null;

  root.innerHTML = `
  <div class="lab-controls">
    <label>${E(T.scene)} <select data-k="scene">${LAB_SCENES.map(id => `<option value="${id}">${E(fixtures[id].title[lang])}</option>`).join('')}</select></label>
    <fieldset class="mode" data-k="filter"><legend>${E(T.show)}</legend></fieldset>
    <span class="lab-zoom"><button type="button" class="btn small" data-a="zoomOut" aria-label="${E(T.zoomOut)}">−</button><button type="button" class="btn small" data-a="fit">${E(T.fit)}</button><button type="button" class="btn small" data-a="zoomIn" aria-label="${E(T.zoomIn)}">+</button></span>
    ${onPhone ? `<button type="button" class="btn small" data-a="phone">${E(T.phone)}</button>` : ''}
  </div>
  <div class="lab-banner" data-k="banner" hidden></div>
  <div class="lab-main">
    <div class="lab-board"><div data-k="board" class="zboard"></div><div data-k="legend"></div><p class="small muted">${E(T.keys)}</p>
      <div class="lab-row lab-steps"><button type="button" data-a="restart">${E(T.restart)}</button><button type="button" data-a="prevPair">${E(T.prevPair)}</button><button type="button" class="primary" data-a="stepPair">${E(T.stepPair)}</button><button type="button" data-a="stepRule">${E(T.stepRule)}</button><button type="button" data-a="all">${E(T.all)}</button></div>
      <p data-k="steplog" class="scanlog" aria-live="polite"></p>
      <pre class="code lab-code" data-k="code"></pre>
      <div class="table-wrap"><table class="contrib trace" data-k="trace"></table></div>
    </div>
    <div class="lab-side">
      <div class="lab-total" data-k="total"></div>
      <div class="shape-edit" data-k="edit"></div>
      <div class="lab-row"><button type="button" data-a="add">${E(T.add)}</button><button type="button" data-a="remove">${E(T.remove)}</button></div>
      <div class="rule-edit" data-k="rules"></div>
      <div class="lab-row"><button type="button" data-a="undo">${E(T.undo)}</button><button type="button" data-a="redo">${E(T.redo)}</button><button type="button" data-a="reset">${E(T.reset)}</button>
        <button type="button" data-a="snap">${E(T.snap)}</button><button type="button" data-a="export">${E(T.export)}</button></div>
      <p class="lab-status" data-k="status" aria-live="polite"></p>
      <div class="lab-why" data-k="why" aria-live="polite"></div>
      <div class="table-wrap"><table class="contrib viols" data-k="viols"></table></div>
      <p class="small" data-k="pairinfo"></p>
      <div class="table-wrap rec-wrap"><table class="contrib recs" data-k="pairs"></table></div>
      <div class="lab-snap" data-k="snapout"></div>
    </div>
  </div>`;
  const $ = k => root.querySelector(`[data-k="${k}"]`);
  const boardEl = $('board');
  const layout = s => ({units: 'DBU', chip: s.chip, layers: s.layers, shapes: s.shapes, deck: s.deck});
  const scene = s => ({...fixtures[s.scene], chip: s.chip, layers: s.layers, shapes: s.shapes, deck: s.deck});
  function compute(s) {
    const r = check(layout(s));
    if (!r.ok) return {r, part: null};
    const part = partialAt(r, s.step === null ? Infinity : s.step);
    return {r, part};
  }
  const layersOf = s => [...new Set([...(s.layers ?? []), ...s.shapes.map(x => x.layer), ...spaceRules(s.deck).map(r => r.layer)])];

  function explain(before, after, lead) {
    return [lead, explainDiff(T, compute(before).r, compute(after).r)].filter(Boolean).join(' ');
  }
  function commit(next, message = '') {
    undo.push(clone(st)); if (undo.length > 200) undo.shift();
    redo.length = 0;
    st = next; ui.message = message;
    if (ui.selShape && !st.shapes.some(s => s.id === ui.selShape)) ui.selShape = null;
    render();
  }
  const locked = what => spec?.lock?.includes(what);
  const op = k => { if (ui.challenge) ui.challenge.ops[k] = (ui.challenge.ops[k] ?? 0) + 1; };
  const refuse = () => { ui.message = T.locked; render(); return false; };

  /** Try an edit of one shape; reject invalid geometry with an explanation instead of committing it. */
  function editShape(id, f, lead, kind) {
    const i = st.shapes.findIndex(s => s.id === id);
    if (i < 0) return false;
    const s1 = f(clone(st.shapes[i]));
    const shapes = st.shapes.map((s, j) => (j === i ? s1 : s));
    const v = validateShapes(shapes);
    if (!v.ok) { ui.message = T.rejected + v.errors.map(e => errText(T, e)).join(' · '); render(); return false; }
    const next = {...st, shapes, step: null};
    ui.why = explain(st, next, lead);
    op(kind);
    commit(next);
    return true;
  }
  const moveShape = (id, dx, dy) => (locked('move') ? refuse() : editShape(id, s => ({...s, x0: s.x0 + dx, x1: s.x1 + dx, y0: s.y0 + dy, y1: s.y1 + dy}), T.why.move(id, dx, dy), 'move'));
  const resizeShape = (id, dw, dh) => { if (locked('resize')) return refuse(); const s = st.shapes.find(x => x.id === id); if (!s) return false; return editShape(id, x => ({...x, x1: x.x1 + dw, y1: x.y1 + dh}), T.why.resize(id, fmtRect(s), fmtRect({...s, x1: s.x1 + dw, y1: s.y1 + dh})), 'resize'); };
  const setBounds = (id, b) => {
    const s = st.shapes.find(x => x.id === id); if (!s) return false;
    const sized = (b.x1 - b.x0) !== width(s) || (b.y1 - b.y0) !== height(s);
    if ((sized && locked('resize')) || (!sized && locked('move'))) return refuse();
    return editShape(id, x => ({...x, ...b}), T.why.resize(id, fmtRect(s), fmtRect({...s, ...b})), sized ? 'resize' : 'move');
  };
  const setLayer = (id, L) => { if (locked('layer')) return refuse(); const s = st.shapes.find(x => x.id === id); if (!s || s.layer === L) return false; return editShape(id, x => ({...x, layer: L}), T.why.layer(id, s.layer, L), 'layer'); };
  function setLimit(ruleId, limit) {
    if (locked('rule')) return refuse();
    const i = st.deck.findIndex(r => r.id === ruleId);
    if (i < 0) return false;
    const deck = st.deck.map((r, j) => (j === i ? {...r, limit} : r));
    const v = validateDeck(deck);
    if (!v.ok) { ui.message = T.rejected + v.errors.map(e => errText(T, e)).join(' · '); render(); return false; }
    if (st.deck[i].limit === limit) return false;
    const next = {...st, deck, step: null};
    ui.why = explain(st, next, T.why.limit(ruleId, st.deck[i].limit, limit));
    op('rule');
    commit(next);
    return true;
  }
  function addShape(r = null) {
    if (locked('add')) return refuse();
    let n = 1; while (st.shapes.some(s => s.id === `N${n}`)) n++;
    const c = st.chip;
    const L = spaceRules(st.deck)[0]?.layer ?? st.layers?.[0] ?? 'M1';
    const s = r ?? {id: `N${n}`, layer: L, x0: c.x0 + 1, y0: c.y1 - 3, x1: c.x0 + 3, y1: c.y1 - 1};
    const shapes = [...st.shapes, s];
    const v = validateShapes(shapes);
    if (!v.ok) { ui.message = T.rejected + v.errors.map(e => errText(T, e)).join(' · '); render(); return false; }
    const next = {...st, shapes, step: null};
    ui.why = explain(st, next, T.why.add(s.id)); ui.selShape = s.id; op('add'); commit(next); return true;
  }
  function removeShape(id) {
    if (locked('remove')) return refuse();
    if (!st.shapes.some(s => s.id === id)) return false;
    const next = {...st, shapes: st.shapes.filter(s => s.id !== id), step: null};
    ui.why = explain(st, next, T.why.remove(id)); op('remove'); commit(next); return true;
  }
  function setHidden(L, hide) {
    const hidden = hide ? [...new Set([...st.hidden, L])] : st.hidden.filter(x => x !== L);
    ui.why = T.why.filter(L, !hide); commit({...st, hidden});
  }

  function boardView(r, part) {
    const sc = scene(st);
    const st0 = part && !part.complete ? part.step : null;
    const inPair = st0 && ['pair', 'skip', 'ytest', 'gap', 'violation', 'allowed'].includes(st0.op);
    const phase = {pair: 'pair', skip: 'ytest', ytest: 'ytest', gap: 'gap', violation: 'verdict', allowed: 'verdict'};
    let pair = inPair ? {a: st0.a, b: st0.b, rule: st0.rule, limit: st0.limit, phase: phase[st0.op]} : null;
    if (!pair && ui.selPair && r.ok) {
      const p = r.pairs.find(x => `${x.rule}|${x.a}|${x.b}` === ui.selPair);
      if (p) pair = {a: p.a, b: p.b, rule: p.rule, limit: p.limit, phase: p.verdict === 'skip' ? 'ytest' : 'verdict'};
    }
    const ruleLayer = pair ? st.deck.find(x => x.id === pair.rule)?.layer : (st0?.layer ?? null);
    return {scene: sc, layer: ruleLayer, pair, violations: part ? part.violations : [], selShape: ui.selShape, hidden: st.hidden, camera: ui.camera,
      partial: part && !part.complete ? {k: part.k, n: part.of} : null, invalid: !r.ok};
  }

  function render() {
    sizeBoard();
    const {r, part} = compute(st);
    const all = layersOf(st);
    const focused = document.activeElement && boardEl.contains(document.activeElement) ? document.activeElement.dataset?.shape : null;
    boardEl.innerHTML = Board(boardView(r, part), {width: W, height: H, compact: COMPACT, id: 'lab-board-svg', lang, pickable: true});
    boardEl.classList.toggle('zoomed', Boolean(ui.camera));
    if (focused) boardEl.querySelector(`[data-shape="${CSS.escape(focused)}"]`)?.focus({preventScroll: true});
    $('legend').innerHTML = legendHtml(lang, all);
    $('scene').value = st.scene;
    $('filter').innerHTML = `<legend>${E(T.show)}</legend>${all.map(L => `<label><input type="checkbox" data-layer="${E(L)}"${st.hidden.includes(L) ? '' : ' checked'}> <i class="swatch" style="--c:${layerColor(L)}"></i>${E(L)}</label>`).join('')}`;
    // totals
    if (!r.ok) {
      $('total').innerHTML = `<span>${E(T.invalid)}</span><b class="bad small">${E(r.errors.map(e => errText(T, e)).join(' · '))}</b>`;
    } else {
      const done = part.complete, c = part.counts, star = done ? '' : '*';
      const P = r.rules.reduce((a, x) => a + x.pairs, 0);
      $('total').innerHTML = `<span>${E(T.out.shapes)}</span><b>${st.shapes.length}</b><span>${E(T.out.rules)}</span><b>${r.rules.length}</b>
        <span>${E(T.out.pairs)}</span><b>${done ? P : `${c.pairs} / ${P}${star}`}</b><span>${E(T.out.compared)}</span><b>${c.compared}${star}</b>
        <span>${E(T.out.skipped)}</span><b>${c.skipped}${star}</b><span>${E(T.out.viol)}</span><b class="${c.violations ? 'bad' : 'okv'}">${c.violations}${star}</b>`;
    }
    // selected shape editor
    const sel = st.shapes.find(s => s.id === ui.selShape);
    if (sel) {
      $('edit').innerHTML = `<h4>${E(T.shape)}: ${E(sel.id)} <small class="muted">${E(fmtRect(sel))} · w ${width(sel)} · h ${height(sel)}</small></h4>
        <div class="lab-row"><label>${E(T.layer)} <select data-k="sellayer">${[...new Set([...all, 'M1', 'M2', 'VIA'])].map(L => `<option${L === sel.layer ? ' selected' : ''}>${E(L)}</option>`).join('')}</select></label>
        ${['x0', 'y0', 'x1', 'y1'].map(k => `<label>${k} <input data-b="${k}" type="number" step="1" inputmode="numeric" value="${sel[k]}" style="width:4.4em"></label>`).join('')}<button type="button" class="btn small" data-a="apply">${E(T.apply)}</button></div>
        <div class="lab-row nudges">${T.nudge.map(([l, dx, dy]) => `<button type="button" class="btn small" data-mv="${dx},${dy}">${E(l)}</button>`).join('')}</div>
        <div class="lab-row nudges">${T.grow.map(([l, dw, dh]) => `<button type="button" class="btn small" data-rs="${dw},${dh}">${E(l)}</button>`).join('')}</div>`;
    } else $('edit').innerHTML = `<p class="small muted">${E(T.shape)}: ${E(T.none)}</p>`;
    // rules editor (space rules only; other rule types are listed as context)
    const sr = spaceRules(st.deck), others = st.deck.length - sr.length;
    $('rules').innerHTML = `<h4>${E(T.rules)} <small class="muted">${E(T.ruleChange)}</small></h4><div class="table-wrap"><table class="contrib"><thead><tr>${T.ruleHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${sr.map(x => `<tr><th scope="row"><code>${E(x.id)}</code></th><td><i class="swatch" style="--c:${layerColor(x.layer)}"></i>${E(x.layer)}</td><td><input type="number" min="0" step="1" inputmode="numeric" data-limit="${E(x.id)}" value="${x.limit}" style="width:4em"></td><td><button type="button" class="btn small" data-setlimit="${E(x.id)}">${E(T.setLimit)}</button></td></tr>`).join('') || `<tr><td colspan="4">${E(T.none)}</td></tr>`}</tbody></table></div>${others ? `<p class="small muted">${E(T.other(others))}</p>` : ''}`;
    // stepper + pseudocode + trace
    const stepNow = r.ok ? (part.complete ? r.trace[r.trace.length - 1] : part.step) : null;
    $('steplog').textContent = r.ok && !part.complete ? T.partial(part.k, part.of, part.counts.violations) : '';
    $('code').innerHTML = PSEUDO[lang].map((line, i) => `<div class="${stepNow?.line === i + 1 ? 'hl' : ''}"><i>${i + 1}</i>${E(line)}</div>`).join('');
    if (r.ok) {
      const upto = part.complete ? r.trace.length : part.k + 1;
      const from = Math.max(0, upto - 10);
      const det = x => {
        if (['pair', 'skip', 'ytest'].includes(x.op)) return `${x.rule}: ${x.a} y[${x.ay}] · ${x.b} y[${x.by}]`;
        if (x.op === 'gap') return `${x.a}–${x.b}: gap ${x.gap}`;
        if (x.op === 'violation') return `${x.rec.shapes.join('–')}: ${x.gap} < ${x.limit}`;
        if (x.op === 'allowed') return `${x.a}–${x.b}: ${x.gap} ≥ ${x.limit}`;
        if (x.op === 'rule') return `${x.rule} · ${x.layer} · limit ${x.limit}`;
        if (x.op === 'filter') return `${x.layer}: ${x.ids.join(', ') || '∅'}`;
        if (x.op === 'done') return `${x.count}`;
        if (x.op === 'validate') return `n = ${x.n}, rules = ${x.rules}`;
        return '';
      };
      $('trace').innerHTML = `<thead><tr>${T.traceHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${r.trace.slice(from, upto).map((x, j) => `<tr class="${from + j === upto - 1 ? 'sel' : ''}"><td>${from + j}</td><td>${x.line}</td><td>${E(T.ops[x.op])}</td><td>${E(det(x))}</td></tr>`).join('')}</tbody>`;
      const V = part.violations;
      $('viols').innerHTML = `<caption>${E(T.out.viol)}${part.complete ? '' : '*'}</caption><thead><tr>${T.violHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${V.map(v => `<tr><td><code>${E(v.rule_id)}</code></td><td>${E(v.layer)}</td><td>${E(v.shapes[0])}</td><td>${E(v.shapes[1])}</td><td><b class="bad">${v.value}</b></td><td>${v.limit}</td></tr>`).join('') || `<tr><td colspan="6" class="okv">${E(part.complete ? T.emptyV : T.none)}</td></tr>`}</tbody>`;
      const P = part.pairs, cur = part.current;
      const sp = r.pairs.find(x => `${x.rule}|${x.a}|${x.b}` === ui.selPair);
      $('pairinfo').innerHTML = sp ? `${E(T.selPair)}: <b>${E(sp.a)}–${E(sp.b)}</b> · ${E(sp.rule)} · y ${sp.yOverlap ? E(T.yes) : E(T.no)}${sp.gap === null ? '' : ` · gap ${sp.gap} ${sp.verdict === 'violation' ? '<' : '≥'} ${sp.limit}`} · ${E(T.verdict[sp.verdict])}` : '';
      $('pairs').innerHTML = `<thead><tr>${T.pairHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${P.slice(0, MAX_ROWS).map(p => { const key = `${p.rule}|${p.a}|${p.b}`; return `<tr data-pair="${E(key)}" tabindex="0" class="${p.verdict === 'skip' ? 'dim' : ''}${key === ui.selPair ? ' sel' : ''}"><td><code>${E(p.rule)}</code></td><td>${E(p.a)}</td><td>${E(p.b)}</td><td>${p.yOverlap ? E(T.yes) : E(T.no)}</td><td>${p.gap === null ? '—' : p.gap}</td><td>${p.limit}</td><td class="${p.verdict === 'violation' ? 'bad' : p.verdict === 'allowed' ? 'okv' : 'muted'}">${E(T.verdict[p.verdict])}</td></tr>`; }).join('')}${cur ? `<tr class="sel"><td><code>${E(cur.rule)}</code></td><td>${E(cur.a)}</td><td>${E(cur.b)}</td><td colspan="4">…</td></tr>` : ''}${P.length > MAX_ROWS ? `<tr><td colspan="7">${E(T.moreRows(P.length - MAX_ROWS))}</td></tr>` : ''}</tbody>`;
    } else { $('trace').innerHTML = ''; $('viols').innerHTML = ''; $('pairs').innerHTML = ''; $('pairinfo').textContent = ''; }
    $('status').textContent = ui.message;
    $('why').innerHTML = `<p>${E(ui.why ?? T.why.start)}</p>`;
    if (ui.snapshot) {
      const b = compute(ui.snapshot).r;
      const f = x => (x.ok ? x.violations.length : T.bad), lst = x => (x.ok ? x.violations.map(recLabel).join(', ') || '∅' : T.bad);
      const changed = st.shapes.filter(s => { const o = ui.snapshot.shapes.find(x => x.id === s.id); return !o || o.layer !== s.layer || o.x0 !== s.x0 || o.y0 !== s.y0 || o.x1 !== s.x1 || o.y1 !== s.y1; }).map(s => s.id);
      const gone = ui.snapshot.shapes.filter(s => !st.shapes.some(x => x.id === s.id)).map(s => `−${s.id}`);
      const rch = st.deck.filter(x => { const o = ui.snapshot.deck.find(y => y.id === x.id); return !o || o.limit !== x.limit; }).map(x => `${x.id} → ${x.limit}`);
      const R = T.snapRows;
      $('snapout').innerHTML = `<h4>${E(T.snapTitle)}</h4><table class="contrib"><thead><tr>${T.snapHead.map(h => `<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">${E(R.viol)}</th><td>${E(f(b))}</td><td>${E(f(r))}</td></tr><tr><th scope="row">${E(R.list)}</th><td class="small">${E(lst(b))}</td><td class="small">${E(lst(r))}</td></tr>
        <tr><th scope="row">${E(R.changed)}</th><td colspan="2">${E([...changed, ...gone].join(', ') || T.none)}</td></tr><tr><th scope="row">${E(R.rules)}</th><td colspan="2">${E(rch.join(', ') || T.none)}</td></tr></tbody></table>`;
    } else $('snapout').innerHTML = `<p class="small muted">${E(T.snapNone)}</p>`;
    $('banner').hidden = !ui.banner; $('banner').innerHTML = ui.banner;
    onChange(api);
  }

  // pointer: tap selects a shape, dragging a shape moves it by whole DBU; dragging empty space pans when zoomed
  let drag = null;
  const toLocal = ev => { const svg = boardEl.querySelector('svg'); const b = svg.getBoundingClientRect(); return [(ev.clientX - b.left) * W / b.width, (ev.clientY - b.top) * H / b.height]; };
  const viewNow = () => ({scene: scene(st), partial: null, hidden: st.hidden, camera: ui.camera});
  const optsNow = () => ({width: W, height: H, compact: COMPACT});
  boardEl.addEventListener('pointerdown', ev => {
    const s = ev.target.closest('[data-shape]');
    const w = worldAt(viewNow(), optsNow(), ...toLocal(ev));
    if (!s) {
      if (ui.camera) { drag = {pan: true, start: w, cam: {...ui.camera}}; boardEl.setPointerCapture?.(ev.pointerId); ev.preventDefault(); }
      return;
    }
    ui.selShape = s.dataset.shape; ui.selPair = null;
    drag = {id: s.dataset.shape, start: w, dx: 0, dy: 0, orig: clone(st.shapes.find(x => x.id === s.dataset.shape))};
    boardEl.setPointerCapture?.(ev.pointerId); ev.preventDefault();
    render();
  });
  boardEl.addEventListener('pointermove', ev => {
    if (!drag) return;
    if (drag.pan) {
      const w = worldAt({...viewNow(), camera: drag.cam}, optsNow(), ...toLocal(ev));
      ui.camera = {...drag.cam, cx: drag.cam.cx - (w.x - drag.start.x), cy: drag.cam.cy - (w.y - drag.start.y)};
      boardEl.innerHTML = Board(boardView(compute(st).r, compute(st).part), {...optsNow(), id: 'lab-board-svg', lang, pickable: true});
      return;
    }
    const w = worldAt(viewNow(), optsNow(), ...toLocal(ev));
    const dx = Math.round(w.x - drag.start.x), dy = Math.round(w.y - drag.start.y);
    if (dx === drag.dx && dy === drag.dy) return;
    drag.dx = dx; drag.dy = dy;
    const o = drag.orig;
    const shapes = st.shapes.map(x => (x.id === drag.id ? {...o, x0: o.x0 + dx, x1: o.x1 + dx, y0: o.y0 + dy, y1: o.y1 + dy} : x));
    const r = check({...layout(st), shapes}, {trace: false});
    boardEl.innerHTML = Board({scene: {...scene(st), shapes}, violations: r.ok ? r.violations : [], selShape: drag.id, hidden: st.hidden, camera: ui.camera, ghost: [o]}, {...optsNow(), id: 'lab-board-svg', lang, pickable: true});
  });
  const endDrag = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.pan) { render(); return; }
    if (d.dx || d.dy) moveShape(d.id, d.dx, d.dy); else render();
  };
  boardEl.addEventListener('pointerup', endDrag); boardEl.addEventListener('pointercancel', endDrag);
  boardEl.addEventListener('keydown', ev => {
    const p = ev.target.closest('[data-shape]');
    if (!p) return;
    const d = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[ev.key];
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ui.selShape = p.dataset.shape; render(); return; }
    if (!d) return;
    ev.preventDefault();
    ui.selShape = p.dataset.shape;
    if (ev.shiftKey) resizeShape(p.dataset.shape, d[0], d[1]); else moveShape(p.dataset.shape, d[0], d[1]);
  });

  function zoom(f) {
    const c = st.chip;
    if (f === 0) { ui.camera = null; render(); return; }
    const z = Math.max(1, Math.min(8, (ui.camera?.zoom ?? 1) * f));
    if (z <= 1.001) { ui.camera = null; render(); return; }
    const s = st.shapes.find(x => x.id === ui.selShape);
    const cx = ui.camera?.cx ?? (s ? (s.x0 + s.x1) / 2 : (c.x0 + c.x1) / 2), cy = ui.camera?.cy ?? (s ? (s.y0 + s.y1) / 2 : (c.y0 + c.y1) / 2);
    ui.camera = {zoom: z, cx, cy}; render();
  }
  function stepPair() {
    const {r} = compute(st); if (!r.ok) return;
    const n = r.trace.length - 1;
    const k = st.step === null ? nextPairEnd(r, 0) : nextPairEnd(r, st.step);
    ui.selPair = null;
    commit({...st, step: k >= n ? null : k});
  }
  function prevPair() {
    const {r} = compute(st); if (!r.ok) return;
    const cur = st.step === null ? r.trace.length - 1 : st.step;
    let k = -1;
    for (let i = cur - 1; i >= 0; i--) if (['skip', 'violation', 'allowed'].includes(r.trace[i].op)) { k = i; break; }
    ui.selPair = null;
    commit({...st, step: k < 0 ? 0 : k});
  }
  function stepRule() {
    const {r} = compute(st); if (!r.ok) return;
    const n = r.trace.length - 1;
    const cur = st.step === null ? -1 : st.step;
    const ri = cur < 0 ? 0 : (r.trace[cur].ri ?? -1) + (r.trace[cur].op === 'init' || r.trace[cur].op === 'validate' ? 1 : 0);
    let k = ruleEnd(r, Math.max(0, ri));
    if (k <= cur) k = ruleEnd(r, ri + 1);
    ui.selPair = null;
    commit({...st, step: k >= n || k < 0 ? null : k});
  }

  root.addEventListener('click', ev => {
    const row = ev.target.closest('[data-pair]');
    if (row) { ui.selPair = row.dataset.pair === ui.selPair ? null : row.dataset.pair; render(); return; }
    const mv = ev.target.closest('[data-mv]'); if (mv && ui.selShape) { const [dx, dy] = mv.dataset.mv.split(',').map(Number); moveShape(ui.selShape, dx, dy); return; }
    const rs = ev.target.closest('[data-rs]'); if (rs && ui.selShape) { const [dw, dh] = rs.dataset.rs.split(',').map(Number); resizeShape(ui.selShape, dw, dh); return; }
    const sl = ev.target.closest('[data-setlimit]');
    if (sl) { const id = sl.dataset.setlimit; const raw = [...root.querySelectorAll('[data-limit]')].find(i => i.dataset.limit === id)?.value ?? ''; setLimit(id, raw.trim() === '' ? NaN : Number(raw)); return; }
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    if (a === 'stepPair') stepPair();
    if (a === 'prevPair') prevPair();
    if (a === 'stepRule') stepRule();
    if (a === 'all') commit({...st, step: null});
    if (a === 'restart') { ui.selPair = null; commit({...st, step: 0}); }
    if (a === 'zoomIn') zoom(1.6);
    if (a === 'zoomOut') zoom(1 / 1.6);
    if (a === 'fit') zoom(0);
    if (a === 'undo' && undo.length) { redo.push(clone(st)); st = undo.pop(); ui.message = T.undone; render(); }
    if (a === 'redo' && redo.length) { undo.push(clone(st)); st = redo.pop(); render(); }
    if (a === 'reset') { ui.why = null; ui.selPair = null; commit(fromScene(spec?.scene ?? st.scene), T.resetDone); if (ui.challenge) ui.challenge.ops = {}; }
    if (a === 'add') addShape();
    if (a === 'remove' && ui.selShape) removeShape(ui.selShape);
    if (a === 'apply' && ui.selShape) {
      const b = {};
      for (const k of ['x0', 'y0', 'x1', 'y1']) { const raw = root.querySelector(`[data-b="${k}"]`).value; b[k] = raw.trim() === '' ? NaN : Number(raw); }
      setBounds(ui.selShape, b);
    }
    if (a === 'snap') { ui.snapshot = clone(st); ui.message = T.snapSaved; render(); }
    if (a === 'export') {
      const c = compute(st);
      const blob = new Blob([JSON.stringify({layout: layout(st), ok: c.r.ok, errors: c.r.errors, violations: c.r.violations, pairs: c.r.pairs}, null, 1)], {type: 'application/json'});
      const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'spacing-lab.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
    if (a === 'phone' && onPhone) onPhone(api);
    if (a === 'back' && ui.returnTo) { const fn = ui.returnTo; ui.returnTo = null; ui.banner = ''; render(); fn(); }
  });
  root.addEventListener('keydown', ev => { const row = ev.target.closest('[data-pair]'); if (row && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); row.click(); } });
  root.addEventListener('change', ev => {
    const k = ev.target.dataset.k;
    if (k === 'scene') { spec = null; ui.challenge = null; ui.banner = ''; ui.selPair = null; ui.why = null; ui.camera = null; ui.selShape = fixtures[ev.target.value].shapes[0]?.id ?? null; commit(fromScene(ev.target.value)); }
    if (k === 'sellayer' && ui.selShape) setLayer(ui.selShape, ev.target.value);
    if (ev.target.dataset.layer) setHidden(ev.target.dataset.layer, !ev.target.checked);
  });

  const api = {
    getState: () => clone(st),
    layout: () => clone(layout(st)),
    result: () => { const c = compute(st); return {ok: c.r.ok, errors: c.r.errors, violations: c.r.violations, pairs: c.r.pairs, rules: c.r.rules, partial: c.part ? !c.part.complete : null, partialViolations: c.part?.violations ?? null, counts: c.part?.counts ?? null}; },
    snapshot: () => ui.snapshot && clone(ui.snapshot),
    ops: () => clone(ui.challenge?.ops ?? {}),
    activeChallenge: () => ui.challenge?.id ?? null,
    why: () => ui.why,
    selection: () => ({shape: ui.selShape, pair: ui.selPair}),
    camera: () => ui.camera && {...ui.camera},
    /** Take over a film frame: the exact layout, check step, selection and filter on screen (not a chapter preset). */
    load(h, {returnTo = null} = {}) {
      if (!h) return;
      spec = null; ui.challenge = null; ui.returnTo = returnTo; ui.why = null; ui.selPair = null; ui.camera = null;
      const mm = Math.floor(h.time / 60), ss = String(Math.floor(h.time % 60)).padStart(2, '0');
      ui.banner = `${E(T.fromFilm(h.cueId, `${mm}:${ss}`, h.step !== null))}${returnTo ? ` <button type="button" class="btn small" data-a="back">${E(T.back)}</button>` : ''}`;
      ui.selShape = h.selShape ?? null;
      commit({scene: fixtures[h.scene] && LAB_SCENES.includes(h.scene) ? h.scene : 'play', chip: clone(h.layout.chip), layers: clone(h.layout.layers), shapes: clone(h.layout.shapes), deck: clone(h.layout.deck), step: h.step, hidden: clone(h.hidden ?? [])});
    },
    /** Load a state decoded from a link (already validated by qrstate.js). The result is recomputed here, never trusted. */
    loadState(s, {banner = true} = {}) {
      spec = null; ui.challenge = null; ui.why = null; ui.selPair = null; ui.camera = null; ui.returnTo = null;
      ui.banner = banner ? E(T.fromLink) : '';
      ui.selShape = s.sel ?? s.shapes[0]?.id ?? null;
      commit({scene: fixtures[s.scene] && LAB_SCENES.includes(s.scene) ? s.scene : 'play', chip: clone(s.chip), layers: [...new Set(s.shapes.map(x => x.layer))], shapes: clone(s.shapes), deck: clone(s.deck), step: s.step ?? null, hidden: clone(s.hidden ?? [])});
    },
    setup(ch) {
      spec = ch.lab; ui.challenge = {id: ch.id, ops: {}}; ui.why = null; ui.selPair = null; ui.camera = null;
      ui.banner = E(T.challenge(text.ch[ch.id].title));
      ui.selShape = ch.lab.select ?? fixtures[ch.lab.scene].shapes[0]?.id ?? null;
      commit(fromScene(ch.lab.scene), text.ch[ch.id].goal);
    },
    selectShape(id) { ui.selShape = id; render(); },
    selectPair(key) { ui.selPair = key; render(); },
    moveShape, resizeShape, setBounds, setLayer, setLimit, addShape, removeShape, setHidden, zoom,
    stepPair, prevPair, stepRule, finish() { commit({...st, step: null}); }, restart() { commit({...st, step: 0}); },
    loadScene(id) { const el = $('scene'); el.value = id; el.dispatchEvent(new Event('change', {bubbles: true})); },
    message: () => ui.message,
    save: () => ({st: clone(st), selShape: ui.selShape, snapshot: ui.snapshot && clone(ui.snapshot), v: 1}),
    restore(saved) {
      if (saved?.v !== 1 || !Array.isArray(saved?.st?.shapes) || !Array.isArray(saved?.st?.deck) || !fixtures[saved.st.scene]) return;
      ui.selShape = saved.selShape ?? null; ui.snapshot = saved.snapshot ?? null;
      commit(clone(saved.st), '');
    },
  };
  root.querySelector('[data-k="scene"]').value = st.scene;
  render();
  return api;
}

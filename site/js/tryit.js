// Checkpoint questions for the four films, and the small spacing model in the "Try it" panel.
// Every gap, verdict and count the panel shows comes from domain.check() (the same code as the lab).
// The panel works on its own copy of a scene; it never changes the film or the main lab.
import {check, sceneLayout, partialAt, clone, WRONG, recKey} from './domain.js';
import {Board, escapeText as E} from './board.js';

const t2 = (zh, en) => ({zh, en});

// after: the cue whose end is the pause point. answer: index of the correct option (tests/checkpoints.test.mjs
// recomputes every answer with domain.js). try: the mini bench, on the same fixture and the same shapes as the cue.
export const CHECKPOINTS = {
  story: [
    {id: 'first', after: 's06', short: t2('A–B 的间距是多少？', 'What is the A–B gap?'),
      q: t2('A 从 x = 0 到 4，B 从 x = 5 到 8，y 都是 0 到 2。A–B 的边到边间距是多少？', 'A runs from x = 0 to 4 and B from x = 5 to 8, both with y from 0 to 2. What is the edge-to-edge gap A–B?'),
      options: [t2('1', '1'), t2('5', '5'), t2('4.5', '4.5'), t2('−1', '−1')], answer: 0, check: {kind: 'gap', scene: 'hand', a: 'A', b: 'B', options: [1, 5, 4.5, -1]},
      hints: [null, t2('5 是 B 的左边坐标，不是距离：要减去 A 的右边 4。', '5 is B\'s left coordinate, not a distance: subtract A\'s right side, 4.'), t2('那是两个中心的距离：间距是边到边。', 'That is the distance between centres: spacing is edge to edge.'), t2('顺序反了：用右边那块的左边减左边那块的右边。', 'Wrong way round: the right shape\'s left side minus the left shape\'s right side.')],
      explain: t2('B 在右：gap = B.x0 − A.x1 = 5 − 4 = 1，小于限值 2，所以是一条违规。', 'B is on the right: gap = B.x0 − A.x1 = 5 − 4 = 1, below the limit 2, so it is a violation.'),
      try: {title: t2('选一对，看它的间距', 'Pick a pair and read its gap'), scene: 'hand', controls: ['pair']}},
    {id: 'skip', after: 's09', short: t2('E 和 B 要量吗？', 'Is E–B measured?'),
      q: t2('E 在 B 的正上方：B 的 y 是 [0, 2]，E 的 y 是 [3, 5]。S.M1 会怎样处理 B–E 这一对？', 'E sits right above B: B\'s y is [0, 2], E\'s is [3, 5]. What does S.M1 do with the pair B–E?'),
      options: [t2('跳过：y 区间不重叠', 'skip: the y intervals do not overlap'), t2('量出 gap 0，报违规', 'measure gap 0 and report it'), t2('量出 gap 1，报违规', 'measure gap 1 and report it')], answer: 0, check: {kind: 'verdict', scene: 'mix', a: 'B', b: 'E', options: ['skip', 'violation', 'violation1']},
      hints: [null, t2('它们的 x 区间重叠，但这个模型先看 y：y 不重叠就不量。', 'Their x intervals overlap, but this model looks at y first: no y overlap, no measurement.'), t2('1 是竖直方向的距离：这个模型不量竖直间距。', '1 is the vertical distance: this model does not measure vertical spacing.')],
      explain: t2('B 的 y1 = 2 小于 E 的 y0 = 3，y 区间不重叠：这一对被跳过。竖直方向的近邻，这条规则看不到。', 'B\'s y1 = 2 is below E\'s y0 = 3, so the y intervals do not overlap and the pair is skipped. This rule cannot see a vertical neighbour.'),
      try: {title: t2('上下移动 E，看什么时候开始量', 'Move E up and down and see when it gets measured'), scene: 'mix', controls: ['nudge'], shape: 'E'}},
    {id: 'repair', after: 's12', short: t2('B 右移 1 之后', 'After moving B right by 1'),
      q: t2('把 B 右移 1：B 变成 x = 6 到 9。现在一共有几条违规？', 'Move B right by 1: B now runs from x = 6 to 9. How many violations are there now?'),
      options: [t2('0 条', '0'), t2('1 条', '1'), t2('2 条', '2')], answer: 1, check: {kind: 'moveCount', scene: 'hand', moves: {B: [1, 0]}, options: [0, 1, 2]},
      hints: [t2('A–B 修好了，但 B 也靠近了 C：再算一下 B–C。', 'A–B is fixed, but B also moved closer to C: work out B–C.'), null, t2('A–B 现在是 2，等于限值，是允许的。', 'A–B is now 2, equal to the limit, which is allowed.')],
      explain: t2('A–B 变成 6 − 4 = 2，允许；B–C 变成 10 − 9 = 1，违规。修一对，要复查所有受影响的配对。', 'A–B becomes 6 − 4 = 2, allowed; B–C becomes 10 − 9 = 1, a violation. Fixing one pair means rechecking every affected pair.'),
      try: {title: t2('移动 B，看每一对', 'Move B and watch every pair'), scene: 'hand', controls: ['nudge'], shape: 'B'}},
  ],
  concise: [
    {id: 'ab', after: 'k05', short: t2('A–B 的结论', 'Verdict for A–B'),
      q: t2('A–B：y 区间都是 [0, 2]，gap = 1，S.M1 限值 2。结论是什么？', 'A–B: both y intervals are [0, 2], gap = 1, S.M1 limit 2. What is the verdict?'),
      options: [t2('违规', 'violation'), t2('允许', 'allowed'), t2('跳过', 'skipped')], answer: 0, check: {kind: 'verdict', scene: 'hand', a: 'A', b: 'B', options: ['violation', 'allowed', 'skip']},
      hints: [null, t2('1 < 2 成立：严格小于限值就是违规。', '1 < 2 holds: strictly below the limit is a violation.'), t2('y 区间完全相同，严格重叠：要量。', 'The y intervals are identical, a strict overlap: it is measured.')],
      explain: t2('y 严格重叠，所以量 gap；1 < 2，追加记录 {S.M1, [A, B], value 1, limit 2}。', 'Strict y overlap, so the gap is measured; 1 < 2 appends the record {S.M1, [A, B], value 1, limit 2}.'),
      try: {title: t2('选一对，看判断', 'Pick a pair and see the verdict'), scene: 'hand', controls: ['pair']}},
    {id: 'measured', after: 'k09', short: t2('量了几对？', 'How many pairs are measured?'),
      q: t2('加上 E 以后，M1 上有 4 个形状，一共 6 对。其中有几对真的量了间距？', 'With E added there are 4 shapes on M1 and 6 pairs. How many of them actually get their gap measured?'),
      options: [t2('6 对', '6'), t2('3 对', '3'), t2('4 对', '4'), t2('1 对', '1')], answer: 1, check: {kind: 'compared', scene: 'mix', options: [6, 3, 4, 1]},
      hints: [t2('6 是所有配对的数目：有几对因为 y 不重叠被跳过？', '6 is every pair: how many are skipped for lack of y overlap?'), null, t2('E 和谁都不 y 重叠：含 E 的 3 对都跳过。', 'E overlaps nobody in y: all 3 pairs with E are skipped.'), t2('那是违规的条数，不是量过的对数。', 'That is the number of violations, not of measured pairs.')],
      explain: t2('A–B、A–C、B–C 量了；A–E、B–E、C–E 都被跳过。跳过的对在表里标成“跳过”，不是 gap 0。', 'A–B, A–C and B–C are measured; A–E, B–E and C–E are skipped. Skipped pairs are marked as skipped in the table, not as gap 0.'),
      try: {title: t2('选一对，看它是量了还是跳过', 'Pick a pair: measured or skipped?'), scene: 'mix', controls: ['pair']}},
    {id: 'overlap', after: 'k13', short: t2('面积重叠的一对', 'An overlapping pair'),
      q: t2('A(0, 0, 5, 2) 和 B(3, 1, 8, 3) 面积重叠，S.M1 限值 2。gap 和结论是什么？', 'A(0, 0, 5, 2) and B(3, 1, 8, 3) overlap in area, S.M1 limit 2. What are the gap and the verdict?'),
      options: [t2('gap 0，违规', 'gap 0, violation'), t2('gap −2，违规', 'gap −2, violation'), t2('gap 0，允许', 'gap 0, allowed'), t2('跳过', 'skipped')], answer: 0, check: {kind: 'pairOut', scene: 'overlap', a: 'A', b: 'B', options: [[0, 'violation'], [-2, 'violation'], [0, 'allowed'], [null, 'skip']]},
      hints: [null, t2('间距不会是负数：x 区间重叠时 gap 是 0。', 'The gap is never negative: when x intervals overlap it is 0.'), t2('0 < 2 成立。', '0 < 2 holds.'), t2('y 区间 [0, 2] 和 [1, 3] 严格重叠。', 'The y intervals [0, 2] and [1, 3] overlap strictly.')],
      explain: t2('x 区间 [0, 5] 和 [3, 8] 重叠，走第三个分支：gap = 0；0 < 2，违规。', 'The x intervals [0, 5] and [3, 8] overlap, so the third branch applies: gap = 0; 0 < 2, a violation.'),
      try: {title: t2('移动 B，看三个分支', 'Move B through the three branches'), scene: 'overlap', controls: ['nudge'], shape: 'B'}},
  ],
  advanced: [
    {id: 'le', after: 'a02', short: t2('≤ 会多报几条？', 'How many does ≤ report?'),
      q: t2('“正好等于限值”的例子：gap 2，限值 2。把 < 写成 ≤ 的实现会报几条违规？', 'The "exactly the limit" example: gap 2, limit 2. How many violations does an implementation with ≤ instead of < report?'),
      options: [t2('0 条', '0'), t2('1 条', '1'), t2('2 条', '2')], answer: 1, check: {kind: 'wrongCount', scene: 'equal', wrong: 'lessEqual', options: [0, 1, 2]},
      hints: [t2('0 是正确实现的结果：2 < 2 不成立。≤ 呢？', '0 is the correct result: 2 < 2 is false. What about ≤?'), null, t2('只有一对。', 'There is only one pair.')],
      explain: t2('2 ≤ 2 成立，错误的实现报出 1 条；正确的 < 报 0 条。等于限值是允许的。', '2 ≤ 2 holds, so the faulty version reports 1; the correct < reports 0. Equal to the limit is allowed.'),
      try: {title: t2('切换正确 / 错误的比较', 'Switch the correct / faulty comparison'), scene: 'equal', controls: ['bug'], wrong: 'lessEqual'}},
    {id: 'touch', after: 'a04', short: t2('y 只相接', 'y only touches'),
      q: t2('A 的 y 是 [0, 2]，B 的 y 是 [2, 4]，B 在 A 右边 1。这一对的结论是？', 'A\'s y is [0, 2], B\'s is [2, 4], and B is 1 to the right of A. What happens to this pair?'),
      options: [t2('违规，gap 1', 'violation, gap 1'), t2('跳过', 'skipped'), t2('允许，gap 1', 'allowed, gap 1')], answer: 1, check: {kind: 'verdict', scene: 'ytouch', a: 'A', b: 'B', options: ['violation', 'skip', 'allowed']},
      hints: [t2('这是把 y 相接也当成重叠的写法会给出的结果。', 'That is what a version treating touching y as overlap would say.'), null, t2('如果量了，1 < 2 就是违规；关键是要不要量。', 'If measured, 1 < 2 would be a violation; the question is whether it is measured.')],
      explain: t2('严格测试 b.y0 < a.y1 即 2 < 2 不成立，这一对被跳过。把 B 往下移 1，y 区间就严格重叠了。', 'The strict test b.y0 < a.y1, i.e. 2 < 2, is false, so the pair is skipped. Move B down by 1 and the y intervals overlap strictly.'),
      try: {title: t2('上下移动 B', 'Move B up and down'), scene: 'ytouch', controls: ['nudge'], shape: 'B'}},
    {id: 'zero', after: 'a10', short: t2('限值 0 的重叠', 'Overlap under a zero limit'),
      q: t2('A、B 面积重叠，gap 0；规则 S0.M1 限值 0。间距检查报几条？', 'A and B overlap in area with gap 0; the rule S0.M1 has limit 0. How many records does the spacing check report?'),
      options: [t2('0 条', '0'), t2('1 条', '1'), t2('报错', 'an error')], answer: 0, check: {kind: 'count', scene: 'overlap0', options: [0, 1, 'error']},
      hints: [null, t2('0 < 0 成立吗？', 'Is 0 < 0 true?'), t2('限值 0 是合法的非负整数。', 'A limit of 0 is a valid nonnegative integer.')],
      explain: t2('0 < 0 不成立，不报。所以间距检查不是重叠检查：重叠要另外诊断，结果单独列出。', '0 < 0 is false, so nothing is reported. A spacing check is not an overlap check: overlaps need their own diagnostic, listed separately.'),
      try: {title: t2('改限值，看什么时候报', 'Change the limit and see when it reports'), scene: 'overlap0', controls: ['limit']}},
  ],
  lab: [
    {id: 'move', after: 'w04', short: t2('右移 B 以后哪一对违规？', 'Which pair fails after moving B?'),
      q: t2('在手算例子里选中 B，按“右移 1”。现在哪一对违规？', 'In the hand example, select B and press Right 1. Which pair fails now?'),
      options: [t2('A–B', 'A–B'), t2('B–C', 'B–C'), t2('A–C', 'A–C'), t2('没有', 'none')], answer: 1, check: {kind: 'moveWhich', scene: 'hand', moves: {B: [1, 0]}, options: ['A-B', 'B-C', 'A-C', 'none']},
      hints: [t2('A–B 现在是 2，等于限值。', 'A–B is now 2, equal to the limit.'), null, t2('A–C 是 6，远着呢。', 'A–C is 6, far away.'), t2('再算一下 B–C：10 − 9。', 'Work out B–C again: 10 − 9.')],
      explain: t2('B 变成 [6, 9]：A–B = 2 允许，B–C = 1 违规。说明栏会列出消失和新增的记录。', 'B becomes [6, 9]: A–B = 2 is allowed and B–C = 1 fails. The note lists the record that disappeared and the new one.'),
      try: {title: t2('移动 B', 'Move B'), scene: 'hand', controls: ['nudge'], shape: 'B'}},
    {id: 'limit', after: 'w05', short: t2('限值改成 1', 'Limit changed to 1'),
      q: t2('不动几何，只把 S.M1 的限值从 2 改成 1。手算例子会有几条违规？这算修好了吗？', 'Without moving anything, change the S.M1 limit from 2 to 1. How many violations does the hand example have, and is that a repair?'),
      options: [t2('0 条；这是改规则，不是修复', '0; a rule change, not a repair'), t2('0 条；修好了', '0; repaired'), t2('1 条', '1')], answer: 0, check: {kind: 'limitCount', scene: 'hand', rule: 'S.M1', limit: 1, options: [[0, 'rule'], [0, 'fixed'], [1, null]]},
      hints: [null, t2('几何一点没变：A–B 还是隔 1。', 'The geometry did not change at all: A–B is still 1 apart.'), t2('1 < 1 成立吗？', 'Is 1 < 1 true?')],
      explain: t2('1 < 1 不成立，违规没了；但版图没变，只是规则变松了。实验台把这一步标成“改规则”。', '1 < 1 is false, so the violation is gone; but the layout is unchanged, only the rule got looser. The lab marks this step as a rule change.'),
      try: {title: t2('改限值', 'Change the limit'), scene: 'hand', controls: ['limit']}},
  ],
};

const L = {
  zh: {pair: '一对', y: 'y 区间', ytest: 'y 严格重叠', gap: 'gap', verdict: '结论', count: '违规', compared: '量了', skipped: '跳过', limit: '限值', move: '移动', reset: '复原', correct: '正确：<', faulty: '错误：≤', recs: '记录', none: '没有违规（在这个参考模型里）', yes: '是', no: '否', v: {skip: '跳过', allowed: '允许', violation: '违规'}},
  en: {pair: 'pair', y: 'y intervals', ytest: 'strict y overlap', gap: 'gap', verdict: 'verdict', count: 'violations', compared: 'measured', skipped: 'skipped', limit: 'limit', move: 'move', reset: 'reset', correct: 'correct: <', faulty: 'faulty: ≤', recs: 'records', none: 'no violations in this reference model', yes: 'yes', no: 'no', v: {skip: 'skip', allowed: 'allowed', violation: 'violation'}},
};
const recStr = v => `${v.rule_id} [${v.shapes.join(', ')}] ${v.value} < ${v.limit}`;

export function createTryMount(fixtures) {
  return function mountTry(el, spec, lang) {
    const l = L[lang];
    const base = fixtures[spec.scene];
    const st = {pair: 0, dx: 0, dy: 0, limit: null, bug: false};
    let alive = true;
    const C = spec.controls;
    const opts = {width: 340, height: 230, lang, compact: true, id: 'try-board'};
    function layoutNow() {
      const shapes = base.shapes.map(s => (s.id === spec.shape ? {...s, x0: s.x0 + st.dx, x1: s.x1 + st.dx, y0: s.y0 + st.dy, y1: s.y1 + st.dy} : s));
      const deck = base.deck.map((r, i) => (i === base.deck.findIndex(x => x.type === 'space') && st.limit !== null ? {...r, limit: st.limit} : r));
      return {...sceneLayout(base), shapes, deck};
    }
    function render() {
      if (!alive) return;
      const rows = [];
      const row = (dt, dd, cls = '') => rows.push(`<div><dt>${E(dt)}</dt><dd class="${cls}">${dd}</dd></div>`);
      const Lay = layoutNow();
      const r = check(Lay);
      let ctl = '', view = {scene: {...base, shapes: Lay.shapes, deck: Lay.deck}, violations: r.ok ? r.violations : []};
      if (C.includes('pair') && r.ok) {
        const p = r.pairs[st.pair] ?? r.pairs[0];
        ctl = `<div class="try-tabs" role="group" aria-label="${E(l.pair)}">${r.pairs.map((q, i) => `<button type="button" data-pi="${i}" aria-pressed="${i === st.pair}">${E(q.a)}–${E(q.b)}</button>`).join('')}</div>`;
        view.pair = {a: p.a, b: p.b, rule: p.rule, limit: p.limit, phase: p.verdict === 'skip' ? 'ytest' : 'verdict'};
        view.violations = [];
        row(l.y, `[${p.ay.join(', ')}] · [${p.by.join(', ')}]`); row(l.ytest, p.yOverlap ? l.yes : l.no, p.yOverlap ? '' : 'muted');
        row(l.gap, p.gap === null ? '—' : p.gap, 'big'); row(l.verdict, E(l.v[p.verdict]), p.verdict === 'violation' ? 'bad' : p.verdict === 'allowed' ? 'ok' : 'muted');
      }
      if (C.includes('nudge')) {
        ctl = `<div class="try-ctl">${E(spec.shape)} ${[['←', -1, 0], ['→', 1, 0], ['↑', 0, 1], ['↓', 0, -1]].map(([t, x, y]) => `<button type="button" class="btn small" data-mv="${x},${y}" aria-label="${E(l.move)} ${t}">${t}</button>`).join('')} <button type="button" class="btn small" data-a="reset">${E(l.reset)}</button></div>`;
        view.selShape = spec.shape; view.ghost = st.dx || st.dy ? base.shapes.filter(s => s.id === spec.shape) : [];
        if (r.ok) {
          const s = Lay.shapes.find(x => x.id === spec.shape);
          row(spec.shape, E(`[${s.x0}, ${s.y0}, ${s.x1}, ${s.y1}]`));
          for (const p of r.pairs.filter(q => q.a === spec.shape || q.b === spec.shape)) row(`${p.a}–${p.b}`, E(p.gap === null ? l.v.skip : `${p.gap} · ${l.v[p.verdict]}`), p.verdict === 'violation' ? 'bad' : '');
          row(l.count, r.violations.length, 'big');
        }
      }
      if (C.includes('limit') && r.ok) {
        const rule = Lay.deck.find(x => x.type === 'space');
        ctl = `<div class="try-ctl">${E(rule.id)} ${E(l.limit)} <button type="button" class="btn small" data-lim="-1" aria-label="${E(l.limit)} −1">−</button> <b>${rule.limit}</b> <button type="button" class="btn small" data-lim="1" aria-label="${E(l.limit)} +1">+</button></div>`;
        view.showOverlap = spec.scene.startsWith('overlap');
        row(l.limit, rule.limit); row(l.count, r.violations.length, 'big'); row(l.recs, E(r.violations.map(recStr).join(' · ') || l.none));
      }
      if (C.includes('bug') && r.ok) {
        const got = st.bug ? WRONG[spec.wrong](Lay) : r.violations;
        const extra = got.filter(g => !r.violations.some(v => recKey(v) === recKey(g)));
        ctl = `<div class="try-tabs" role="group">${[[false, l.correct], [true, l.faulty]].map(([v, t]) => `<button type="button" data-bug="${v}" aria-pressed="${st.bug === v}">${E(t)}</button>`).join('')}</div>`;
        view = {...view, violations: got, student: st.bug};
        row(l.count, got.length, 'big'); row(l.recs, E(got.map(v => `${v.rule_id} [${v.shapes.join(', ')}] ${v.value}`).join(' · ') || l.none), extra.length ? 'bad' : '');
      }
      const svg = Board(view, opts);
      el.innerHTML = `${ctl}<div class="try-svg-wrap">${svg.replace('<svg ', '<svg class="try-svg" ')}</div><dl class="try-out" aria-live="polite">${rows.join('')}</dl>`;
    }
    const onClick = e => {
      const g = (sel, f) => { const b = e.target.closest(sel); if (b) { f(b); render(); return true; } return false; };
      if (g('[data-pi]', b => { st.pair = Number(b.dataset.pi); })) return;
      if (g('[data-mv]', b => { const [x, y] = b.dataset.mv.split(',').map(Number); st.dx += x; st.dy += y; })) return;
      if (g('[data-a="reset"]', () => { st.dx = 0; st.dy = 0; })) return;
      if (g('[data-lim]', b => { const cur = st.limit ?? base.deck.find(x => x.type === 'space').limit; st.limit = Math.max(0, Math.min(9, cur + Number(b.dataset.lim))); })) return;
      g('[data-bug]', b => { st.bug = b.dataset.bug === 'true'; });
    };
    el.addEventListener('click', onClick);
    render();
    return {destroy() { alive = false; el.removeEventListener('click', onClick); }, state: () => clone(st), layout: () => clone(layoutNow())};
  };
}

/** Recompute the answer of a checkpoint from the model (used by tests; never by the page to show answers early). */
export function checkAnswer(ck, fixtures) {
  const c = ck.check;
  const S = fixtures[c.scene];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const L0 = sceneLayout(S);
  const moved = moves => ({...L0, shapes: L0.shapes.map(s => { const d = moves[s.id]; return d ? {...s, x0: s.x0 + d[0], x1: s.x1 + d[0], y0: s.y0 + d[1], y1: s.y1 + d[1]} : s; })});
  const pairOf = (r, a, b) => r.pairs.find(p => (p.a === a && p.b === b) || (p.a === b && p.b === a));
  if (c.kind === 'gap') return c.options.indexOf(pairOf(check(L0), c.a, c.b).gap);
  if (c.kind === 'verdict') return c.options.indexOf(pairOf(check(L0), c.a, c.b).verdict);
  if (c.kind === 'pairOut') { const p = pairOf(check(L0), c.a, c.b); return c.options.findIndex(o => same(o, [p.gap, p.verdict])); }
  if (c.kind === 'compared') return c.options.indexOf(check(L0).pairs.filter(p => p.verdict !== 'skip').length);
  if (c.kind === 'count') { const r = check(L0); return c.options.indexOf(r.ok ? r.violations.length : 'error'); }
  if (c.kind === 'moveCount') return c.options.indexOf(check(moved(c.moves)).violations.length);
  if (c.kind === 'moveWhich') { const v = check(moved(c.moves)).violations; return c.options.indexOf(v.length === 1 ? v[0].shapes.join('-') : v.length ? 'many' : 'none'); }
  if (c.kind === 'wrongCount') return c.options.indexOf(WRONG[c.wrong](L0).length);
  if (c.kind === 'limitCount') {
    const deck = L0.deck.map(r => (r.id === c.rule ? {...r, limit: c.limit} : r));
    const n = check({...L0, deck}).violations.length;
    const geometryChanged = false; // only the deck changed: by definition a rule change, not a repair
    return c.options.findIndex(o => o[0] === n && (n === 0 ? o[1] === (geometryChanged ? 'fixed' : 'rule') : true));
  }
  return -1;
}
// Re-exported for tests that step a mini bench.
export {partialAt};

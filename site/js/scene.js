// Film scene composition: board + panel + caption for one semantic state. Used by render.html (frame export) and
// by the in-page live preview. Pure string output from state; no timing logic here. Every number on a panel comes
// from state.report (computed by domain.js in timeline.resolveBoard) or is recomputed here by domain.js.
import {Board, escapeText as E} from './board.js';
import {check, sceneLayout, fmtRect, fmtIv, WRONG, diffViolations, euclidGap, vertGap, legacyPythonGap, overlapDiagnostics, pairCount} from './domain.js';
export const FILM_PSEUDO_LINES = () => PSEUDO_FILM.zh.length;

const SITE = 'su3037.github.io/drc-lesson04-spacing';

const TXT = {
  zh: {
    brand: 'Su3037 · DRC Lesson 04', titleWords: ['同', '层', '间', '距'], titleSub: '间距检查', kicker2: '版图规则检查 · 第 4 课', headline: 'gap < limit ?',
    contract: ['输入：矩形 {id, layer, x0, y0, x1, y1}（整数 DBU）+ 规则表', 'space 规则：{id, layer, limit}，limit 为非负整数', '输出：违规记录 {rule_id, layer, [左, 右], gap, limit}', '拒绝：颠倒、小数、重复 ID、负限值；不悄悄修改'],
    terms: [['y 重叠', 'a.y0 < b.y1 且 b.y0 < a.y1（相接不算）'], ['间距', '左块的 x1 → 右块的 x0，边到边'], ['违规', 'gap < limit（等于是允许的）']],
    th: {pair: '对', y: 'y 判断', gap: '间距', limit: '限值', verdict: '结果', rule: '规则', layer: '层', shapes: '形状', pairs: '对数', rec: '记录', n: '形状数'},
    verdict: {skip: '跳过', allowed: '允许', violation: '违规', pending: '…'},
    yt: (a, b, ok) => `${fmtIv(a[0], a[1])} 与 ${fmtIv(b[0], b[1])}：${ok ? '重叠' : '不重叠'}`,
    ops: {validate: '检查输入', init: 'V ← []', rule: '取下一条规则', filter: '筛出这一层的形状', pair: '取下一对', skip: 'y 不重叠：跳过', ytest: 'y 重叠：量间距', gap: '算间距', violation: '间距 < 限值：追加记录', allowed: '间距 ≥ 限值：允许', done: '返回 V'},
    counts: c => `已比 ${c.pairs} 对 · 跳过 ${c.skipped} · 违规 ${c.violations}`,
    result: r => `违规 ${r.violations.length} 条 · 共 ${r.pairs.length} 对`,
    rec: v => `{${v.rule_id}, ${v.layer}, [${v.shapes.join(', ')}], gap ${v.value}, limit ${v.limit}}`,
    calc: {aLeft: (p) => `gap = ${p.bx[0]} − ${p.ax[1]} = ${p.gap}`, bLeft: (p) => `gap = ${p.ax[0]} − ${p.bx[1]} = ${p.gap}`, xOverlap: () => 'x 区间重叠 → gap = 0'},
    cmp: (g, l) => `${g} ${g < l ? '<' : '≥'} ${l} → ${g < l ? '违规' : '允许'}`,
    notes: {
      proof: ['每条规则下，每个无序对 i < j 恰好枚举一次', '三个分支 = 两段 x 区间之间的距离（重叠时为 0）', '严格的 gap < limit → 输出正好是违规的对', '比完所有规则、所有对 → 结束'],
      summary: ['按规则选层，每对只比一次', 'y 严格重叠才量；量边到边的水平间距', 'gap < limit 才违规；空列表也是有效结果', '“模型里没有违规” ≠ “芯片一定能做”'],
    },
    cx: ['筛层：每条规则扫一遍形状 → O(R·N)', '比较：Σ C(n_r, 2) 对 → O(Σ n_r²)', '输出 V 条记录 → O(V) 空间', '完整的逐对过程 → O(P)，不是常数', '没有扫描线、没有空间索引'],
    bigLine: (n, r, p, v) => `例：${n} 个形状 · ${r} 条规则 · ${p} 对 · ${v} 条违规`,
    counter: {equal: ['间距 = 限值 → 允许'], ytouch: ['y 只在边界相接 → 跳过'], diagonal: ['斜对角挨近 → 这个模型跳过'], layers: ['不同层 → 不比较'], tail: '结论：“在这个参考模型里没有违规”'},
    overlap: {lines: ['面积重叠 → x 区间重叠 → gap = 0', 'limit 2：0 < 2 → 违规', 'limit 0：0 < 0 不成立 → 不报', '重叠另行诊断（斜线），不放进间距记录'], diag: n => `重叠诊断：${n} 处`},
    wrongcmp: {lessEqual: ['A 到 4 为止，B 从 6 开始：gap 2', '正确：2 < 2 不成立 → 允许', '错写成 ≤：2 ≤ 2 → 多报一条'], touchY: ['A 的 y [0, 2]，B 的 y [2, 4]', '严格：2 < 2 不成立 → 跳过', '错写成 ≤：相接也算 → 量出 gap 1，误报'], right: n => `正确实现：${n} 条`, wrong: n => `错误实现：${n} 条`},
    branch: {lines: ['A.x1 = 4，B.x0 = 4：左右贴住', '第一个分支：a.x1 ≤ b.x0 → gap = 4 − 4 = 0', '0 < 2 → 违规（贴住也要报）']},
    limits: {diagonal: ['B 在 A 右上方：x 差 1，y 差 1', '二维距离 ≈ 1.41 < 2，但 y 不重叠 → 跳过', '真实规则检查会量角到角；这里不会'], vertical: ['B 在 A 正上方：竖直间距 1', 'y 不重叠 → 水平规则跳过它', '只能说：“这个模型里没有违规”']},
    rules: {layers: ['S.M1 只看 M1：1 个形状 → 0 对', 'S.M2 只看 M2：1 个形状 → 0 对'], multi: ['同一层两条规则：S.M1 = 2，S2.M1 = 3', '每条规则各自比一遍，记录不合并']},
    pairsNote: {mix: '跳过 ≠ 间距 0，也 ≠ 合格：这条规则不量它们', reversed: '顺序变了，违规集合不变；记录里 x0 小的在前'},
    audit: {lines: ['源 Python：projects_overlap_x(a, b) 实际比较 y', 'horiz_gap 返回 int(gap)：2.6 → 2；JavaScript 版不截断', '本课：整数 DBU 输入，两种实现结果一致'], ex: g => `int(6.6 − 4) = ${g}`},
    cost: {lines: ['核心：Σ n_r(n_r − 1)/2 次比较', '筛层：O(R·N)；输出：O(V)', '检查输入、排序、记录过程、画图：另算']},
    story: {
      layout: ['芯片版图：一层层金属，画成矩形', '空隙和形状一样重要'],
      bridge: ['同一层太近 → 制造时可能连上'],
      rule: ['每层一条间距规则', 'S.M1：间距 ≥ 2', '找出所有太近的一对'],
      ruler: ['量边到边：A 的右边 → B 的左边', '不是中心距离'],
      first: ['A–B：间距 1 < 2'],
      pairs: ['A–C：6，允许', 'B–C：2 = 限值', '也允许'],
      skip: ['E 在 B 上方', 'y 区间不重叠', '这条规则不量它们'],
      diagonal: ['斜着挨近', '这个模型也跳过', '“没找到违规”', '≠“芯片一定能做”'],
      equal: ['间距 = 限值：允许'],
      repair: ['B 右移 1', 'A–B = 2，修好了', '但 B–C = 1', '每次改动，重查所有的对'],
      fix: ['B、C 一起右移', '三对都 ≥ 2', '规则没改，只改几何'],
      next: ['按规则选层', '每一对比一次', 'y 重叠才量', '边到边', '严格小于才算', '空列表也是答案'],
    },
    end: {lab: '实验台 · 手机实验台 · 挑战 · 在线 Python', site: SITE, credit: '音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成 · 不在本课的开放许可内'},
  },
  en: {
    brand: 'Su3037 · DRC Lesson 04', titleWords: ['Same', '-layer ', 'spac', 'ing'], titleSub: 'Spacing checker', kicker2: 'Design rule checking · Lesson 4', headline: 'gap < limit ?',
    contract: ['Input: rectangles {id, layer, x0, y0, x1, y1} (integer DBU) + a rule deck', 'space rule: {id, layer, limit}, limit a nonnegative integer', 'Output: violation records {rule_id, layer, [left, right], gap, limit}', 'Rejected: reversed, fractional, duplicate id, negative limit; never fixed silently'],
    terms: [['y overlap', 'a.y0 < b.y1 and b.y0 < a.y1 (touching does not count)'], ['gap', 'left shape\'s x1 → right shape\'s x0, edge to edge'], ['violation', 'gap < limit (equal is allowed)']],
    th: {pair: 'pair', y: 'y test', gap: 'gap', limit: 'limit', verdict: 'result', rule: 'rule', layer: 'layer', shapes: 'shapes', pairs: 'pairs', rec: 'records', n: 'shapes'},
    verdict: {skip: 'skipped', allowed: 'allowed', violation: 'violation', pending: '…'},
    yt: (a, b, ok) => `${fmtIv(a[0], a[1])} and ${fmtIv(b[0], b[1])}: ${ok ? 'overlap' : 'no overlap'}`,
    ops: {validate: 'validate input', init: 'V ← []', rule: 'next rule', filter: 'shapes on this layer', pair: 'next pair', skip: 'no y overlap: skip', ytest: 'y overlaps: measure', gap: 'compute the gap', violation: 'gap < limit: append a record', allowed: 'gap ≥ limit: allowed', done: 'return V'},
    counts: c => `pairs done ${c.pairs} · skipped ${c.skipped} · violations ${c.violations}`,
    result: r => `${r.violations.length} violation(s) · ${r.pairs.length} pair(s)`,
    rec: v => `{${v.rule_id}, ${v.layer}, [${v.shapes.join(', ')}], gap ${v.value}, limit ${v.limit}}`,
    calc: {aLeft: (p) => `gap = ${p.bx[0]} − ${p.ax[1]} = ${p.gap}`, bLeft: (p) => `gap = ${p.ax[0]} − ${p.bx[1]} = ${p.gap}`, xOverlap: () => 'x intervals overlap → gap = 0'},
    cmp: (g, l) => `${g} ${g < l ? '<' : '≥'} ${l} → ${g < l ? 'violation' : 'allowed'}`,
    notes: {
      proof: ['under each rule, every unordered pair i < j is enumerated once', 'three branches = distance between two x intervals (0 if they overlap)', 'strict gap < limit → exactly the violating pairs', 'all rules, all pairs compared → stop'],
      summary: ['pick the layer by the rule; each pair once', 'measure only on strict y overlap, edge to edge', 'gap < limit to count; an empty list is valid', '"no violation in this model" ≠ "safe to make"'],
    },
    cx: ['filter: one pass over the shapes per rule → O(R·N)', 'compare: Σ C(n_r, 2) pairs → O(Σ n_r²)', 'V output records → O(V) space', 'a full pair trace → O(P), not constant', 'no sweep line, no spatial index'],
    bigLine: (n, r, p, v) => `e.g. ${n} shapes · ${r} rules · ${p} pairs · ${v} violations`,
    counter: {equal: ['gap = limit → allowed'], ytouch: ['y only touches → skipped'], diagonal: ['close on a diagonal → skipped by this model'], layers: ['different layers → not compared'], tail: 'conclusion: "no violations in this reference model"'},
    overlap: {lines: ['area overlap → x intervals overlap → gap = 0', 'limit 2: 0 < 2 → violation', 'limit 0: 0 < 0 is false → not reported', 'overlap: a separate diagnostic (hatched), kept out of spacing'], diag: n => `overlap diagnostic: ${n}`},
    wrongcmp: {lessEqual: ['A ends at 4, B starts at 6: gap 2', 'correct: 2 < 2 is false → allowed', 'written as ≤: 2 ≤ 2 → one extra record'], touchY: ['A\'s y [0, 2], B\'s y [2, 4]', 'strict: 2 < 2 is false → skipped', 'written as ≤: touching counts → gap 1 reported'], right: n => `correct: ${n} record(s)`, wrong: n => `buggy: ${n} record(s)`},
    branch: {lines: ['A.x1 = 4, B.x0 = 4: the sides touch', 'first branch: a.x1 ≤ b.x0 → gap = 4 − 4 = 0', '0 < 2 → violation (touching is reported)']},
    limits: {diagonal: ['B is up and right of A: 1 apart in x and y', '2-D distance ≈ 1.41 < 2, but no y overlap → skipped', 'real rule checking measures corner to corner; this does not'], vertical: ['B sits right above A: vertical gap 1', 'no y overlap → the horizontal rule skips it', 'all you can say: "no violations in this model"']},
    rules: {layers: ['S.M1 looks at M1 only: 1 shape → 0 pairs', 'S.M2 looks at M2 only: 1 shape → 0 pairs'], multi: ['two rules on one layer: S.M1 = 2, S2.M1 = 3', 'each rule compares on its own; records are not merged']},
    pairsNote: {mix: 'skipped ≠ gap 0, and ≠ a pass: this rule does not measure them', reversed: 'order changes, the set does not; smaller x0 first in a record'},
    audit: {lines: ['source Python: projects_overlap_x(a, b) actually compares y', 'horiz_gap returns int(gap): 2.6 → 2; the JavaScript version does not truncate', 'this lesson: integer DBU input, both implementations agree'], ex: g => `int(6.6 − 4) = ${g}`},
    cost: {lines: ['core: Σ n_r(n_r − 1)/2 pair checks', 'filtering: O(R·N); output: O(V)', 'validation, sorting, tracing, drawing: extra'] },
    story: {
      layout: ['a chip layout: layers of metal drawn as rectangles', 'the gaps matter as much as the shapes'],
      bridge: ['too close on one layer → may join when made'],
      rule: ['one spacing rule per layer', 'S.M1: gap ≥ 2', 'find every pair that is too close'],
      ruler: ['edge to edge: A\'s right side → B\'s left side', 'not the centre distance'],
      first: ['A–B: gap 1 < 2'],
      pairs: ['A–C: 6, allowed', 'B–C: 2 = the limit', 'also allowed'],
      skip: ['E sits above B', 'y intervals do not overlap', 'this rule does not measure them'],
      diagonal: ['close on a diagonal', 'skipped by this model too', '"no violation found"', '≠ "safe to make"'],
      equal: ['gap = limit: allowed'],
      repair: ['move B right by 1', 'A–B = 2, fixed', 'but B–C = 1', 'after every edit, recheck every pair'],
      fix: ['move B and C together', 'every pair ≥ 2', 'rule unchanged, geometry only'],
      next: ['pick the layer by the rule', 'compare each pair once', 'measure on y overlap', 'edge to edge', 'strictly less to count', 'an empty list is an answer'],
    },
    end: {lab: 'Lab · phone bench · challenges · online Python', site: SITE, credit: 'Music: We Never (Remix) · Hi Noise / Qiucheng · not covered by this lesson\'s open licence'},
  },
};

const num = v => `<b class="num">${E(v)}</b>`;
const list = (items, reveal, cls = 'notes') => `<ul class="${cls}">${items.map((x, i) => `<li class="${i < reveal ? 'on' : 'off'}">${E(x)}</li>`).join('')}</ul>`;
const tbl = (head, rows, cls = '') => `<table class="tbl ${cls}"><tr>${head.map(h => `<th>${E(h)}</th>`).join('')}</tr>${rows.join('')}</table>`;
const tr = (cells, cls = 'on') => `<tr class="${cls}">${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
const run = (FX, id) => check(sceneLayout(FX[id]));

// Film-width version of PSEUDO (same 9 lines, same numbering as the trace; shortened so nothing wraps at 1080p).
const PSEUDO_FILM = {
  zh: ['检查输入（ID、层、整数、x0<x1、y0<y1、限值）', 'V ← []', 'for 每条 space 规则 r：', '  S ← r.layer 上的形状', '  for 每对 i < j：a, b', '    if not y 严格重叠：跳过', '    gap ← 三个分支（边到边）', '    if gap < r.limit：V 追加记录', 'return V'],
  en: ['validate (ids, layers, integers, bounds, limits)', 'V ← []', 'for each space rule r:', '  S ← shapes on r.layer', '  for each pair i < j: a, b', '    if not strict y overlap: skip', '    gap ← three branches (edge to edge)', '    if gap < r.limit: append to V', 'return V'],
};
function code(lang, active) {
  return `<pre class="code">${PSEUDO_FILM[lang].map((line, i) => `<div class="${active.includes(i + 1) ? 'hl' : ''}"><i>${i + 1}</i>${E(line)}</div>`).join('')}</pre>`;
}
/** Pair table rows: every pair of the layout, filled up to the current step. */
function pairTable(r, t, {done = null, cur = null, rule = true} = {}) {
  const n = done ?? r.pairs.length;
  const rows = r.pairs.map((p, i) => {
    const fin = i < n;
    const isCur = cur && p.a === cur.a && p.b === cur.b && p.rule === cur.rule;
    const v = fin ? p.verdict : 'pending';
    const cls = isCur ? 'cur' : fin ? 'on' : 'dim';
    const vcell = v === 'violation' ? `<b class="badv">${E(t.verdict[v])}</b>` : v === 'allowed' ? `<span class="okv">${E(t.verdict[v])}</span>` : `<span class="muted">${E(t.verdict[v])}</span>`;
    return tr([...(rule ? [E(p.rule)] : []), E(`${p.a}–${p.b}`), fin ? E(p.yOverlap ? '✓' : '✗') : '', fin && p.gap !== null ? num(p.gap) : fin ? '—' : '', vcell], cls);
  });
  return tbl([...(rule ? [t.th.rule] : []), t.th.pair, t.th.y, t.th.gap, t.th.verdict], rows, 'compact');
}

const PANELS = {
  walk: (s) => `<p class="walk-step num">${E(s.lang === 'zh' ? `第 ${Number(s.panel.step.slice(1))} 步，共 ${s.panel.n} 步` : `Step ${Number(s.panel.step.slice(1))} of ${s.panel.n}`)}</p>`,
  title(s, t) {
    const n = s.panel.shown === undefined ? Infinity : s.panel.shown;
    const head = t.titleWords.map((w, i) => `<span class="${i < n ? 'on' : 'off'}">${E(w)}</span>`).join('');
    return `<div class="title-card"><div class="kicker">${E(s.filmTitle)}</div><h1 class="latin">${head}</h1><div class="hpwl" style="opacity:${n > 3 ? 1 : 0}">${E(t.headline)}</div><p style="opacity:${n > 4 ? 1 : 0}">${E(t.kicker2)} · ${E(t.titleSub)}</p></div>`;
  },
  story(s, t) {
    let extra = '';
    if (s.panel.rule) extra = `<div class="rule-card"><span>S.M1</span><b class="num">gap ≥ 2</b></div>`;
    return list(t.story[s.panel.set], s.panel.reveal, 'story') + extra;
  },
  end: (s, t) => `<div class="end-card"><div class="kicker">${E(s.filmTitle)}</div><h1>${E(t.end.lab)}</h1><p class="site">${E(t.end.site)}</p><p class="credit ${s.panel.credit ? 'on' : 'off'}">${E(t.end.credit)}</p></div>`,
  notes: (s, t) => list(t.notes[s.panel.set], s.panel.reveal),
  contract: (s, t) => list(t.contract, s.panel.reveal + (s.panel.reveal >= 2 ? 1 : 0)) + `<div class="eq">${E(t.result(s.report))}</div>`,
  terms(s, t) {
    const k = s.panel.step;
    return `<dl class="terms">${t.terms.map(([a, b], i) => `<div class="${i <= k ? 'on' : 'off'}${i === k ? ' cur' : ''}"><dt>${E(a)}</dt><dd>${E(b)}</dd></div>`).join('')}</dl>` + PANELS.pair(s, t, true);
  },
  pair(s, t, inline = false) {
    const r = s.report, st = r.step;
    if (!st || !st.a) return '';
    const lines = [];
    lines.push(`<div class="eq big">${E(st.rule)} · ${E(`${st.a}–${st.b}`)} · ${s.lang === 'zh' ? '限值' : 'limit'} ${num(st.limit)}</div>`);
    if (st.op !== 'pair') lines.push(`<div class="eq">y: ${E(t.yt(st.ay, st.by, st.op !== 'skip'))}</div>`);
    const p = r.pairs.find(x => x.a === st.a && x.b === st.b && x.rule === st.rule);
    if (['gap', 'violation', 'allowed'].includes(st.op) && p?.branch) lines.push(`<div class="eq">${E(t.calc[p.branch](p))}</div>`);
    if (['violation', 'allowed'].includes(st.op)) lines.push(`<div class="${st.op === 'violation' ? 'warn' : 'note'}">${E(t.cmp(p.gap, p.limit))}</div>`);
    if (st.op === 'violation' && !inline) lines.push(`<div class="eq rec">${E(t.rec(st.rec))}</div>`);
    if (inline) return `<div class="pair-live">${lines.slice(1).join('')}</div>`;
    return lines.join('') + pairTable(r, t, {done: r.counts.pairs, cur: st, rule: false});
  },
  code(s, t) {
    const r = s.report, st = r.trace[r.k];
    return code(s.lang, st ? [st.line] : []) + `<div class="eq big">${E(t.ops[st?.op] ?? '')}${st?.a ? ` · ${E(`${st.a}–${st.b}`)}` : ''}</div><div class="eq">${E(t.counts(st?.counts ?? {pairs: 0, skipped: 0, violations: 0}))}</div>`;
  },
  exec(s, t) {
    const r = s.report;
    const n = r.partial ? r.counts.pairs : r.pairs.length;
    const rec = (r.partial ? r.emitted : r.violations);
    let out = pairTable(r, t, {done: n, cur: r.partial ? r.step : null});
    if (s.panel.rules) out += tbl([t.th.rule, t.th.layer, t.th.n, t.th.pairs], r.rules.map(x => tr([E(x.rule), E(x.layer), num(x.ids.length), num(x.pairs)])), 'compact');
    if (s.panel.reveal >= 2 || s.panel.story) out += `<div class="eq big">${E(t.result({violations: rec, pairs: r.pairs.slice(0, n)}))}</div>`;
    if (s.panel.reveal >= 3 && rec.length) out += rec.map(v => `<div class="eq rec">${E(t.rec(v))}</div>`).join('');
    return out;
  },
  pairs(s, t) {
    const r = s.report;
    let out = pairTable(r, t, {done: r.partial ? r.counts.pairs : r.pairs.length, cur: r.partial ? r.step : null, rule: false});
    if (s.panel.compare) {
      const c = run(s.fixtures, s.panel.compare);
      const same = diffViolations(r.violations, c.violations).ok;
      const name = s.fixtures?.[s.panel.compare]?.title?.[s.lang] ?? s.panel.compare;
      out += `<div class="eq big">${E(t.result(r))}</div><div class="note">${E(same ? (s.lang === 'zh' ? `和“${name}”的违规集合相同` : `same violation set as “${name}”`) : (s.lang === 'zh' ? `和“${name}”不同` : `differs from “${name}”`))}</div>`;
    }
    out += `<div class="note">${E(t.pairsNote[s.report.scene] ?? '')}</div>`;
    return out;
  },
  complexity(s, t) {
    const r = s.report, L = r.layout;
    return list(t.cx, s.panel.reveal === 1 ? 2 : s.panel.reveal === 2 ? 4 : 5) + `<div class="eq">${E(t.bigLine(L.shapes.length, r.rules.length, pairCount(L), r.violations.length))}</div>`;
  },
  counter(s, t) {
    const C = t.counter, k = s.panel.step;
    const items = k === 0 ? [...C.equal, ...C.ytouch] : k === 1 ? [...C.diagonal, ...C.layers] : [...C.diagonal, C.tail];
    const r = s.report;
    return list(items, 9) + `<div class="eq big">${E(t.result(r))}</div>` + (s.panel.scene === 'diagonal' ? `<div class="eq">${E(t.limits.diagonal[1])}</div>` : '');
  },
  overlap(s, t) {
    const O = t.overlap, k = s.panel.step, r = s.report;
    const shown = k === 0 ? [O.lines[0], O.lines[1]] : [O.lines[0], O.lines[2], O.lines[3]];
    return list(shown, 9) + `<div class="eq big">${E(t.result(r))}</div><div class="eq">${E(O.diag(overlapDiagnostics(r.layout.shapes).length))}</div>`;
  },
  wrongcmp(s, t) {
    const r = s.report, W = t.wrongcmp, k = s.panel.step;
    const bad = WRONG[s.panel.wrong](r.layout);
    let out = list(W[s.panel.wrong], k + 1);
    out += `<div class="eq big">${E(W.right(r.violations.length))}</div>`;
    if (k >= 1) out += `<div class="warn">${E(W.wrong(bad.length))}${bad[0] ? ` · ${E(t.rec(bad[0]))}` : ''}</div>`;
    return out;
  },
  branch(s, t) { return list(t.branch.lines, s.panel.step + 2) + `<div class="eq big">${E(t.result(s.report))}</div>`; },
  limits(s, t) {
    const r = s.report, [a, b] = r.layout.shapes;
    const zh = s.lang === 'zh';
    const extra = s.panel.scene === 'diagonal' ? `${zh ? '二维距离' : '2-D distance'} ≈ ${Math.round(euclidGap(a, b) * 100) / 100}` : `${zh ? '竖直间距' : 'vertical gap'} = ${vertGap(a, b)}`;
    return list(t.limits[s.panel.scene], s.panel.step + 1) + `<div class="eq big">${E(t.result(r))}</div><div class="eq">${E(extra)}</div>`;
  },
  rules(s, t) {
    const r = s.report;
    const rows = r.rules.map(x => tr([E(x.rule), E(x.layer), num(x.ids.length), num(x.pairs), num(r.violations.filter(v => v.rule_id === x.rule).length)]));
    return list(t.rules[s.panel.scene], s.panel.step + 1) + tbl([t.th.rule, t.th.layer, t.th.n, t.th.pairs, t.th.rec], rows, 'compact') +
      (r.violations.length ? r.violations.map(v => `<div class="eq rec">${E(t.rec(v))}</div>`).join('') : `<div class="eq big">${E(t.result(r))}</div>`);
  },
  audit(s, t) { return list(t.audit.lines, s.panel.step + 1) + (s.panel.step >= 1 ? `<div class="eq big">${E(t.audit.ex(legacyPythonGap({x0: 0, y0: 0, x1: 4, y1: 2}, {x0: 6.6, y0: 0, x1: 9, y1: 2})))}</div>` : ''); },
  cost(s, t) {
    const r = s.report, L = r.layout;
    return `<div class="eq big">${E(t.bigLine(L.shapes.length, r.rules.length, pairCount(L), r.violations.length))}</div>` + tbl([t.th.rule, t.th.layer, t.th.n, t.th.pairs, t.th.rec], r.rules.map(x => tr([E(x.rule), E(x.layer), num(x.ids.length), num(x.pairs), num(r.violations.filter(v => v.rule_id === x.rule).length)])), 'compact') + list(t.cost.lines, s.panel.step + 1);
  },
};

export function Scene(state, script, {lang = 'zh', captions = true, fixtures = null} = {}) {
  const t = TXT[lang];
  const cue = script.cues[state.cueIndex];
  const chapter = script.chapters[state.chapter][lang];
  const s = {...state, lang, filmTitle: script.title[lang], fixtures};
  let boards = '';
  if (state.panel.kind === 'walk') boards = walkStage(state, lang);
  else if (state.board && state.layout === 'wide') boards = `<div class="boards wide">${Board(state.board, {width: 1110, height: 776, id: 'film-board', lang, font: 22})}</div>`;
  else if (state.board) boards = `<div class="boards one ${state.layout === 'title' ? 'faded' : ''}">${Board(state.board, {width: 1060, height: 706, id: 'film-board', lang, font: 22})}</div>`;
  const panel = PANELS[state.panel.kind](s, t);
  const cap = captions && state.caption ? `<div class="caption"><div class="shade"></div><p class="main">${E(state.caption[lang])}</p>${lang === 'zh' && state.caption.en ? `<p class="second">${E(state.caption.en)}</p>` : ''}</div>` : '';
  const pcls = state.panel.kind === 'walk' ? ' walk' : !state.board ? ' full' : state.layout === 'wide' ? ' narrow' : '';
  return `<section class="film-frame layout-${state.layout}" data-cue="${state.cueId}" lang="${lang === 'zh' ? 'zh-CN' : 'en'}"><header><span class="brand">${E(t.brand)}</span><span class="chap">${E(chapter)}</span><span class="film">${E(script.title[lang].split(' · ')[0])}</span></header>${boards}<div class="panel${pcls}"><h2>${E(cue.title[lang])}</h2>${panel}</div>${cap}</section>`;
}

const WALK = {zh: {missing: '（实验台截图尚未录制：运行 scripts/record-walk.mjs）'}, en: {missing: '(Lab screenshots not recorded yet: run scripts/record-walk.mjs)'}};
const CURSOR = '<path d="M0 0 L0 30 L8 23 L13.5 35 L18.5 33 L13 21.5 L23 21.5 Z" fill="#fffdf8" stroke="#0b1b1f" stroke-width="2" stroke-linejoin="round"/>';
function walkStage(state, lang) {
  const w = state.walk;
  if (!w) return `<div class="walk-stage"><div class="walk-missing">${E(WALK[lang].missing)}</div></div>`;
  const W = 1380, H = Math.round(W * w.viewport.h / w.viewport.w);
  const [fx, fy, fw] = w.focus ?? [0, 0, w.viewport.w, w.viewport.h];
  const k = W / fw;
  const [cx0, cy0] = w.cursor ?? [w.viewport.w / 2, w.viewport.h / 2];
  const cx = (cx0 - fx) * k, cy = (cy0 - fy) * k;
  const ring = w.click == null ? '' : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(12 + 40 * w.click).toFixed(1)}" fill="none" stroke="#ddbd78" stroke-width="4" opacity="${(1 - w.click).toFixed(3)}"/>`;
  return `<div class="walk-stage"><div class="walk-chrome"><i></i><i></i><i></i><span>${SITE}/${lang === 'en' ? '?lang=en' : ''}</span></div>
    <div class="walk-shot" style="width:${W}px;height:${H}px"><img src="${E(w.img)}" style="left:${(-fx * k).toFixed(1)}px;top:${(-fy * k).toFixed(1)}px;width:${(w.viewport.w * k).toFixed(1)}px;height:${(w.viewport.h * k).toFixed(1)}px" alt="">
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ring}<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(1.25)">${CURSOR}</g></svg></div></div>`;
}

export {TXT as SCENE_TEXT, fmtRect};

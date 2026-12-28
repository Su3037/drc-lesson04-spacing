"""Generate content/slides.json (DRC Lesson 04 deck, zh + en). Figures are board requests resolved by
site/js/timeline.js resolveBoard() and drawn by site/js/board.js from fixtures/spacing-fixtures.json, with every
gap and verdict computed by site/js/domain.js; none is hand-drawn."""
import json
from pathlib import Path

S = [
  ('title', None,
   ('间距检查', ['同一层上，两块矩形的水平间距够不够', '逐对比较、严格的 y 测试、边到边的 gap', 'DRC · 第 4 课 · module01-05-spacing-checker'],
    '这一课讲版图检查里最常见的一类规则：间距。我们实现一个确定的参考检查器，每一步都能手算。'),
   ('Spacing check', ['Is the horizontal spacing between two rectangles on one layer enough?', 'Pair by pair, a strict y test, an edge-to-edge gap', 'DRC · Lesson 4 · module01-05-spacing-checker'],
    'This lesson covers the most common kind of layout rule: spacing. We build one exact reference checker in which every step can be worked by hand.')),
  ('contract', {'scene': 'hand'},
   ('输入与输出', ['形状：{id, layer, x0, y0, x1, y1}，整数 DBU', '规则：{id, type: space, layer, limit}，限值是非负整数', '输出：{rule_id, layer, [左, 右], value, limit}', '非法输入报错；空列表是有效结果'],
    '输入是一组矩形和一张规则表，只检查 space 规则。输出是结构化的违规记录。非法输入直接报错，不悄悄修正；没有违规时返回空列表。'),
   ('Input and output', ['Shapes: {id, layer, x0, y0, x1, y1}, integer DBU', 'Rules: {id, type: space, layer, limit}, nonnegative integer limit', 'Output: {rule_id, layer, [left, right], value, limit}', 'Invalid input is an error; an empty list is a valid result'],
    'The input is a set of rectangles and a rule deck; only space rules are checked. The output is structured violation records. Invalid input is an error, never silently fixed; no violations means an empty list.')),
  ('ytest', {'scene': 'ytouch', 'at': ['A', 'B', 'skip']},
   ('严格的 y 测试', ['只有 y 区间严格重叠的一对才量', 'a.y0 < b.y1 且 b.y0 < a.y1', '[0, 2] 和 [2, 4] 只相接：跳过', '源代码叫 projects_overlap_x，其实测的是 y'],
    '水平间距只对左右相对的两块有意义，所以先看 y 区间是不是严格重叠。只在端点相接不算，这一对被跳过。'),
   ('The strict y test', ['Only pairs whose y intervals overlap strictly are measured', 'a.y0 < b.y1 and b.y0 < a.y1', '[0, 2] and [2, 4] only touch: skipped', 'The source calls it projects_overlap_x; it tests y'],
    'A horizontal spacing only makes sense for shapes that face each other left and right, so the y intervals must overlap strictly first. Touching at an end does not count, and the pair is skipped.')),
  ('gap', {'scene': 'hand', 'at': ['A', 'B', 'gap']},
   ('边到边的 gap', ['a 在左：gap = b.x0 − a.x1', 'b 在左：gap = a.x0 − b.x1', 'x 区间重叠：gap = 0', '不是中心距离，也不会是负数'],
    '间距是左边那块的右边到右边那块的左边。三个分支互斥且覆盖全部情况。'),
   ('The edge-to-edge gap', ['a on the left: gap = b.x0 − a.x1', 'b on the left: gap = a.x0 − b.x1', 'x intervals overlap: gap = 0', 'Not a centre distance, never negative'],
    'The gap runs from the right side of the left shape to the left side of the right shape. The three branches are exclusive and cover every case.')),
  ('worked', {'scene': 'hand'},
   ('完整小例子', ['A(0,0,4,2) B(5,0,8,2) C(10,0,13,2)，S.M1 限值 2', 'A–B：5 − 4 = 1 < 2，违规', 'A–C：6，允许；B–C：2 = 2，允许', '结果：一条记录 [A, B]，value 1'],
    '三对各比一次。A–B 的 gap 是 1，小于 2；B–C 正好等于限值，是允许的。'),
   ('A complete small example', ['A(0,0,4,2) B(5,0,8,2) C(10,0,13,2), S.M1 limit 2', 'A–B: 5 − 4 = 1 < 2, a violation', 'A–C: 6, allowed; B–C: 2 = 2, allowed', 'Result: one record [A, B], value 1'],
    'Each of the three pairs is compared once. A–B has gap 1, below 2; B–C is exactly at the limit, which is allowed.')),
  ('pseudo', 'code',
   ('伪代码', ['先检查输入', '每条 space 规则：取出该层的形状', '每对 i < j：y 测试 → gap → 比较', '返回 V，空也有效'],
    '伪代码九行，和实验台、影片、Python 练习完全一致。'),
   ('Pseudocode', ['Validate first', 'Each space rule: take the shapes on its layer', 'Each pair i < j: y test → gap → compare', 'Return V; empty is valid'],
    'Nine lines of pseudocode, the same as the lab, the films and the Python exercise.')),
  ('trace', {'scene': 'tiny'},
   ('执行：源课程例子 tiny_drc', ['M1：A、B、D；M2：C；VIA：V', 'A–B 1（违规）、A–D 8、B–D 3', 'M2 只有一个形状：0 对', '其他规则类型只作背景'],
    '源课程例子里只有一对违规。规则表里的 width、enclosure 等规则不在本课检查范围内。'),
   ('Run on the source example tiny_drc', ['M1: A, B, D; M2: C; VIA: V', 'A–B 1 (violation), A–D 8, B–D 3', 'M2 has one shape: 0 pairs', 'Other rule types are context only'],
    'The source example has exactly one violating pair. The width, enclosure and other rules in the deck are outside this lesson.')),
  ('proof', {'scene': 'mix'},
   ('为什么对', ['每条规则下每对恰好看一次', '谓词决定资格；跳过的对不可能违规', '三个分支给出正确的水平间隔', '比较严格：输出正好是所有违规对'],
    '枚举完整、谓词正确、间隔正确、比较严格，四点合起来就是正确性。'),
   ('Why it is correct', ['Each pair is looked at once per rule', 'The predicate decides eligibility; skipped pairs cannot fail', 'The three branches give the right separation', 'Strict comparison: the output is exactly the failing pairs'],
    'Complete enumeration, the right predicate, the right separation and a strict comparison together give correctness.')),
  ('complexity', 'complexity',
   ('代价', ['按层过滤 O(R·N)', '配对 O(Σ n_r²)', '输出 O(V)，完整执行记录 O(P)', '没有空间索引：不要宣称没实现的加速'],
    'R 条规则、N 个形状。平方项来自逐对比较，本课没有空间索引。'),
   ('Cost', ['Filtering by layer O(R·N)', 'Pairs O(Σ n_r²)', 'Output O(V), full trace O(P)', 'No spatial index: claim no speed-up that is not there'],
    'R rules, N shapes. The quadratic term comes from comparing pairs; there is no spatial index here.')),
  ('counter', {'scene': 'equal', 'at': ['A', 'B', 'allowed']},
   ('反例：边界情况', ['等于限值：允许（≤ 会多报）', '左右贴着：gap 0，违规', '输入顺序反过来：结果不变', '不同层、空层：0 对'],
    '这些边界情况最容易写错，也最能检验实现。'),
   ('Counterexamples: edge cases', ['Equal to the limit: allowed (≤ reports it)', 'Sides touching: gap 0, a violation', 'Reversed input order: same result', 'Different layers, empty layer: 0 pairs'],
    'These edge cases are the easiest to get wrong and the best tests of an implementation.')),
  ('blind', {'scene': 'diagonal', 'euclid': {'a': 'A', 'b': 'B'}},
   ('模型看不到的', ['上下相邻、斜对角：y 不重叠，跳过', '二维距离能看到，但那是另一个模型', '面积重叠在限值 0 下不报', '“没有违规”≠“可以制造”'],
    '这个参考模型只看水平方向。斜对角很近也会被跳过；重叠要另外诊断。'),
   ('What the model cannot see', ['Stacked or diagonal: no y overlap, skipped', '2-D distance would see it, but that is another model', 'An area overlap under limit 0 is not reported', '"No violations" ≠ "manufacturable"'],
    'This reference model looks only horizontally. A close diagonal neighbour is skipped; overlaps need their own diagnostic.')),
  ('audit', {'scene': 'multi'},
   ('源代码审计与多条规则', ['Python 对 gap 用了 int()，JS 没有：本课要求整数', '源代码不检查输入：本课先检查', '两条规则各自出记录，不合并', 'A–B 在 S.M1、S2.M1 下各一条'],
    '对照源代码时发现的几处差异，以及规则彼此独立这一点。'),
   ('Source audit and several rules', ['Python applies int() to the gap, JS does not: integers required here', 'The source does not validate: here it does', 'Each rule emits its own records, never merged', 'A–B appears under S.M1 and under S2.M1'],
    'The differences found against the source code, and the fact that rules are independent.')),
  ('next', {'scene': 'repair', 'moves': {'B': [1, 0]}},
   ('修复与练习', ['只动几何，并复查所有配对', 'B 右移 1：A–B 好了，B–C 坏了', '改限值是改规则，不是修复', '实验台 · 手机实验台 · 8 个挑战 · 在线 Python'],
    '修复要守约束，每次改动都重新检查所有受影响的配对。课程页上有实验台、手机实验台、挑战和在线 Python。'),
   ('Repair and practice', ['Move geometry only, and recheck every pair', 'B right by 1: A–B fixed, B–C broken', 'Changing the limit is a rule change, not a repair', 'Lab · phone bench · 8 challenges · online Python'],
    'A repair keeps its constraints and rechecks every affected pair. The lesson page has the lab, the phone bench, challenges and online Python.')),
]
out = {'note': 'Slide source, generated by tools/slides_src.py. Figures are board requests resolved by site/js/timeline.js and drawn by site/js/board.js from fixtures/spacing-fixtures.json; no figure is hand-drawn.', 'slides': []}
for sid, fig, zh, en in S:
    d = {'id': sid, 'fig': None if fig in (None, 'code', 'complexity') else fig}
    if fig in ('code', 'complexity'):
        d['code'] = fig
    for k, (title, bullets, notes) in (('zh', zh), ('en', en)):
        d[k] = {'title': title, 'bullets': bullets, 'notes': notes}
    out['slides'].append(d)
Path(__file__).resolve().parents[1].joinpath('content/slides.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print(len(out['slides']), 'slides')

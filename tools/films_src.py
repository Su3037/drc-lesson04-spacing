"""Source of content/films/*.json (kept as Python for readable bilingual lines). Run: python3 tools/films_src.py

DRC Lesson 04 - Spacing checker (same-layer horizontal spacing for y-overlapping rectangles). Four films:
  story     popular-science film cut to the author's music (cue times are the track's phrase starts)
  concise   narrated core algorithm: contract, terms, pseudocode, the complete hand example pair by pair, the source
            example, a skipped pair, correctness, complexity, counterexamples, overlap
  advanced  silent reading film over the original score: equality, touching, diagonal and vertical neighbours, input
            order and record order, several rules, the source's int() and helper name, the full cost
  lab       narrated walkthrough of the real page (recorded screenshots), including the phone bench and its QR code
Every number spoken or shown is recomputed by site/js/domain.js when the frame is drawn; tests/content.test.mjs
checks that the numbers written in these lines agree with the model.
"""
import json
from pathlib import Path


def L(zh, en, hold=None, sz=None, se=None):
    d = {"zh": zh, "en": en}
    if hold is not None: d["hold"] = hold
    if sz: d["speak_zh"] = sz
    if se: d["speak_en"] = se
    return d


def C(id, scene, chapter, layout, tzh, ten, lines, at=None):
    d = {"id": id, "scene": scene, "chapter": chapter, "layout": layout, "title": {"zh": tzh, "en": ten}, "lines": lines}
    if at is not None: d["at"] = at
    return d


story = {"id": "story", "kind": "music", "music": "wenever",
 "title": {"zh": "科普 · 两块金属之间", "en": "Popular science · Between two wires"},
 "chapters": {"00": {"zh": "版图上的空隙", "en": "Gaps in a layout"}, "01": {"zh": "一 · 一把尺子", "en": "I · A ruler"}, "02": {"zh": "二 · 一对一对地量", "en": "II · Pair by pair"},
              "03": {"zh": "三 · 量不到的", "en": "III · What it cannot see"}, "04": {"zh": "四 · 修一修", "en": "IV · A repair"}, "05": {"zh": "五 · 下一步", "en": "V · Next"}},
 "cues": [
  C("s01", "layout_story", "00", "wide", "版图上的空隙", "Gaps in a layout", [L("芯片版图：一层层金属，画成许多矩形。", "A chip layout: layers of metal, drawn as rectangles.", 4), L("矩形之间的空隙，和矩形本身一样重要。", "The gaps between them matter as much as the shapes.", 4)], 0.0),
  C("s02", "bridge_story", "00", "wide", "太近会连上", "Too close, and they join", [L("同一层的两块离得太近，制造时可能连在一起。", "Two shapes on one layer that are too close may join when made.", 5.5)], 10.75),
  C("s03", "rule_story", "01", "board", "间距规则", "A spacing rule", [L("所以每一层都有一条间距规则，", "So each layer has a spacing rule:", 3.5), L("比如 S.M1：M1 上的间距不能小于 2。", "for example S.M1: spacing on M1 must not be less than 2.", 4.5), L("检查器要找出所有太近的一对。", "a checker must find every pair that is too close.", 4)], 17.41),
  C("s04", "title_story", "01", "title", "间距检查", "Spacing checker", [L("", "", 6.0)], 32.03),
  C("s05", "ruler_story", "01", "board", "边到边", "Edge to edge", [L("量的是边到边：A 的右边到 B 的左边。", "It measures edge to edge: from A's right side to B's left side.", 4), L("不是两个中心之间的距离。", "Not the distance between the centres.", 3.5)], 40.6),
  C("s06", "first_story", "02", "board", "第一对", "The first pair", [L("A 和 B：间距 1，小于 2。", "A and B: gap 1, less than 2.", 3.4)], 49.06),
  C("s07", "pairs_story", "02", "board", "每一对都量", "Every pair", [L("A 和 C：间距 6，允许。", "A and C: gap 6, allowed.", 2.8), L("B 和 C：间距 2，等于限值，", "B and C: gap 2, equal to the limit,", 3.0), L("也允许。", "allowed too.", 2.4)], 53.3),
  C("s08", "result_story", "02", "board", "结果", "The result", [L("三对，一条违规：A–B。", "Three pairs, one violation: A–B.", 4)], 63.15),
  C("s09", "skip_story", "03", "board", "上下相邻", "One above the other", [L("E 在 B 的正上方。", "E sits right above B.", 3.5), L("它们的 y 区间不重叠，", "Their y intervals do not overlap,", 3.5), L("这条规则不量它们。", "so this rule does not measure them.", 3.5)], 68.2),
  C("s10", "diagonal_story", "03", "board", "斜着挨近", "Diagonal neighbours", [L("斜着挨近的两块，", "Two shapes close on a diagonal", 3.5), L("这个模型也跳过。", "are skipped by this model too.", 3.5), L("“没找到违规”，", "\"No violation found\"", 3.5), L("不等于“芯片一定能做”。", "does not mean \"safe to make\".", 3.5)], 80.16),
  C("s11", "equal_story", "04", "board", "正好等于", "Exactly equal", [L("间距等于限值：允许。", "Gap equal to the limit: allowed.", 4)], 97.19),
  C("s12", "repair_story", "04", "board", "挪一挪 B", "Move B", [L("把 B 右移 1，", "Move B right by 1:", 3), L("A–B 变成 2，修好了，", "A–B becomes 2, fixed,", 3.5), L("可 B–C 变成了 1。", "but B–C becomes 1.", 4), L("每次改动，所有的对都要重查。", "After every edit, recheck every pair.", 4)], 102.5),
  C("s13", "fix_story", "04", "board", "一起挪", "Move them together", [L("B 和 C 一起右移：", "Move B and C together:", 3.5), L("三对都不小于 2，", "no pair is below 2,", 3.5), L("规则没改，只改了几何。", "the rule unchanged, only the geometry.", 4)], 119.27),
  C("s14", "next_story", "05", "wide", "下一步", "Next", [L("这就是间距检查：", "That is the spacing checker:", 3.5), L("按规则选层，", "pick the layer by the rule,", 3.5), L("每一对比一次，", "compare each pair once,", 3.5), L("y 重叠才量，", "measure only when y overlaps,", 3.5), L("边到边，严格小于才算。", "edge to edge, strictly less to count.", 3.5), L("空列表也是答案。", "An empty list is an answer too.", 4)], 134.16),
  C("s15", "end_story", "05", "title", "去实验台", "To the lab", [L("去实验台，量一量你自己的版图。", "Go to the lab and measure your own layout.", 3.5), L("音乐：We Never (Remix)（若如初见）· Hi Noise / 秋成", "Music: We Never (Remix) · Hi Noise / Qiucheng", 4)], 170.6),
 ]}

concise = {"id": "concise", "kind": "voice",
 "title": {"zh": "精讲 · 同层水平间距检查", "en": "Concise · The same-layer spacing checker"},
 "chapters": {"01": {"zh": "问题", "en": "The problem"}, "02": {"zh": "算法", "en": "The algorithm"}, "03": {"zh": "完整例子", "en": "A complete example"},
              "04": {"zh": "为什么对", "en": "Why it works"}, "05": {"zh": "反例与边界", "en": "Counterexamples and limits"}, "06": {"zh": "小结", "en": "Summary"}},
 "cues": [
  C("k01", "title", "01", "title", "开场", "Opening", [
    L("这一讲：同一层上的水平间距检查。给定矩形和间距规则，找出所有离得太近的一对。", "This lesson: same-layer horizontal spacing. Given rectangles and spacing rules, find every pair that is too close.", 3),
    L("它是版图规则检查里最基本的一条：同一层的两块金属太近，制造时可能连在一起。", "It is the most basic rule in layout checking: two pieces of metal on one layer that are too close may join when the chip is made.", 3)]),
  C("k02", "problem", "01", "board", "输入与输出", "Input and output", [
    L("输入：一组矩形，每个有唯一 ID、层名和整数坐标；还有一张规则表，space 规则写明层和限值。", "Input: rectangles, each with a unique id, a layer and integer coordinates, plus a rule deck whose space rules name a layer and a limit.", 3,
      "输入：一组矩形，每个有唯一的 ID、层名和整数坐标；还有一张规则表，space 规则写明层和限值。", "Input: rectangles, each with a unique I D, a layer and integer coordinates, plus a rule deck whose space rules name a layer and a limit."),
    L("输出：违规记录的列表，每条写明规则、层、两个形状、间距和限值。", "Output: a list of violation records, each naming the rule, the layer, the two shapes, the gap and the limit.", 3),
    L("坐标颠倒、小数、重复 ID、负的限值：都要报错，不能悄悄修改。", "Reversed bounds, fractions, duplicate ids, a negative limit: all are errors, never silently fixed.", 3, None, "Reversed bounds, fractions, duplicate I Ds, a negative limit: all are errors, never silently fixed.")]),
  C("k03", "terms", "01", "board", "三个词", "Three terms", [
    L("y 重叠：两块的 y 区间严格重叠，也就是 a.y0 < b.y1 且 b.y0 < a.y1。只在边界相接不算。", "y overlap: the two y intervals overlap strictly, that is a.y0 < b.y1 and b.y0 < a.y1. Only touching does not count.", 3,
      "y 重叠：两块的 y 区间严格重叠，也就是 a 的 y 零小于 b 的 y 一，并且 b 的 y 零小于 a 的 y 一。只在边界相接不算。", "y overlap: the two y intervals overlap strictly, that is, a's y zero is less than b's y one, and b's y zero is less than a's y one. Only touching does not count."),
    L("间距：左边那块的右边，到右边那块的左边，是边到边的水平距离。", "Gap: the horizontal edge-to-edge distance, from the right side of the left shape to the left side of the right shape.", 3),
    L("违规：间距严格小于限值。等于限值是允许的。", "Violation: the gap is strictly less than the limit. Equal to the limit is allowed.", 3)]),
  C("k04", "code", "02", "board", "伪代码", "Pseudocode", [
    L("先检查输入，准备一个空的违规列表。", "First validate the input and start an empty list of violations.", 3),
    L("对每条 space 规则，取出它那一层的形状；再对其中每一对 i 小于 j，只比较一次。", "For each space rule, take the shapes on its layer, and compare each pair with i less than j exactly once.", 3),
    L("y 不重叠就跳过；否则算间距，小于限值就追加一条记录。最后返回列表。", "If y does not overlap, skip; otherwise compute the gap, and if it is below the limit append a record. Finally return the list.", 3)]),
  C("k05", "pair_ab", "03", "board", "第一对：A–B", "First pair: A–B", [
    L("手算例子：M1 上三块，A 从 0 到 4，B 从 5 到 8，C 从 10 到 13，y 都是 0 到 2。规则 S.M1，限值 2。", "The hand example: three shapes on M1. A runs from 0 to 4, B from 5 to 8, C from 10 to 13, all with y from 0 to 2. Rule S.M1, limit 2.", 3,
      "手算例子：M1 上三块，A 从零到四，B 从五到八，C 从十到十三，y 都是零到二。规则 S M1，限值二。", "The hand example: three shapes on M one. A runs from zero to four, B from five to eight, C from ten to thirteen, all with y from zero to two. Rule S dot M one, limit two."),
    L("A 和 B：0 < 2 且 0 < 2，y 重叠。A 在左，间距 = 5 − 4 = 1。", "A and B: 0 < 2 and 0 < 2, so y overlaps. A is on the left, so the gap is 5 − 4 = 1.", 3,
      "A 和 B：零小于二，零小于二，y 重叠。A 在左边，间距等于五减四，等于一。", "A and B: zero is less than two, and zero is less than two, so y overlaps. A is on the left, so the gap is five minus four, which is one."),
    L("1 小于 2：违规。记录 S.M1、M1、A 和 B、间距 1、限值 2。", "1 is less than 2: a violation. Record S.M1, M1, A and B, gap 1, limit 2.", 3,
      "一小于二：违规。记下 S M1、M1、A 和 B、间距一、限值二。", "One is less than two: a violation. Record S dot M one, M one, A and B, gap one, limit two.")]),
  C("k06", "pair_rest", "03", "board", "另外两对", "The other two pairs", [
    L("A 和 C：y 重叠，间距 = 10 − 4 = 6，不小于 2，允许。", "A and C: y overlaps, the gap is 10 − 4 = 6, not below 2, allowed.", 3,
      "A 和 C：y 重叠，间距等于十减四，等于六，不小于二，允许。", "A and C: y overlaps, the gap is ten minus four, six, not below two, allowed."),
    L("B 和 C：间距 = 10 − 8 = 2，正好等于限值。2 < 2 不成立，所以允许。", "B and C: the gap is 10 − 8 = 2, exactly the limit. 2 < 2 is false, so it is allowed.", 3,
      "B 和 C：间距等于十减八，等于二，正好等于限值。二小于二不成立，所以允许。", "B and C: the gap is ten minus eight, two, exactly the limit. Two less than two is false, so it is allowed.")]),
  C("k07", "table", "03", "board", "执行表", "The execution table", [
    L("三个形状，C(3, 2) = 3 对，全部比完。", "Three shapes give C(3, 2) = 3 pairs, and all of them are compared.", 3, "三个形状，三选二，一共三对，全部比完。", "Three shapes give three choose two, three pairs, and all of them are compared."),
    L("结果只有一条违规：A–B，间距 1，限值 2。", "The result is a single violation: A–B, gap 1, limit 2.", 3, "结果只有一条违规：A B，间距一，限值二。", "The result is a single violation: A B, gap one, limit two.")]),
  C("k08", "source", "03", "board", "源课程的例子", "The source example", [
    L("源课程的例子：M1 上有 A、B、D，M2 上只有 C。", "The source example: A, B and D on M1, and only C on M2.", 3, "源课程的例子：M1 上有 A、B、D，M2 上只有 C。", "The source example: A, B and D on M one, and only C on M two."),
    L("S.M1 限值 2：A–B 间距 1，A–D 间距 8，B–D 间距 3。只有 A–B 违规。", "S.M1, limit 2: A–B has gap 1, A–D gap 8, B–D gap 3. Only A–B violates.", 3,
      "S M1 限值二：A B 间距一，A D 间距八，B D 间距三。只有 A B 违规。", "S dot M one, limit two: A B has gap one, A D gap eight, B D gap three. Only A B violates."),
    L("M2 上只有一个形状，一对都没有，这条规则返回空列表。", "M2 has a single shape, so there is no pair at all, and that rule returns nothing.", 3, "M2 上只有一个形状，一对都没有，这条规则什么也不返回。", "M two has a single shape, so there is no pair at all, and that rule returns nothing.")]),
  C("k09", "skip", "03", "board", "被跳过的一对", "A skipped pair", [
    L("在 B 上方加一个 E，y 从 3 到 5。它和 A、B、C 的 y 区间都不重叠。", "Add E above B, with y from 3 to 5. Its y interval overlaps none of A, B and C.", 3, "在 B 上方加一个 E，y 从三到五。它和 A、B、C 的 y 区间都不重叠。", "Add E above B, with y from three to five. Its y interval overlaps none of A, B and C."),
    L("这三对被跳过，不是“间距为 0”，也不是“已经合格”：这条规则根本不量它们。", "Those three pairs are skipped: not a gap of zero, and not a pass. This rule does not measure them at all.", 3)]),
  C("k10", "proof", "04", "board", "为什么对", "Why it works", [
    L("每条规则下，每个无序对恰好枚举一次，没有漏掉，也没有重复。", "Under each rule, every unordered pair is enumerated exactly once: none missed, none repeated.", 3),
    L("三个分支正好给出两段 x 区间之间的距离；重叠或相接时是 0。", "The three branches give exactly the distance between the two x intervals, and zero when they overlap or touch.", 3),
    L("所以严格小于的判断，输出的正好是这个模型下所有违规的对。", "So the strict comparison outputs exactly the violating pairs under this model.", 3)]),
  C("k11", "complexity", "04", "board", "复杂度", "Complexity", [
    L("R 条规则、N 个形状：每条规则筛一遍层是 O(R·N)，比较的对数是每层 n 选 2 之和。", "R rules and N shapes: filtering per rule is O(R·N), and the number of pair checks is the sum of n choose 2 over the rules.", 3,
      "R 条规则、N 个形状：每条规则筛一遍层，是 O R 乘 N；比较的对数，是每层 n 选二的和。", "R rules and N shapes: filtering per rule is O of R times N, and the number of pair checks is the sum of n choose two over the rules."),
    L("合起来 O(R·N + Σ n_r²)。输出 V 条记录要 O(V) 空间；记下完整的逐对过程还要 O(P)。", "Together that is O(R·N + Σ n_r²). V output records need O(V) space, and a full pair-by-pair trace needs O(P) more.", 3,
      "合起来是 O R 乘 N，加上每层 n 平方的和。输出 V 条记录要 O V 的空间；记下完整的逐对过程，还要 O P。", "Together that is O of R times N, plus the sum of n squared. V output records need O of V space, and a full pair-by-pair trace needs O of P more."),
    L("这里没有扫描线，也没有空间索引：这正是两两枚举的代价。", "There is no sweep line and no spatial index here: that is the price of comparing every pair.", 3)]),
  C("k12", "counter", "05", "board", "反例", "Counterexamples", [
    L("间距等于限值：允许。y 区间只在边界相接：跳过。", "A gap equal to the limit: allowed. y intervals that only touch: skipped.", 3),
    L("斜对角挨得很近、或者上下排列：这个模型也跳过。不同层的近邻：不比较。", "Close diagonal neighbours, or one shape above another: this model skips them too. Neighbours on different layers: not compared.", 3),
    L("所以结论只能说“在这个参考模型里没有违规”，不能说“芯片一定能制造”。", "So the conclusion can only be \"no violations in this reference model\", never \"the chip is safe to make\".", 3)]),
  C("k13", "overlap", "05", "board", "面积重叠", "Area overlap", [
    L("两块面积重叠时，x 区间重叠，间距是 0。限值为 2 时它会被报出来。", "When two shapes overlap in area, their x intervals overlap and the gap is 0. With a limit of 2 it is reported.", 3, "两块面积重叠时，x 区间重叠，间距是零。限值为二时，它会被报出来。", "When two shapes overlap in area, their x intervals overlap and the gap is zero. With a limit of two it is reported."),
    L("但限值为 0 的规则不会报它：0 < 0 不成立。重叠要另做诊断，不能混进间距结果。", "But a rule with limit 0 does not report it, because 0 < 0 is false. Overlap needs its own diagnostic, kept apart from the spacing results.", 3,
      "但限值为零的规则不会报它：零小于零不成立。重叠要另做诊断，不能混进间距结果。", "But a rule with limit zero does not report it, because zero less than zero is false. Overlap needs its own diagnostic, kept apart from the spacing results.")]),
  C("k14", "takeaway", "06", "board", "小结", "Summary", [
    L("按规则选层，每对只比一次；y 严格重叠才量，量边到边的水平间距。", "Pick the layer by the rule and compare each pair once; measure only when y overlaps strictly, edge to edge, horizontally.", 3),
    L("严格小于限值才是违规；空列表是有效的结果，不等于芯片安全。", "Only strictly below the limit is a violation; an empty list is a valid result, not a promise of safety.", 3),
    L("去实验台一对一对地走一遍，再用 Python 写出你自己的检查器。", "Step through the pairs in the lab, then write your own checker in Python.", 3)]),
 ]}

advanced = {"id": "advanced", "kind": "reading",
 "title": {"zh": "进阶 · 边界情况、规则与代价", "en": "Advanced · Edge cases, rules and cost"},
 "chapters": {"01": {"zh": "比较的边界", "en": "The comparison"}, "02": {"zh": "模型看不到的", "en": "What the model skips"}, "03": {"zh": "规则与顺序", "en": "Rules and order"}, "04": {"zh": "源代码与代价", "en": "Source and cost"}},
 "cues": [
  C("a01", "title", "01", "title", "进阶：边界情况", "Advanced: edge cases", [L("精讲片给出了算法。这一片问：哪些说法会被一个小例子推翻？", "The concise film gave the algorithm. This one asks: which claims does one small example overturn?", 3), L("每一节都用能手算的两三个矩形回答。", "Each section answers with two or three rectangles you can check by hand.", 3)]),
  C("a02", "equal", "01", "board", "< 还是 ≤", "< or ≤", [L("A 到 4 为止，B 从 6 开始：间距 2，限值 2。", "A ends at 4 and B starts at 6: gap 2, limit 2.", 4), L("用 < 比较：允许。错写成 ≤，就多报一条。", "With <: allowed. Written as ≤ by mistake, one extra record appears.", 4.5), L("限值是“至少要有的间距”，等于它就满足了。", "A limit is the spacing you must have at least; meeting it exactly is enough.", 4)]),
  C("a03", "xtouch", "01", "board", "左右贴住", "Touching sides", [L("A 的右边和 B 的左边都在 x = 4：间距 0，小于 2，违规。", "A's right side and B's left side are both at x = 4: gap 0, below 2, a violation.", 4.5), L("这是 x 区间相接的分支：间距按 0 算，不是负数。", "This is the branch where the x intervals touch: the gap counts as 0, never negative.", 4.5)]),
  C("a04", "ytouch", "02", "board", "y 只相接", "y only touches", [L("A 的 y 是 [0, 2]，B 的 y 是 [2, 4]：只在 y = 2 相接。", "A's y is [0, 2] and B's is [2, 4]: they meet only at y = 2.", 4.5), L("严格判断 0 < 4 且 2 < 2：第二个不成立，跳过。", "The strict test 0 < 4 and 2 < 2: the second fails, so the pair is skipped.", 4.5), L("若把 < 写成 ≤，这一对会被量出间距 1，报成违规。", "Written with ≤, this pair would be measured at gap 1 and reported.", 4.5)]),
  C("a05", "diagonal", "02", "board", "斜对角", "Diagonal", [L("B 在 A 的右上方：x 差 1，y 也差 1。", "B is up and to the right of A: 1 apart in x and 1 in y.", 4), L("二维距离约 1.41，小于 2，可这个模型跳过它。", "The 2-D distance is about 1.41, below 2, yet this model skips it.", 4.5), L("真实的规则检查会量角到角的距离；这里不会。", "Real rule checking measures corner to corner; this model does not.", 4)]),
  C("a06", "vertical", "02", "board", "上下排列", "Stacked", [L("B 在 A 正上方 1 处：竖直间距 1。", "B sits 1 above A: a vertical gap of 1.", 4), L("y 不重叠，水平规则跳过它。竖直间距是另一个方向的规则。", "y does not overlap, so the horizontal rule skips it. Vertical spacing is a rule in the other direction.", 5), L("所以只能说“这个模型里没有违规”。", "So all you can say is \"no violations in this model\".", 4)]),
  C("a07", "layers", "03", "board", "不同层", "Different layers", [L("A 在 M1，B 在 M2，相距 1。", "A on M1 and B on M2, 1 apart.", 3.5), L("S.M1 只看 M1，S.M2 只看 M2：每层都只有一个形状，没有一对。", "S.M1 looks at M1 only and S.M2 at M2 only: each layer has one shape, so there is no pair.", 5)]),
  C("a08", "reversed", "03", "board", "输入顺序", "Input order", [L("把输入顺序反过来：C、B、A。", "Reverse the input order: C, B, A.", 3.5), L("比较的顺序变了，违规的集合不变：仍是 A–B。", "The comparison order changes; the set of violations does not: still A–B.", 4.5), L("记录里写成 [A, B]：x0 小的在前。评分按集合比较。", "The record says [A, B]: smaller x0 first. Grading compares sets.", 4.5)]),
  C("a09", "multi", "03", "board", "两条规则", "Two rules", [L("M1 上加第二条规则 S2.M1，限值 3。", "Add a second rule on M1, S2.M1 with limit 3.", 3.5), L("S.M1 报 A–B；S2.M1 报 A–B 和 B–C：一共 3 条。", "S.M1 reports A–B; S2.M1 reports A–B and B–C: 3 records in all.", 4.5), L("同一对在两条规则下各记一条，不合并。", "The same pair is recorded once under each rule; nothing is merged.", 4)]),
  C("a10", "overlap0", "04", "board", "重叠与 0 限值", "Overlap and a zero limit", [L("A、B 面积重叠，间距 0。限值 0 时 0 < 0 不成立：不报。", "A and B overlap in area: gap 0. With limit 0, 0 < 0 is false: nothing reported.", 4.5), L("重叠要另外诊断，图上用斜线标出，不放进间距记录。", "Overlap needs a separate diagnostic, hatched on the board and kept out of the spacing records.", 4.5)]),
  C("a11", "audit", "04", "board", "源代码里的两处", "Two things in the source", [L("源 Python 的辅助函数叫 projects_overlap_x，实际比较的是 y。", "The source Python helper is called projects_overlap_x, but it compares y.", 4.5), L("它还对间距做 int()：2.6 会变成 2。JavaScript 版没有这一步。", "It also applies int() to the gap: 2.6 becomes 2. The JavaScript version does not.", 4.5), L("所以这里规定整数坐标：两种实现结果一致，也不会悄悄截断。", "So this lesson requires integer coordinates: both implementations agree and nothing is truncated.", 4.5)]),
  C("a12", "cost", "04", "board", "完整的代价", "The full cost", [L("更大的例子：12 个形状、2 条规则、34 对比较、7 条违规。", "A larger example: 12 shapes, 2 rules, 34 pair checks, 7 violations.", 4.5), L("核心是 Σ n_r(n_r − 1)/2 次比较；筛层另算 O(R·N)。", "The core is Σ n_r(n_r − 1)/2 pair checks; filtering adds O(R·N).", 4.5), L("检查输入、排序输出、记录过程、画图，都是另外的代价。", "Validation, sorting the output, keeping a trace and drawing are extra costs.", 4.5)]),
 ]}


def W(id, ch, tzh, ten, zh, en, hold, sz=None, se=None):
    return {"id": id, "chapter": ch, "title": {"zh": tzh, "en": ten}, "lines": [L(zh, en, hold, sz, se)], "scene": "walk"}


lab = {"id": "lab", "kind": "voice",
 "title": {"zh": "实验演示 · 间距检查实验台", "en": "Lab walkthrough · The spacing lab"},
 "chapters": {"01": {"zh": "实验台", "en": "The lab"}, "02": {"zh": "一对一对", "en": "Pair by pair"}, "03": {"zh": "改几何、改规则", "en": "Geometry and rules"}, "04": {"zh": "手机与练习", "en": "Phone and practice"}},
 "cues": [
  W("w01", "01", "打开实验台", "Open the lab", "这是实验台。左边是手算例子 A、B、C，右边是规则、逐对比较表和违规列表。", "This is the lab. On the left, the hand example A, B, C; on the right, the rule, the pair table and the violation list.", 3),
  W("w02", "02", "单步：一对", "Step: one pair", "按“从头”，再按“单步：一对”：每按一次比较一对，伪代码高亮当前一行，表里写出 y 判断和间距。", "Press Restart, then Step: one pair. Each press compares one pair; the pseudocode highlights the current line, and the table shows the y test and the gap.", 3.5),
  W("w03", "02", "被跳过的对", "Skipped pairs", "换成“一行加一个上方的形状”：E 和下面三块的 y 不重叠，表里标成“跳过”，不是间距 0。", "Switch to the row with a shape above it: E's y interval overlaps none of the three below, so the table marks those pairs skipped, not gap 0.", 3.5),
  W("w04", "03", "挪动 B", "Move B", "选中 B，按“右移 1”：A–B 变成 2，修好了；可 B–C 变成 1，说明栏写出了每一对的变化。", "Select B and press Right 1: A–B becomes 2 and is fixed, but B–C becomes 1, and the note lists the change for every pair.", 4, "选中 B，按右移一：A B 变成二，修好了；可 B C 变成一，说明栏写出了每一对的变化。", "Select B and press Right one: A B becomes two and is fixed, but B C becomes one, and the note lists the change for every pair."),
  W("w05", "03", "改规则不是修复", "A rule change is not a repair", "把限值从 2 改成 1：违规没了，但说明栏标明这是改了规则，不是修好了几何。", "Change the limit from 2 to 1: the violation disappears, but the note says the rule changed; the geometry was not repaired.", 4, "把限值从二改成一：违规没了，但说明栏标明这是改了规则，不是修好了几何。", "Change the limit from two to one: the violation disappears, but the note says the rule changed; the geometry was not repaired."),
  W("w06", "03", "非法的修改", "An invalid edit", "把 B 的 x1 改成和 x0 一样，按“应用坐标”：宽度为 0，修改被拒绝，原来的版图保留。", "Set B's x1 equal to its x0 and press Apply: zero width, so the edit is rejected and the layout is kept.", 4, None, "Set B's x one equal to its x zero and press Apply: zero width, so the edit is rejected and the layout is kept."),
  W("w07", "04", "手机实验台", "The phone bench", "按“在手机上继续”：二维码里是这一刻的快照，手机打开后是同样的图形、规则、选中和步数。", "Press Continue on a phone: the QR code holds a snapshot of this moment, and the phone opens the same shapes, rule, selection and step.", 4),
  W("w08", "04", "在线 Python", "Online Python", "最后是在线 Python：你的 check_spacing 返回的记录会被画出来，和参考答案按集合逐条比较。", "Finally, online Python: the records your check_spacing returns are drawn and compared with the reference as a set, record by record.", 4, "最后是在线 Python：你的 check spacing 返回的记录会被画出来，和参考答案按集合逐条比较。", "Finally, online Python: the records your check spacing function returns are drawn and compared with the reference as a set, record by record."),
 ]}

out = Path(__file__).resolve().parents[1] / "content" / "films"
out.mkdir(parents=True, exist_ok=True)
for f in (story, concise, advanced, lab):
    (out / f"{f['id']}.json").write_text(json.dumps(f, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("wrote", [f["id"] for f in (story, concise, advanced, lab)])

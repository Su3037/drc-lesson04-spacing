// The one pseudocode listing used by the lesson text, the lab, the films and the slides. Line numbers match the
// `line` field of every trace step produced by domain.check().
export const PSEUDO = {
  zh: [
    '检查：形状 ID 唯一、层名非空、整数 DBU、x0 < x1、y0 < y1；space 规则的限值是非负整数',
    'V ← []（违规记录）',
    'for 规则表里每条 space 规则 r（按顺序）：',
    '    S ← r.layer 层上的形状（按输入顺序）',
    '    for 每一对 i < j（a = S[i]，b = S[j]，每对只比一次）：',
    '        if 不满足 a.y0 < b.y1 且 b.y0 < a.y1：跳过（y 区间不重叠，相接也不算）',
    '        gap ← b.x0 − a.x1（若 a.x1 ≤ b.x0，a 在左）；a.x0 − b.x1（若 b.x1 ≤ a.x0）；否则 0（x 区间重叠）',
    '        if gap < r.limit：V 追加 {r.id, r.layer, [左, 右], gap, r.limit}（等于限值是允许的）',
    'return V（为空也是一个有效结果）',
  ],
  en: [
    'validate: unique shape ids, nonempty layers, integer DBU, x0 < x1, y0 < y1; space limits are nonnegative integers',
    'V ← [] (violation records)',
    'for each space rule r in the deck (in order):',
    '    S ← shapes on layer r.layer (in input order)',
    '    for each pair i < j (a = S[i], b = S[j], each pair once):',
    '        if not (a.y0 < b.y1 and b.y0 < a.y1): skip (y intervals do not overlap; touching does not count)',
    '        gap ← b.x0 − a.x1 (if a.x1 ≤ b.x0, a on the left); a.x0 − b.x1 (if b.x1 ≤ a.x0); else 0 (x intervals overlap)',
    '        if gap < r.limit: append {r.id, r.layer, [left, right], gap, r.limit} to V (equal to the limit is allowed)',
    'return V (an empty list is a valid result)',
  ],
};
/** Plain-language notes for each line (lesson section 03 and slides). */
export const PSEUDO_NOTES = {
  zh: [
    '<b>第 1 行</b>：先检查再比较。宽或高为 0、坐标颠倒、小数、ID 重复、限值为负或是小数，都<b>报错</b>并说明原因；不调换端点、不截断小数。',
    '<b>第 2 行</b>：一个空列表，用来收集违规记录。最后它可能仍是空的，那表示“在这个模型里没有违规”，不是“检查失败”。',
    '<b>第 3 行</b>：规则彼此独立。两条规则都管 M1 时，同一对形状可以在两条规则下各出一条记录，不合并。宽度、包含等其他类型的规则只作背景，这一课不检查。',
    '<b>第 4 行</b>：按规则的层筛出形状。别的层的形状不参与，哪怕它们离得很近：不同层之间的间距是另一类规则。',
    '<b>第 5 行</b>：两重循环只取 i < j：每个无序对比一次，不和自己比，也不会把 A–B、B–A 算两遍。n 个形状一共 n(n−1)/2 对。',
    '<b>第 6 行</b>：只有 y 区间<b>严格</b>重叠的两块，才有“左右相对”的边。y 区间只在边界相接（比如一块到 y = 2 为止，另一块从 y = 2 开始），这个参考模型会跳过。源代码里这个判断叫 <code>projects_overlap_x</code>，名字容易误导：它比较的是 y。',
    '<b>第 7 行</b>：间距是<b>边到边</b>的水平距离：左边那块的右边 x1 到右边那块的左边 x0。不是中心距离，也不会是负数；两块左右贴住时第一个分支给出 0，x 区间重叠时走第三个分支，也是 0。',
    '<b>第 8 行</b>：严格小于限值才算违规；等于限值是允许的。记录里两个 ID 按 x0 从小到大排（相同就按输入顺序），评分时按集合比较，不看列表顺序。',
    '<b>第 9 行</b>：所有规则、所有的对都比完，算法就结束。返回的列表是这个模型下的全部违规。',
  ],
  en: [
    '<b>Line 1</b>: validate before comparing. Zero width or height, reversed bounds, fractions, duplicate ids, negative or fractional limits are <b>errors</b> with a reason; nothing is swapped or truncated.',
    '<b>Line 2</b>: an empty list for the violation records. It may still be empty at the end: that means "no violations in this model", not "the check failed".',
    '<b>Line 3</b>: rules are independent. When two rules cover M1, one pair can produce one record under each rule; they are not merged. Width, enclosure and other rule types are context only in this lesson.',
    '<b>Line 4</b>: keep the shapes on the rule\'s layer. Shapes on other layers take no part even when they are close: spacing between layers is a different kind of rule.',
    '<b>Line 5</b>: the double loop takes i < j only: each unordered pair once, never a shape with itself, never A–B and B–A twice. n shapes give n(n−1)/2 pairs.',
    '<b>Line 6</b>: only two shapes whose y intervals overlap <b>strictly</b> have facing left/right sides. Intervals that only touch (one ends at y = 2, the other starts at y = 2) are skipped by this reference model. The source calls this test <code>projects_overlap_x</code>, a misleading name: it compares y.',
    '<b>Line 7</b>: the gap is the <b>edge-to-edge</b> horizontal distance: from the right side x1 of the left shape to the left side x0 of the right shape. Never a centre distance, never negative; touching sides give 0 through the first branch, and overlapping x intervals give 0 through the third.',
    '<b>Line 8</b>: only strictly less than the limit is a violation; equal is allowed. The two ids in a record are ordered by x0 (ties keep input order); grading compares records as a set, not by list position.',
    '<b>Line 9</b>: when every rule and every pair has been compared, the algorithm stops. The list is every violation under this model.',
  ],
};

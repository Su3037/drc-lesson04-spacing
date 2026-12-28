# Assignment

| | |
|---|---|
| Course repository | [yongfu-li/eda-learning](https://github.com/yongfu-li/eda-learning) (pinned `003bcd49e3794e6cfd2680181cdbd347d673ad07`) |
| Issue | [#95 · DRC for EDA - Lesson 4](https://github.com/yongfu-li/eda-learning/issues/95) (open, assigned to Su3037, empty body, no comments when checked on 2026-12-28) |
| Catalog entry | `platform/assets/catalog.json`: course `learn_drc`, lesson `04`, slug `spacing-checker` → module `courses/learn_drc/module01-05-spacing-checker` (the catalog counts the introduction as lesson 01; the module is not inferred from its directory prefix) |
| Topic | Same-layer horizontal spacing check for rectangles whose y intervals overlap: deterministic pair enumeration, `gap < limit` |
| Repository | [Su3037/drc-lesson04-spacing](https://github.com/Su3037/drc-lesson04-spacing) |
| Website | <https://su3037.github.io/drc-lesson04-spacing/> |
| Phone entry | <https://su3037.github.io/drc-lesson04-spacing/?view=mobile&lang=zh#films> |

## Scope

Taught exactly: the reference model in `model-spec.md` (integer rectangles, same-layer `space` rules, unordered pairs
`i < j`, strict y overlap, three gap branches, `gap < limit`, structured records). Taught as limits, not as features:
vertical spacing, corner (Euclidean) distance, area overlap as a separate diagnostic, width/enclosure/notch rules,
polygons, sweep-line acceleration, foundry decks. The lesson never says a layout is "safe"; a clean result means
"no violations in this reference model".

The companion LVS lesson (#104) is a separate project and is not touched here. No issue was commented on, reopened or
closed. `submission-draft.md` holds a draft message that is posted only if the owner decides to.

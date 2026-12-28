# Python practice · DRC Lesson 04 · Same-layer horizontal spacing

Fill in the TODOs in `spacing_starter.py` (`y_overlap`, `horiz_gap`, `check_spacing`; optionally `trace_spacing`),
then run:

    python3 check.py                                          # your code
    python3 check.py --module reference/spacing_reference.py  # the reference solution

The expected values in `fixtures/cases.json` were generated from the lesson's JavaScript model (`site/js/domain.js`,
by `tools/py_cases.mjs`), and the small cases were checked by hand. Violation records are compared as a set (the
list order is not graded), but each record must have the right rule, layer, pair, left/right order, gap and limit.
Malformed layouts must raise `ValueError`; nothing may be truncated or fixed silently.

Only the Python standard library is needed (Python 3.9 or newer). The same files run in the browser on the lesson
page (section 08, "Online Python"), with nothing installed.

Code: MIT. Text: CC BY 4.0. See the repository's LICENSE files.

"""Compose docs/style-lock/compare-<width>.jpg from the section screenshots made by scripts/style-lock.mjs:
left baseline, right this lesson, one row per section (top 1100 px of each section), then delete the raw PNGs."""
from pathlib import Path
from PIL import Image

D = Path(__file__).resolve().parents[1] / "docs/style-lock"
SECS = ["hero", "lesson", "films", "lab", "python"]
for w in (1440, 1024, 390):
    col = 620 if w > 400 else 300
    rows = []
    for s in SECS:
        pair = []
        for who in ("baseline", "lesson"):
            im = Image.open(D / f"_{who}-{w}-{s}.png").convert("RGB")
            im = im.crop((0, 0, im.width, min(im.height, 1100 if w > 400 else 1500)))
            pair.append(im.resize((col, round(im.height * col / im.width))))
        h = max(p.height for p in pair)
        row = Image.new("RGB", (col * 2 + 30, h + 20), "white")
        row.paste(pair[0], (0, 10)); row.paste(pair[1], (col + 30, 10))
        rows.append(row)
    out = Image.new("RGB", (rows[0].width, sum(r.height for r in rows)), "white")
    y = 0
    for r in rows:
        out.paste(r, (0, y)); y += r.height
    out.save(D / f"compare-{w}.jpg", quality=82)
for p in D.glob("_*.png"):
    p.unlink()
print("ok")

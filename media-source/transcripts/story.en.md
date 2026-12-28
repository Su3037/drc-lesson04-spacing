# Popular science · Between two wires

Caption transcript of the music-cut film (no narration). Times match site/data/films/story.clock.en.json.

## Gaps in a layout

### Gaps in a layout `s01` (00:00:00.000)

- A chip layout: layers of metal, drawn as rectangles.
- The gaps between them matter as much as the shapes.

### Too close, and they join `s02` (00:00:10.750)

- Two shapes on one layer that are too close may join when made.

## I · A ruler

### A spacing rule `s03` (00:00:17.410)

- So each layer has a spacing rule:
- for example S.M1: spacing on M1 must not be less than 2.
- a checker must find every pair that is too close.

### Spacing checker `s04` (00:00:32.030)


### Edge to edge `s05` (00:00:40.600)

- It measures edge to edge: from A's right side to B's left side.
- Not the distance between the centres.

## II · Pair by pair

### The first pair `s06` (00:00:49.060)

- A and B: gap 1, less than 2.

### Every pair `s07` (00:00:53.300)

- A and C: gap 6, allowed.
- B and C: gap 2, equal to the limit,
- allowed too.

### The result `s08` (00:01:03.150)

- Three pairs, one violation: A–B.

## III · What it cannot see

### One above the other `s09` (00:01:08.200)

- E sits right above B.
- Their y intervals do not overlap,
- so this rule does not measure them.

### Diagonal neighbours `s10` (00:01:20.160)

- Two shapes close on a diagonal
- are skipped by this model too.
- "No violation found"
- does not mean "safe to make".

## IV · A repair

### Exactly equal `s11` (00:01:37.190)

- Gap equal to the limit: allowed.

### Move B `s12` (00:01:42.500)

- Move B right by 1:
- A–B becomes 2, fixed,
- but B–C becomes 1.
- After every edit, recheck every pair.

### Move them together `s13` (00:01:59.270)

- Move B and C together:
- no pair is below 2,
- the rule unchanged, only the geometry.

## V · Next

### Next `s14` (00:02:14.160)

- That is the spacing checker:
- pick the layer by the rule,
- compare each pair once,
- measure only when y overlaps,
- edge to edge, strictly less to count.
- An empty list is an answer too.

### To the lab `s15` (00:02:50.600)

- Go to the lab and measure your own layout.
- Music: We Never (Remix) · Hi Noise / Qiucheng

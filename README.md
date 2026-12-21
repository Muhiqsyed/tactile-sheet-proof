# Tactile Sheet Proof

An offline browser demo for designers reviewing raised-dot and stroke artwork before a trial emboss. Compare clearances, select a finding to see its closest points, then download a reproducible evidence sheet. A project can pass this check and still be difficult to read by touch.

## Try it in a minute

1. Download or clone the files and open **index.html** in a modern browser. On Windows, double-click the file or use `start index.html` from Command Prompt. No installation, server or account is needed to try it.
2. The initial sample has four findings: two labels close to a line, an undeclared branch junction, and a raised mark close to the sheet edge.
3. Choose **Load revised sample**. The sample separates the labels, explicitly groups the intended route junction and moves the edge mark inward. At 2 mm the report should read **4 resolved · 0 remaining · 0 new**.
4. Select a finding to see its evidence. **Download evidence (JSON)** includes both input sheets, the threshold, finding keys, signed gaps and witness coordinates.
5. Try setting the minimum gap to zero. Comparison is rejected and export is blocked until a valid proof is produced.

## Run and test from source

From this repository directory in Windows PowerShell, macOS Terminal or Linux:

```text
node build.cjs
node --test test/geometry.test.cjs
```

Use Node.js 18+ for build and tests. No package installs, credentials, Python or external dependencies. The built HTML is self-contained. The underlying geometry, UI and style are in `src/`; `fixtures/` holds synthetic data.

## Input format

The sheet has width and height in mm and a list of marks. Each mark needs a unique lowercase ID, centre point `a`, and radius `r`. A mark with a second point `b` is a round-ended stroke; without it, the mark is a dot. This example has one of each:

```json
{"width":60,"height":40,"marks":[{"id":"dot-a","a":[15,15],"r":0.9},{"id":"path-a","a":[8,20],"b":[52,20],"r":0.8}]}
```

Two marks with the same explicit nonempty `group` may intentionally touch each other, so pair checks skip them; edge checks still apply. Use stable IDs and only group intentional joins. The before/after report compares by mark pair or mark/edge identity, not array position.

## Geometry and limitations

For each pair of centreline segments, crossing yields zero; otherwise the minimum is an endpoint-to-segment projection. Dots are zero-length centreline segments. Subtract both radii to get a signed gap indicator (not a penetration-depth measurement). For each sheet edge, use the nearer segment endpoint’s signed distance to that edge minus its radius. The tolerance around the specified threshold is 1e-8 mm for floating-point comparisons. This bounded prototype accepts at most 250 marks per sheet.

This checks simplified untransformed 2D geometry. It does not translate braille, understand textures or materials, predict dot-height effects or establish compliance with any accessibility or embossing standard. Validate actual objects with tactile readers and applicable guidance before production. Distances are reported from the supplied dimensions, not from physical samples.

AI-assisted portfolio demonstration with fictional sample artwork. No external requests, user data collection, or account access.

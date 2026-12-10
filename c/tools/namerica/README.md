# North of Mexico (c/namerica.html)

Builds `c/data/namerica.json` from the scan of a two-page map of the native languages north of Mexico
(`americas.png`, 2480×3508, not in the repository; point `SCAN` at it). Run from this folder, in order:

1. `edges.py` – line mask (black-hat) and colour edges of the scan.
2. `fit.py`, `chamfer3.py poly 12`, `chamfer4.py poly 12` – fit both pages to one polyconic projection by matching
   their coastlines to Natural Earth 50m, then tie the cut between the pages together → `fit_poly_seam.json`.
3. `ws.py` – seeded watershed: one seed per language in `seeds.py` (pixel positions on the scan) → `ws.npy`.
4. `build.py` – resample both pages into one raster in the fitted projection, trimmed to Natural Earth land and lakes.
5. `export.py` – polygons, colours from the scan, neighbours, Glottolog entries (`gc.py`; Glottolog CLDF in `gl/`),
   Natural Earth land, lakes and borders (`ne/`) → `namerica.json`.

Seeds and Glottolog codes are hand-set; fix a misplaced area by moving its seed in `seeds.py` and rerunning 3–5.

# Jurchen glyph images (Ming vocabulary forms)

One 128 × 128 PNG (black ink on a transparent background) per Unicode 18.0 Jurchen character, named by
code point (`18E00.png` … `19191.png`), for use where no Unicode Jurchen font is available (e.g. `=IMAGE()` in
Google Sheets). All 914 characters have an image; `index.json` gives the source of each.

- The glyphs are the scanned forms of BabelStone's fonts *Jurchen Berlin* (Staatsbibliothek zu Berlin copy of the
  Sino-Jurchen Vocabulary, 719 → 699 used) and *Jurchen Toyo Bunko* (東洋文庫 copy, 19), by Andrew West
  (https://www.babelstone.co.uk/Fonts/JurchenScan.html), free for personal and commercial use. They were taken from
  the B / TB columns of Table 6 in WG2 N5207 (L2/23-068, *Towards an Encoding of the Jurchen Script*), whose rows
  were matched to Unicode code points through the Jin Qizong 1984 references in the Unicode 18.0 code chart.
- They show the Ming dynasty manuscript forms, which can differ from the Jin dynasty reference glyphs of the
  Unicode chart.
- The other 196 (`"Unicode chart"` in `index.json`) have no scan: they are not in the Sino-Jurchen Vocabulary
  (attested only in Jin inscriptions or in the Huashiya inscription), or are variants that Unicode encodes
  separately while N5207 counted them as one character, where the scan went only to the variant it matches. Their
  images are cropped from the reference glyphs of the Unicode 18.0 code chart for U+18E00–U+19191 (rendered at
  600 dpi), so they are typeset Jin-style forms rather than manuscript scans.

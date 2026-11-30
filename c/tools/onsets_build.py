# Build c/data/onsets.json for the Old Chinese onsets page (c/onsets.html).
#
# The rows below transcribe the correspondence tables of Baxter & Sagart 2014, Old Chinese: A New Reconstruction,
# ch. 4 (Tables 4.27–4.83), plus a few combinations given only in the text (marked with a section number).
# Columns: source, OC onset as written in the book, MC, Proto-Mǐn, Vietnamese, Proto-Hmong-Mien.
#   MC: comma-separated reflexes in Baxter's notation; a reflex may carry a condition after a colon:
#       F = before front vowels, E / W = eastern / western dialect, alt = one of two outcomes (~),
#       pred = predicted, no example ([…] in the book), ? = uncertain. "—" = no clear example.
# Each row is expanded to cells (main initial × preinitial × type A/B × medial *-r-). A row written with "(ˤ)"
# covers both types; with "ˤ" type A only; with neither, type B only. A row without "r" also covers *-r- unless
# another row of the same table names *-r- for that initial. The most specific row wins.
#
# Usage: python3 onsets_build.py ../data/onsets.json
import json, re, sys

ROWS = r"""
4.27|*p(ˤ)-|p|*p|b- [ɓ] H|*p
4.27|*tˤ-|t|*t|đ- [ɗ] H|*t
4.27|*t(ˤ)r-|tr|*t|—|*tr
4.27|*t-|tsy|*tš|ch- [tɕ] H|*c
4.27|*ts(ˤ)-|ts|*ts|t- [t] H|*ts
4.27|*ts(ˤ)r-|tsr|*ts ~ *tš|—|—
4.27|*s(ˤ)-|s|*s|t- [t] H|—
4.27|*s(ˤ)r-|sr|*s ~ *š|—|—
4.27|*k(ʷ)ˤ-|k|*k|c- ~ k- [k] H|*q
4.27|*k(ʷ)-|k, tsy:F|*k|c- ~ k- [k] H|*kj
4.27|*q(ʷ)(ˤ)-|'|*ʔ|—|*ʔ
4.27|*ʔ(ʷ)(ˤ)-|'|*ʔ|—|*ʔ
4.28|*pʰ(ˤ)-|ph|*ph|ph- [f] H|—
4.28|*tʰˤ-|th|*th|—|—
4.28|*tʰ(ˤ)r-|trh|*th|—|—
4.28|*tʰ-|tsyh|*tšh|th- [tʰ] H|—
4.28|*tsʰ(ˤ)-|tsh|*tsh|th- [tʰ] H|—
4.28|*tsʰ(ˤ)r-|tsrh|*tsh|—|—
4.28|*k(ʷ)ʰˤ-|kh|*kh|kh- [x] H|—
§4.3.2|*k(ʷ)ʰ-|kh|*kh|—|—
4.28|*q(ʷ)ʰˤ-|x|*x ~ *kh|—|—
4.28|*q(ʷ)ʰr-|trh:E, x:W|*x ~ *kh|—|—
4.28|*q(ʷ)ʰ-|x, sy:F|*x ~ *kh|—|—
4.29|*b(ˤ)-|b|*b|b- [ɓ] L|*b
4.29|*dˤ-|d|*d|đ- [ɗ] L|—
4.29|*d(ˤ)r-|dr|*d|đ- [ɗ] L|—
4.29|*d-|dzy|*dž|—|—
4.29|*dz(ˤ)-|dz|*dz|—|*dz
4.29|*dz(ˤ)r-|dzr|*dz|—|—
4.29|*g(ʷ)ˤ-|h|*ɦ|—|—
4.29|*g(ʷ)-|g, dzy:F|*g|—|—
4.29|*ɢ(ʷ)ˤ-|h|*ɦ|—|—
4.29|*ɢ-|y|*∅|—|*j
4.29|*ɢr-|y|*z|—|—
4.29|*ɢʷ-|hj, y:F|*∅|—|*w
4.30|*m(ˤ)-|m|*m|m- [m] L|*m-
4.30|*nˤ-|n|*n|n- [n] L|—
4.30|*n(ˤ)r-|nr|*n|n- [n] L|—
4.30|*n-|ny|*ń|—|pHmong *ɲ-
4.30|*ŋ(ʷ)ˤ-|ng|*ŋ|ng- [ŋ] L|*ŋ-
4.30|*ŋ(ʷ)-|ng, ny:F|*ŋ|ng- [ŋ] L|*ŋ-
4.30|*lˤ-|d|*d ~ *l|*l- [l] L|*lj- ~ *d-
4.30|*l(ˤ)r-|dr|*d ~ *l|*l- [l] L|*ɢl-
4.30|*l-|y|*∅|—|*l-
4.30|*r(ˤ)-|l|*l|*r- [z] L|pMien *r-
4.31|*m̥(ˤ)-|xw:E, x:W|*x|—|—
4.31|*n̥ˤ-|th:E, x:W|*th|—|—
4.31|*n̥(ˤ)r-|trh:E, x:W|*th|—|—
4.31|*n̥-|sy:E, x:W|*tšh|—|—
4.31|*ŋ̊ˤ-|—|—|—|—
4.31|*ŋ̊-|x:E, sy:F, x:W|*x?, *tšh F|—|—
4.31|*l̥ˤ-|th:E, x:W|*th|l- [l] H|*hl
4.31|*l̥(ˤ)r-|trh:E, x:W|*th|—|—
4.31|*l̥-|sy:E, x:W|*tšh|th- [tʰ] H|—
4.31|*r̥ˤ-|th:E, x:W|*th|—|—
4.31|*r̥-|trh:E, x:W, sy:F|—|th- [tʰ] H|—
4.32|*N.p(ˤ)-|b|*b|b- [ɓ]|—
4.32|*N.tˤ-|d|*d|đ- [ɗ]|—
4.32|*N.t(ˤ)r-|dr|*d|đ- [ɗ]|*ndzj-
4.32|*N.t-|dzy|*dž|—|—
4.32|*N.ts(ˤ)-|dz|*dz|—|—
4.32|*N.ts(ˤ)r-|dzr|—|—|—
4.32|*N.k(ʷ)ˤ-|h|*ɦ|—|*NK-, *ɴɢ-
4.32|*N.k(ʷ)-|g|*g|c- [k]|—
4.32|*N.q(ʷ)ˤ-|h|—|—|—
4.32|*N.q-|y|—|—|—
4.32|*N.qʷ-|hj, y:F|—|—|—
4.33|*N.pʰ(ˤ)-|b:pred|[*b]|[b- H, b- L]|—
4.33|*N.tʰ(ˤ)-|d:pred|[*d]|[đ- H, đ- L]|—
4.33|*N.tsʰˤ-|dz:pred|[*dz]|[t- H, t- L]|—
4.33|*N.tsʰ-|dz|*dz|[t- H, t- L]|*ntshj-
4.33|*N.kʰˤ-|h:pred|—|—|—
4.33|*N.kʰ-|g|*g|[c- H, c- L]|*ŋkh-
4.33|*N.qʰ(ˤ)-|ng|—|—|—
§4.4.1.3|*N.ɢ(ʷ)(ˤ)-|ng|—|—|—
4.34|*N.rˤ-|d|—|—|—
4.34|*N.r-|y|*z|—|—
4.36|*m.p(ˤ)-|b|*bh|v- [v]|—
4.36|*m.tˤ-|d|*dh|d- [z]|—
4.36|*m.t(ˤ)r-|dr|*dh|d- [z]|—
4.36|*m.t-|dzy|*džh|—|*ntj-, *ɲɟ-
4.36|*m.ts(ˤ)-|dz|[*dzh]|—|—
4.36|*m.k(ʷ)ˤ-|h|*ɣ|g- [ɣ]|—
4.36|*m.k(ʷ)-|g|*gh|—|—
4.36|*m.q(ʷ)ˤ-|h|—|—|—
4.36|*m.q-|y|*ɣ|—|—
4.37|*m.pʰ(ˤ)-|b|—|—|—
4.37|*m.tʰˤ-|d|—|—|—
4.37|*m.tʰ(ˤ)r-|dr|—|—|—
4.37|*m.tʰ-|dzy|—|—|—
4.37|*m.tsʰ(ˤ)-|dz|—|—|—
4.37|*m.kʰˤ-|h:pred|—|—|—
4.37|*m.kʰ-|g:pred|—|—|—
4.37|*m.qʰr-|ng|—|—|*ŋgl-
4.37|*m.qʰ-|ng|—|—|—
4.38|*m.b(ˤ)-|b|*bh|—|*mb-
4.38|*m.dˤ-|d|*dh|—|—
4.38|*m.d-|dzy|*džh|—|—
4.38|*m.dz(ˤ)-|dz:?|—|—|—
4.38|*m.g(ʷ)ˤ-|h|*ɣ|—|*ɴɢ-
4.38|*m.g(ʷ)-|g|*gh|—|—
4.38|*m.ɢ(ʷ)ˤ-|ng|*ŋ|ng- [ŋ]|—
4.39|*m.n(ˤ)-|m|—|—|—
4.39|*m.ŋ(ˤ)-|m|—|—|—
4.39|*m.lˤ-|y|—|—|—
4.39|*m.l(ˤ)r-|dr|—|—|—
4.39|*m.l-|zy|*džh|—|*mbl-
4.39|*m.rˤ-|d, m:alt|—|—|—
4.39|*m.r-|y, m:alt|*z|—|—
4.40|*m.r̥-|trh:?|—|—|? *ntshj-
4.41|*s.tˤ-|ts|*ts|d- [z]|*ts-
4.41|*s.t(ˤ)r-|tsr|*ts|—|—
4.41|*s.t-|sy|*tš|—|—
4.41|*s.ts-|s|—|—|—
4.41|*s.kˤ-|k|*k (N. Mǐn x/h)|g- [ɣ]|*q-; *sj- F
4.41|*s.k-|k, sy:F|—|—|—
4.41|*s.qr-|tsr|—|—|—
4.41|*s.q-|s|*s|—|—
4.42|*s.tʰˤ-|tsh|—|—|—
4.42|*s.tʰ(ˤ)r-|tsrh|—|—|—
4.42|*s.tʰ-|sy|*tšh|—|*sj-
4.42|*s.tsʰ(ˤ)-|s|*tsh|—|—
4.42|*s.kʰ-|sy:F|—|—|—
4.42|*s.qʰ(ˤ)r-|sr, tsrh:alt|—|—|—
4.42|*s.qʰ(ˤ)-|s, tsh:alt|—|—|pMien *x-
4.43|*s.b-|dz|*dzh|—|—
4.43|*s.d-|z|*dzh|—|—
4.43|*s.g-|g, zy:F|—|—|—
4.43|*s.ɢ(ʷ)-|z|—|—|—
4.43|*s.ɢr-|zr|—|—|—
4.44|*s.m(ˤ)-|s|—|—|—
4.44|*s.nˤ-|s|—|—|—
4.44|*s.n-|s|*tsh|—|—
4.44|*s.lˤ-|s|—|—|—
4.44|*s.l-|s|*tsh|—|—
4.44|*s.ŋ(ˤ)-|s|—|—|—
4.45|*s.m(ˤ)r-|sr|—|—|—
4.45|*s.n(ˤ)r-|sr|—|—|—
4.45|*s.l(ˤ)r-|dzr|*dh?|—|—
4.45|*s.ŋ(ˤ)r-|sr|*š|—|—
4.45|*s.r(ˤ)-|sr|*š ~ *s|—|—
4.46|*s.n̥(ˤ)-|tsh|*tsh|—|—
4.46|*s.l̥(ˤ)-|tsh|—|—|—
4.46|*s.l̥(ˤ)r-|tsrh|*th|—|—
4.46|*s.r̥ˤ-|tsh|—|—|—
4.46|*s.r̥-|tsrh|—|—|—
4.48|*p.k(ˤ)-|p|—|—|—
4.49|*t.p-|tsy|—|—|—
4.49|*t.k-|tsy|*tš|g- [ɣ] H|*k-
4.49|*t.k(ˤ)r-|tr|*t|—|—
4.49|*t.qˤ-|t|—|—|—
4.49|*t.q-|tsy|—|—|*tj-
4.50|*k.t-|tsy|*tš|gi- [z] H|—
4.50|*k.ʔ(ˤ)-|k|*k|—|*ʔ-
4.51|*p.qʰ(ˤ)-|ph|—|—|—
4.52|*t.kʰ(ˤ)r-|trh|—|—|—
4.52|*t.kʰ-|tsyh|*tšh ~ *kh|—|—
4.52|*t.qʰ-|tsyh|—|x- [s]|pHmong *tshj-
4.53|*k.pʰ(ˤ)-|khw|—|—|—
4.54|*t.g-|dzy|*dž|—|—
4.55|*k.d(ˤ)r-|dr|*dh|—|—
4.55|*k.d-|dzy, g:alt|—|—|—
4.55|*k.dzˤ-|dz|*dzh|—|—
4.55|*k.dzr-|dzr|*dzh|—|—
4.56|*p.r(ˤ)-|l, p:alt|*lh|—|—
4.57|*t.nˤ-|t, n:alt|—|—|—
4.57|*t.n(ˤ)r-|tr|—|—|—
4.57|*t.n-|tsy|—|—|—
4.57|*t.lˤ-|t|*t|—|—
4.57|*t.l-|tsy|—|—|—
4.58|*k.m(ˤ)-|m, k:alt|—|m- [m] H|—
4.58|*k.n-|ny|*nh|—|—
4.58|*k.ŋ(ˤ)-|ng, k:alt|—|—|—
4.58|*k.l(ˤ)-|k|*k|—|—
4.58|*k.r(ˤ)-|l|*lh|s- [ʂ]|*kl-
4.59|*p.r̥(ˤ)-|ph|—|—|—
4.60|*t.l̥-|tsyh|*tšh?|—|—
4.61|*k.m̥(ˤ)-|kh|—|—|—
4.61|*k.r̥(ˤ)-|kh|—|—|—
4.63|*C.p(ˤ)-|p|*p|v- [v] H|—
4.63|*C.tˤ-|t|*t|d- [z] H|—
4.63|*C.t(ˤ)r-|tr|*t|d- [z] H|*tr-
4.63|*C.t-|tsy|*tš|gi- [z] H|—
4.63|*C.ts(ˤ)-|ts|*ts|gi- [z] H|—
4.63|*C.s(ˤ)-|s, ts:alt|*s, *tsh|r- [z] H|—
4.63|*C.k(ˤ)-|k|*k|g- [ɣ] H|*k-
4.63|*C.q(ˤ)-|k|*k|g- [ɣ] H|—
4.64|*C.qʰ(ˤ)-|kh|*kh|—|—
4.65|*C.b(ˤ)-|b|*bh|—|—
4.65|*C.dˤ-|d|*dh|—|—
4.65|*C.d-|dzy|*džh|—|—
4.65|*C.dz(ˤ)-|dz|*dzh|—|—
4.65|*C.g(ʷ)ˤ-|h|*ɣ|—|—
4.65|*C.g(ʷ)-|g|*gh|—|*ɟ-
4.65|*C.ɢ(ʷ)ˤ-|h|*ɣ|—|—
4.65|*C.ɢ-|g|*gh|—|—
4.65|*C.ɢʷ-|hj|*ɣ|—|*w-
4.66|*C.m(ˤ)-|m|*mh|m- [m] H|*hm-
4.66|*C.nˤ-|n|*nh|—|*hn-, *hɲ- F
4.66|*C.n-|ny|*nh|nh- [ɲ] H|—
4.66|*C.ŋ(ˤ)-|ng|*ŋh|ng- [ŋ] H|*hɲ- F
4.66|*C.lˤ-|d|*dh|—|*ɢl-
4.66|*C.l(ˤ)r-|dr|*dh|—|pMien *ɢlj-
4.66|*C.r(ˤ)-|l|*lh|r- [z] H|*hl-, *r-
4.67|*Nə.p(ˤ)-|p|*-p|—|*mp-
4.67|*Nə.ts(ˤ)-|ts|*-ts|—|*nts-
4.68|*Nə.kʰ(ˤ)-|kh|—|—|*ŋk(h)-
4.68|*Nə.qʰ(ˤ)r-|trh|—|—|*ntsh-
4.69|*Nə.gˤ-|h|*-g|—|*ɴɢ-
4.70|*Nə.r(ˤ)-|l|—|—|*ŋgr- (?)
4.71|*mə.p(ˤ)-|p|—|—|*mp-
4.71|*mə.tˤ-|t|*-t|—|*nt
4.71|*mə.ts(ˤ)-|ts|—|—|*nts-
4.71|*mə.k(ˤ)-|k|*-k|—|*ŋkj-
4.71|*mə.qr-|'|—|—|*ŋkl-
4.72|*mə.pʰ(ˤ)-|ph|—|—|*mp-
4.72|*mə.tʰ-|tsyh|—|—|*nthj-
4.73|*mə.b(ˤ)-|b|*-b|v- [v] L|*mb-
4.73|*mə.d(ˤ)r-|dr|*-d|—|*nd-
4.73|*mə.dz(ˤ)-|dz|*-dz|—|*ndz-
4.73|*mə.gˤ-|h|*-g|—|—
4.74|*mə.nˤ-|n|—|—|—
4.74|*mə.r(ˤ)-|l|*-d|—|—
4.74|*mə.l-|zy|*-dž|—|—
4.75|*mə.l̥ˤ-|th|—|—|*nt-
4.76|*sə.d-|zy|*-dž|—|—
4.76|*sə.ɢ-|z|*-dz|—|*ɢ-
4.77|*sə.l-|z|*-dz|gi- [z]|—
4.78|*kə.dˤ-|d|*-d|d- [z] L|—
4.78|*kə.dz(ˤ)-|—|*-dz|—|—
4.79|*kə.nˤ-|n|*n|—|—
4.79|*kə.r(ˤ)-|l|*l|—|—
4.79|*kə.lˤ-|d|*-d|—|*kl-
§4.5.4.3|*kə.n̥-|sy|—|—|—
4.80|*Cə.p(ˤ)-|p|*-p|—|*p-
4.80|*Cə.tˤ-|t|*-t|—|—
4.80|*Cə.t(ˤ)r-|tr|*-t|—|—
4.80|*Cə.ts(ˤ)-|ts|*-ts|—|—
4.80|*Cə.s(ˤ)-|s|—|r- [z] H|—
4.80|*Cə.s(ˤ)r-|sr|—|r- [z] H|—
4.80|*Cə.k(ˤ)-|k|*-k|g(h)- [ɣ] H|*q-, *k-
4.80|*Cə.q(ˤ)-|'|—|g(h)- [ɣ] H|—
4.81|*Cə.b(ˤ)-|b|*-b|—|—
4.81|*Cə.d(ˤ)-|d|*-d|—|—
4.81|*Cə.d(ˤ)r-|dr|*-d|—|—
4.81|*Cə.d-|dzy|*-dž|—|—
4.81|*Cə.dzˤ-|dz|*-dz|—|—
4.81|*Cə.dz(ˤ)r-|dzr|*-dz|—|—
4.81|*Cə.gˤ-|h|*-g|—|*ɦ-
4.81|*Cə.g-|g|*-g|—|—
4.81|*Cə.ɢ-|y|*-dž|—|—
4.83|*Cə.n(ˤ)r-|nr|—|—|—
4.83|*Cə.lˤ-|d|*-d|—|*d-
4.83|*Cə.l(ˤ)r-|dr|*-d|—|—
4.83|*Cə.l-|zy|*-dž|x- [s] L|—
4.83|*Cə.r(ˤ)-|l|*-d|—|—
"""

# ---------------------------------------------------------------- OC initials and preinitials
INITS = [  # symbol, place, manner
    ('p', 'labial', 'vl'), ('pʰ', 'labial', 'asp'), ('b', 'labial', 'vd'), ('m', 'labial', 'nas'), ('m̥', 'labial', 'vlres'),
    ('t', 'dental', 'vl'), ('tʰ', 'dental', 'asp'), ('d', 'dental', 'vd'), ('n', 'dental', 'nas'), ('n̥', 'dental', 'vlres'),
    ('l', 'liquid', 'res'), ('l̥', 'liquid', 'vlres'), ('r', 'liquid', 'res'), ('r̥', 'liquid', 'vlres'),
    ('ts', 'sibilant', 'vl'), ('tsʰ', 'sibilant', 'asp'), ('dz', 'sibilant', 'vd'), ('s', 'sibilant', 'fric'),
    ('k', 'velar', 'vl'), ('kʰ', 'velar', 'asp'), ('g', 'velar', 'vd'), ('ŋ', 'velar', 'nas'), ('ŋ̊', 'velar', 'vlres'),
    ('kʷ', 'labiovelar', 'vl'), ('kʷʰ', 'labiovelar', 'asp'), ('gʷ', 'labiovelar', 'vd'), ('ŋʷ', 'labiovelar', 'nas'), ('ŋ̊ʷ', 'labiovelar', 'vlres'),
    ('q', 'uvular', 'vl'), ('qʰ', 'uvular', 'asp'), ('ɢ', 'uvular', 'vd'),
    ('qʷ', 'labiouvular', 'vl'), ('qʷʰ', 'labiouvular', 'asp'), ('ɢʷ', 'labiouvular', 'vd'),
    ('ʔ', 'glottal', 'vl'), ('ʔʷ', 'glottal', 'vl'),
]
PRES = [('', 'none'), ('N', 'tight'), ('m', 'tight'), ('s', 'tight'), ('p', 'tight'), ('t', 'tight'), ('k', 'tight'), ('C', 'tight'),
        ('Nə', 'loose'), ('mə', 'loose'), ('sə', 'loose'), ('kə', 'loose'), ('Cə', 'loose')]
INIT_SET = {i for i, _, _ in INITS}

def expand_init(s):
    """'k(ʷ)ʰ' -> ['kʰ', 'kʷʰ'], 'ʔ(ʷ)' -> ['ʔ', 'ʔʷ']"""
    if '(ʷ)' in s:
        a, b = s.split('(ʷ)')
        return [a + b, a + 'ʷ' + b]
    return [s]

def norm_init(x):
    x = x.replace('l̥ ', 'l̥')
    if x == 'qʷʰ' or x == 'qʰʷ': return 'qʷʰ'
    if x == 'kʷʰ' or x == 'kʰʷ': return 'kʷʰ'
    return x

def parse_oc(p):
    s = p.strip().lstrip('*').rstrip('-').replace(' ', '')
    pre = ''
    m = re.match(r'^(Nə|mə|sə|kə|Cə|N|m|s|p|t|k|C)\.(.+)$', s)
    if m: pre, s = m.group(1), m.group(2)
    A = B = False
    if '(ˤ)' in s: A = B = True; s = s.replace('(ˤ)', '')
    elif 'ˤ' in s: A = True; s = s.replace('ˤ', '')
    else: B = True
    r = s.endswith('r') and s not in ('r',) and not s.endswith('r̥')
    if r: s = s[:-1]
    inits = [norm_init(x) for x in expand_init(s)]
    return pre, inits, [t for t, ok in (('A', A), ('B', B)) if ok], r, ('(ˤ)' in p)

def parse_mc(s):
    s = s.strip()
    if s in ('—', ''): return []
    out = []
    for part in s.split(','):
        part = part.strip()
        if ':' in part: i, c = part.split(':', 1)
        else: i, c = part, ''
        out.append(dict(i=i.strip(), c=c.strip()))
    return out

rows = []
for line in ROWS.strip().split('\n'):
    src, oc, mc, pmin, vn, phm = line.split('|')
    pre, inits, types, r, both = parse_oc(oc)
    rows.append(dict(src=src, oc=oc, mc=parse_mc(mc), pmin=pmin, vn=vn, phm=phm, pre=pre, inits=inits, types=types, r=r, both=both))

# which (table, pre, init) have an explicit *-r- row
has_r = {(x['src'], x['pre'], i) for x in rows if x['r'] for i in x['inits']}
cells = {}
for x in rows:
    for i in x['inits']:
        if i not in INIT_SET: print('unknown initial', i, x['oc']); continue
        for t in x['types']:
            rrs = [True] if x['r'] else ([False] if (x['src'], x['pre'], i) in has_r or i in ('r', 'r̥') else [False, True])
            for rr in rrs:
                key = (i, x['pre'], t, rr)
                spec = (2 if x['r'] == rr else 0) + (1 if not x['both'] else 0)
                if key in cells and cells[key]['spec'] >= spec: continue
                cells[key] = dict(i=i, pre=x['pre'], t=t, r=rr, mc=x['mc'], src=x['src'], oc=x['oc'],
                                  pmin=x['pmin'], vn=x['vn'], phm=x['phm'], spec=spec, implied=not x['r'] and rr)

# ---------------------------------------------------------------- MC initials (Baxter) -> 字母, 七音, 清濁
MCI = [  # baxter, 字母, class, 清濁
    ('p', '幫', '唇', '全清'), ('ph', '滂', '唇', '次清'), ('b', '並', '唇', '全濁'), ('m', '明', '唇', '次濁'),
    ('t', '端', '舌頭', '全清'), ('th', '透', '舌頭', '次清'), ('d', '定', '舌頭', '全濁'), ('n', '泥', '舌頭', '次濁'),
    ('tr', '知', '舌上', '全清'), ('trh', '徹', '舌上', '次清'), ('dr', '澄', '舌上', '全濁'), ('nr', '娘', '舌上', '次濁'),
    ('ts', '精', '齒頭', '全清'), ('tsh', '淸', '齒頭', '次清'), ('dz', '從', '齒頭', '全濁'), ('s', '心', '齒頭', '全清'), ('z', '邪', '齒頭', '全濁'),
    ('tsr', '莊', '正齒二', '全清'), ('tsrh', '初', '正齒二', '次清'), ('dzr', '崇', '正齒二', '全濁'), ('sr', '生', '正齒二', '全清'), ('zr', '俟', '正齒二', '全濁'),
    ('tsy', '章', '正齒三', '全清'), ('tsyh', '昌', '正齒三', '次清'), ('dzy', '常', '正齒三', '全濁'), ('sy', '書', '正齒三', '全清'), ('zy', '船', '正齒三', '全濁'),
    ('ny', '日', '半齒', '次濁'),
    ('k', '見', '牙', '全清'), ('kh', '溪', '牙', '次清'), ('g', '群', '牙', '全濁'), ('ng', '疑', '牙', '次濁'),
    ("'", '影', '喉', '全清'), ('x', '曉', '喉', '全清'), ('h', '匣', '喉', '全濁'), ('hj', '云', '喉', '次濁'), ('y', '以', '喉', '次濁'),
    ('l', '來', '半舌', '次濁'),
]
ALIAS = {'xw': 'x', 'khw': 'kh'}
for c in cells.values():
    for m in c['mc']:
        b = ALIAS.get(m['i'], m['i'])
        if b not in {x[0] for x in MCI}: print('unknown MC', m, c['oc'])
        m['b'] = b
        if m['i'] in ALIAS: m['w'] = 1
    del c['spec']

out = dict(source='Baxter & Sagart 2014, Old Chinese: A New Reconstruction, ch. 4 (Tables 4.27–4.83)',
           inits=[dict(s=i, place=p, manner=m) for i, p, m in INITS], pres=[dict(s=p, att=a) for p, a in PRES],
           mc=[dict(b=b, z=z, cls=c, qz=q) for b, z, c, q in MCI], cells=list(cells.values()))
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'rows,', len(cells), 'cells,', sum(1 for c in cells.values() if c['mc']), 'with an MC reflex')

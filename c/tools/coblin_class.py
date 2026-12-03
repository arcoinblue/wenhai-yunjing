"""Assign Written Tibetan four-stem verbs to Coblin's (1976) eight paradigms.
A paradigm is three choices; each is read off the stems where the spelling can show it, and left open where it cannot:
  present  : '- | '- + -d | -d alone | g-        (I, VII | II, VI, VIII | III | IV, V)
  perfect  : b- -s | b- without -s              (I-IV, VII, VIII | V, VI)
  future   : b- | d- (written g- or d-)         (I-IV | V-VIII)
The answer is the set of paradigms that fit, e.g. I, I/IV, VI/VII/VIII, or none (irregular)."""
import re
ROOTS = ['tsh','ts','dz','kh','ng','ch','ny','th','ph','zh','sh','k','g','c','j','t','d','n','p','b','m','w','z',"'",'y','r','l','s','h']
def parse(w):
    """Wylie syllable -> dict(prefix, onset, init (root letter(s) incl. superscript), v, final, post)"""
    w = w.strip().lower().replace('’', "'").replace('g-y', 'g.y')
    m = re.match(r"^([^aeiou]*)([aeiou])(.*)$", w)
    if not m: return None
    o, v, c = m.groups()
    pre = ''
    if o.startswith("'"): pre, o = "'", o[1:]
    elif o.startswith('g.'): pre, o = 'g', o[2:]
    elif o[:1] == 'g' and o[1:2] in list('cntdzs') and o not in ('g',): pre, o = 'g', o[1:]
    elif o[:1] == 'd' and o[1:2] in list('kgnpbm'): pre, o = 'd', o[1:]
    elif o[:1] == 'b' and len(o) > 1 and (o[1] in 'kgctdzsl' or (o[1] == 'r' and len(o) > 2 and o[2] not in 'aeiou')): pre, o = 'b', o[1:]
    elif o[:1] == 'm' and o[1:2] in list('kgncjtd') : pre, o = 'm', o[1:]
    mc = re.match(r"^(ng|g|d|n|b|m|r|l|s|')?(s|d)?$", c)
    if not mc: return None
    fin, post = mc.group(1) or '', mc.group(2) or ''
    if fin == "'": fin = ''
    if fin == 's' and not post: pass
    return dict(w=w, pre=pre, on=o, v=v, fin=fin, post=post)
DEASP = [('tsh','ts'),('kh','k'),('ch','c'),('th','t'),('ph','p')]
def deasp(o):
    for a, b in DEASP:
        if o.startswith(a): return b + o[len(a):]
    return o
VOICED = {'g':'k','j':'c','d':'t','b':'p','dz':'ts','zh':'c','z':'ts'}
def skel(o):
    """onset -> (voiceless skeleton, voiced?) ; sh/s count with c/ts (Li's rules 19-22)"""
    o = deasp(o)
    for a in ('dz','zh','g','j','d','b','z'):
        if o.startswith(a): return VOICED[a] + o[len(a):], True
    if o.startswith('sh'): return 'c' + o[2:], False
    if o == 's' or re.match(r'^s[aeiou]?$', o): return 'ts', False
    return o, False
APOS_OK = re.compile(r"^(kh|g|ch|j|th|d|ph|b|tsh|dz)[yrlw]?$")     # where '- is written
APOS_CHG = re.compile(r"^(sh|s|zh|z|l)$")                               # '- would show as 'ch 'tsh 'j 'dz
G_OK = re.compile(r"^(c|ch|ny|t|th|d|n|ts|tsh|zh|z|y|sh|s)$")         # where g- is written (d- elsewhere, before k g ng p b m)
D_OK = re.compile(r"^(k|kh|g|ng|p|ph|b|m)[yrl]?$")
LAB = re.compile(r"^[sd]?(p|ph|b|m)")
PARA = {'I': ("'", 's', 'b'), 'II': ("'d", 's', 'b'), 'III': ('d', 's', 'b'), 'IV': ('g', 's', 'b'),
        'V': ('g', '0', 'd'), 'VI': ("'d", '0', 'd'), 'VII': ("'", 's', 'd'), 'VIII': ("'d", 's', 'd')}
ORDER = ['I','II','III','IV','V','VI','VII','VIII']
def classify(pres, past, fut, imp=None):
    P, A, F = parse(pres), parse(past), parse(fut)
    I = parse(imp) if imp else None
    if not (P and A and F): return dict(para=[], why='unparsed')
    notes = []
    # dpog dpags dpag dpogs: a prefix letter that stays in the imperative belongs to the stem
    if I and I['pre'] in ('g', 'd') and I['pre'] == F['pre'] == P['pre']:
        for X in (P, A, F, I): X['on'] = X['pre'] + X['on'] if X['pre'] == I['pre'] else X['on']; X['pre'] = '' if X['pre'] == I['pre'] else X['pre']
    # the stem: vowel and final of the future (perfect as a check)
    sv, sf = F['v'], F['fin']
    if A['v'] != sv or (A['fin'] != sf and not (A['fin'] in ('d', 's') and sf == '')): notes.append('perfect and future differ in vowel or final')
    kP, vP = skel(P['on']); kA, vA = skel(A['on']); kF, vF = skel(F['on'])
    two = vP and not vA and kP == kA                           # voiced present, voiceless perfect: two stems (Jacques's F)
    if not (kP == kA == kF): notes.append('initials do not agree')
    # ---- present ----
    pres = set()
    e_raise = (sv == 'a' and P['v'] == 'e') or (sv == 'u' and P['v'] == 'i' and sf == 'ng' and P['fin'] == 'n')
    o_round = sv == 'a' and P['v'] == 'o'
    # is there a -d suffix? yes / no / can't tell
    if e_raise or (sf == '' and P['fin'] == 'd') or (P['post'] == 's' and P['fin'] in ('g','ng','b','m')): dsuf = 'y'
    elif sv == 'a' and P['v'] == 'a' and sf != 'd': dsuf = 'n'
    elif o_round: dsuf = 'n'
    elif sf == '' and P['fin'] == '': dsuf = 'n'
    elif sf in ('g','ng','b') and P['fin'] == sf and not P['post']: dsuf = 'n'
    elif sf == 'm' and P['fin'] == 'm' and not P['post'] and P['pre'] == '' and APOS_CHG.match(P['on']): dsuf = '?'   # shum: -d may vanish after m
    elif sf == 'm' and P['fin'] == 'm' and not P['post']: dsuf = 'n'
    elif sf == 'd' and sv == 'a' and P['v'] == 'a': dsuf = 'n'
    else: dsuf = '?'                                            # after n r l d s the suffix leaves no trace
    on = P['on']
    if P['pre'] == "'": pfx = {"'"}
    elif P['pre'] in ('g', 'd') and (kP == kF or True) and not (P['pre'] == 'd' and A['on'].startswith('d' + P['on'])): pfx = {'g'}
    elif P['pre'] in ('b', 'm'): pfx = set(); notes.append('present with ' + P['pre'] + '-')
    else:
        pfx = set()
        if APOS_OK.match(on) or APOS_CHG.match(on): pfx.add('0')        # '- would be written: there is none
        else: pfx.add("'"); pfx.add('0')                                # '- cannot be written here: lost, or never there
        if not G_OK.match(on) and not (D_OK.match(on) ): pfx.add('g')   # g- cannot be written here: may be lost
        elif D_OK.match(on): pfx.add('g')                               # Coblin: g- lost everywhere but before c ny t d n ts zh z y sh s
    for p in pfx:
        if p == "'":
            if dsuf in 'n?' and not o_round: pres.add("'")
            if dsuf in 'y?' : pres.add("'d")
        elif p == '0':
            if dsuf in 'y?': pres.add('d')
        elif p == 'g':
            if dsuf in 'n?' and not e_raise and (o_round or sv != 'a'): pres.add('g')
            if sv == 'a' and P['v'] == 'a' and P['pre'] in ('g','d'): notes.append('g- present without -o-')
    if o_round and "'" in pfx and 'g' not in pfx: notes.append('-o- present with \'-')
    # ---- perfect -s ----
    if sf in ('g','ng','b','m',''): perf = {'s'} if (A['post'] == 's' or (sf == '' and A['fin'] == 's')) else {'0'}
    else: perf = {'s', '0'}                                              # lost after n r l, d, s
    if A['pre'] not in ('b', 'm') and not LAB.match(A['on']) and not A['on'].startswith('dr'): notes.append('perfect without b-')
    # ---- future prefix ----
    if F['pre'] in ('b', 'm'): fut = {'b'}
    elif F['pre'] in ('g', 'd'): fut = {'d'}
    elif F['on'].startswith('dr') or F['on'].startswith('br'): fut = {'b', 'd'}       # both are lost before dr-, br- (r-stems)
    elif LAB.match(F['on']): fut = {'b'}                                              # b- lost before a labial; d- would be written
    else: fut = set(); notes.append('future without prefix')
    out = [k for k in ORDER if PARA[k][0] in pres and PARA[k][1] in perf and PARA[k][2] in fut]
    if any(n in ("-o- present with '-", 'perfect without b-', 'initials do not agree') for n in notes): out = []      # outside the eight
    # ---- imperative ----
    if I:
        if sv == 'a' and I['v'] != 'o': notes.append('imperative without -o-')
        if sf in ('g','ng','b','m') and I['post'] != 's': notes.append('imperative without -s')
        if I['pre']: notes.append('imperative with prefix ' + I['pre'] + '-')
    return dict(para=out, pres=sorted(pres), perf=sorted(perf), fut=sorted(fut), two=bool(two), stem=(deasp(A['on']) if two else F['on']) + sv + sf, notes=notes)
if __name__ == '__main__':
    import sys
    print(classify(*sys.argv[1:5]))

def classify_all(pres, past, fut, imp=None, cap=64):
    """each argument a list of variant spellings; the paradigms any combination fits, and those the first forms fit"""
    import itertools
    first = classify(pres[0], past[0], fut[0], imp[0] if imp else None)
    seen = set(first['para']); n = 0
    for c in itertools.product(pres, past, fut, imp or [None]):
        n += 1
        if n > cap: break
        seen |= set(classify(*c)['para'])
    first['any'] = [k for k in ORDER if k in seen]
    return first

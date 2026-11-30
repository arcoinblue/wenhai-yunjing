"""Approximate Lhasa reading of a single Wylie syllable, for homophone search."""
import re
CONS=['tsh','ts','dz','kh','ng','ch','ny','th','ph','zh','sh','k','g','c','j','t','d','n','p','b','m','w','z',"'",'y','r','l','s','h']
SUBJ={'y','r','l','w'}
CAN_Y={'k','kh','g','p','ph','b','m','h'}
CAN_R={'k','kh','g','t','th','d','p','ph','b','m','s','h','n','sh','r'}
CAN_L={'k','g','b','r','s','z'}
SUPER={'r','l','s'}
VOW=set('aeiou')
VOICELESS={'k','kh','c','ch','t','th','p','ph','ts','tsh','sh','s','h'}
SONOR={'ng','ny','n','m','w','y','r','l',"'"}

def tokenize(s):
    toks=[]; i=0
    while i<len(s):
        if s[i]=='.': i+=1; toks.append('.'); continue
        if s[i] in VOW: toks.append(s[i]); i+=1; continue
        if s.startswith('-i',i): toks.append('i'); i+=2; continue
        for c in CONS:
            if s.startswith(c,i): toks.append(c); i+=len(c); break
        else: return None
    return toks

def parse(syl):
    syl=syl.strip().lower()
    if not re.fullmatch(r"[a-z'.\-]+",syl): return None
    t=tokenize(syl)
    if not t: return None
    # vowel position
    vi=next((i for i,x in enumerate(t) if x in VOW),None)
    if vi is None: return None
    pre=t[:vi]; post=t[vi+1:]
    if any(x in VOW for x in post): return None
    dot = '.' in pre
    pre=[x for x in pre if x!='.']
    P=S=R=None; sub=None; lh=False
    if not pre: R='a'   # vowel-initial (a-chen)
    else:
        # handle lh / hr style: l+h, h+r
        c=pre[:]
        if len(c)>=2 and c[-1]=='h' and c[-2]=='l': c=c[:-2]+['lh']
        n=len(c)
        def can(root,s): return (s=='y' and root in CAN_Y) or (s=='r' and root in CAN_R) or (s=='l' and root in CAN_L) or s=='w'
        if n==1: R=c[0]
        elif n==2:
            if c[1] in SUBJ and can(c[0],c[1]) and not dot: R,sub=c
            elif c[0] in SUPER and c[0]!=c[1]: S,R=c
            else: P,R=c
        elif n==3:
            if c[2] in SUBJ and can(c[1],c[2]):
                R,sub=c[1],c[2]
                if c[0] in SUPER: S=c[0]
                else: P=c[0]
            else: P,S,R=c
        elif n==4:
            P,S,R,sub=c
        else: return None
    if R=='lh': R,lh='l',True
    v=t[vi]
    suf=[x for x in post if x!='.']
    s1=suf[0] if suf else ''
    if len(suf)>2: return None
    return dict(P=P,S=S,R=R,sub=sub,lh=lh,v=v,s1=s1,s2=suf[1] if len(suf)>1 else '')

def onset(p):
    P,S,R,sub=p['P'],p['S'],p['R'],p['sub']
    on=None; extra=[]
    if R=='a' or R=="'": on="'"
    elif sub=='y':
        if R in ('k','kh','p','ph'): on='c'
        elif R in ('g','b'): on='j'
        elif R=='m': on='ny'
        elif R=='h': on='h'; extra=['sh']
    elif sub=='r':
        if R in ('k','kh','t','th','p','ph'): on='tr'
        elif R in ('g','d','b'): on='dr'
        elif R=='s': on='s'
        elif R=='h': on='sh'; extra=['h','r','tr']
        elif R=='m': on='m'
        elif R=='n': on='n'
        elif R=='sh': on='sh'
        else: on='r'
    elif sub=='l':
        on='d' if R=='z' else 'l'
        if R=='z': extra=['l']
    elif P=='d' and R=='b' and not S:
        on='w'; extra=['b']
    else:
        m={'k':'k','kh':'k','g':'g','ng':'ng','c':'c','ch':'c','j':'j','ny':'ny','t':'t','th':'t','d':'d','n':'n','p':'p','ph':'p','b':'b','m':'m',
           'ts':'ts','tsh':'ts','dz':'dz','w':'w','zh':'sh','z':'z','y':'y','r':'r','l':'l','sh':'sh','s':'s','h':'h'}
        on=m.get(R)
    if P=='d' and R=='b' and sub=='y': on='y'; extra=['j']
    if p['lh']: on='l'
    # tone
    if p['lh'] or R in VOICELESS or (R=='a') or (sub=='r' and R in ('k','kh','t','th','p','ph','s','h')) or (sub=='y' and R in ('k','kh','p','ph')) or (sub=='l' and R in ('k','r','s')):
        tone='H'
    elif R in SONOR and (P or S) and R!="'":
        tone='H'
    else: tone='L'
    if on=='w' and P=='d': tone='L'
    return on, extra, tone

FRONT={'a':'ɛ','o':'ö','u':'ü','e':'e','i':'i'}
def lhasa(w):
    """w: single-syllable Wylie. returns (onsets, vowel, coda, display) or None"""
    p=parse(w)
    if not p: return None
    on,extra,tone=onset(p)
    if not on: return None
    s1=p['s1']
    v=FRONT[p['v']] if s1 in ('d','n','l','s') else p['v']
    coda={'g':'k','ng':'ng','d':'d','n':'n','b':'p','m':'m',"'":'','r':'r','l':'l','s':'s','':''}.get(s1)
    if coda is None: return None
    # display (rough IPA)
    asp = p['R'] in ('kh','ch','th','ph','tsh') or (p['R'] in ('g','d','b','j','dz','zh','z') and not (p['P'] or p['S']))
    ipa_on={'k':'k','g':'k','ng':'ŋ','c':'tɕ','j':'tɕ','ny':'ɲ','t':'t','d':'t','n':'n','p':'p','b':'p','m':'m','ts':'ts','dz':'ts','s':'s','z':'s','sh':'ɕ','y':'j','l':'l','r':'r','h':'h','w':'w',"'":'','tr':'ʈʂ','dr':'ʈʂ'}[on]
    if p['sub']=='y' and p['R'] in ('k','kh','g','p','ph','b') and not (p['P']=='d' and p['R']=='b'): ipa_on='c'
    if on=='y': ipa_on='j'
    if p['lh']: ipa_on='ɬ'
    if on in ('g','j','d','b','dz','dr') and (p['P'] or p['S']) and not (on=='b' and p['P']=='d'):
        ipa_on={'g':'g','j':('ɟ' if ipa_on=='c' else 'dʑ'),'d':'d','b':'b','dz':'dz','dr':'ɖʐ'}[on]
    elif asp and on not in ('ng','ny','n','m','y','r','l','w',"'",'s','z','sh','h'): ipa_on+='ʰ'
    if p['sub']=='y' and asp and ipa_on=='c': ipa_on='cʰ'
    ipa_v={'a':'a','e':'e','i':'i','o':'o','u':'u','ɛ':'ɛ','ö':'ø','ü':'y'}[v]
    ipa_c={'k':'ʔ','ng':'̃' ,'d':'ʔ','n':'̃','p':'p','m':'m','':'','r':'(r)','l':'ː','s':''}[coda]
    if coda in ('ng','n'): disp=ipa_on+ipa_v+ipa_c
    else: disp=ipa_on+ipa_v+ipa_c
    if s1=='g' and p['s2']=='s': pass
    disp += '˥' if tone=='H' else '˩'
    return [on]+extra, v, coda, disp

if __name__=='__main__':
    for w in ['bklags','klog','bsgrubs','sgrub','btang','gtong','thongs','byas','bya','byed','dbang','dbyar','zla','lha','khrus','skyong','rgya','g.yag','grub','brgyab','sras','hrul',"'od",'ston','bstan','gsol','mnyam','smra','dpe','rnyed','mthong','zhus','zos']:
        print(w, lhasa(w))

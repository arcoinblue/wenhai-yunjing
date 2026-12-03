def shape(c):
    r=c['ring']; x0,y0=r.min(0); x1,y1=r.max(0); w,h=x1-x0+1,y1-y0+1
    if not (0.6<w/h<1.7): return 'odd'
    ext=c['area']/(w*h); cy=(c['cen'][1]-y0)/h; cx=(c['cen'][0]-x0)/w
    if ext>0.86: return 'square'
    if ext>0.70: return 'circle'
    if cy>0.57: return 'up'
    if cy<0.43: return 'down'
    return 'diamond'

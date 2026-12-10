import sys
from PIL import Image, ImageDraw, ImageFont
im=Image.open('americas.png').convert('RGB')
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11)
def grid(x0,y0,x1,y1,z,out,step=10):
    a=im.crop((x0,y0,x1,y1)).resize(((x1-x0)*z,(y1-y0)*z),Image.LANCZOS); d=ImageDraw.Draw(a,'RGBA')
    for x in range((x0//step+1)*step,x1,step):
        d.line(((x-x0)*z,0,(x-x0)*z,a.height),fill=(0,0,255,70 if x%50 else 160),width=1)
        if x%(step*2)==0:
            for yy in (2,a.height//2,a.height-14): d.text(((x-x0)*z+2,yy),str(x),fill=(0,0,200),font=f,stroke_width=2,stroke_fill=(255,255,255))
    for y in range((y0//step+1)*step,y1,step):
        d.line((0,(y-y0)*z,a.width,(y-y0)*z),fill=(255,0,0,70 if y%50 else 160),width=1)
        if y%(step*2)==0:
            for xx in (2,a.width//2,a.width-30): d.text((xx,(y-y0)*z+1),str(y),fill=(200,0,0),font=f,stroke_width=2,stroke_fill=(255,255,255))
    a.save(out)
a=sys.argv[1:]; grid(int(a[0]),int(a[1]),int(a[2]),int(a[3]),int(a[4]),a[5],int(a[6]) if len(a)>6 else 10)

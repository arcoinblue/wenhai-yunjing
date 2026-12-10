import numpy as np, cv2
from PIL import Image
from skimage.color import rgb2lab
im=np.asarray(Image.open(__import__('os').environ.get('SCAN','americas.png')).convert('RGB'))
g=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY)
bh=cv2.morphologyEx(g,cv2.MORPH_BLACKHAT,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11))); np.save('bh.npy',bh)
_L=rgb2lab(im/255.0); chroma=np.hypot(_L[...,1],_L[...,2]).astype(np.float32); np.save('chroma.npy',chroma)
ink=((bh>35)&(chroma<20))|(g<60)
# inpaint ink to avoid line edges, then smooth
inp=cv2.inpaint(im,cv2.dilate(ink.astype(np.uint8),np.ones((3,3)),iterations=1),3,cv2.INPAINT_TELEA)
sm=cv2.bilateralFilter(inp,9,30,7)
L=rgb2lab(sm/255.0).astype(np.float32)
G=np.zeros(g.shape,np.float32)
for c in range(3):
    gx=cv2.Sobel(L[...,c],cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(L[...,c],cv2.CV_32F,0,1,ksize=3)/8
    G+=gx*gx+gy*gy
G=np.sqrt(G); np.save('cedge.npy',G); np.save('Lsm.npy',L)

from PIL import Image
import math

W = 128
PAL = {
    0:(0,0,0,0), 1:(10,6,16,255), 2:(23,16,32,255), 3:(11,7,18,255),
    4:(122,36,56,255), 5:(78,21,36,255), 6:(168,58,78,255),
    7:(216,192,168,255), 8:(154,122,98,255),
    9:(22,12,40,255), 10:(40,20,66,255), 11:(62,34,104,255),
    12:(96,56,152,255), 13:(143,92,200,255),
    14:(216,192,168,255), 15:(154,122,98,255),
    16:(90,15,38,255), 17:(138,23,54,255), 18:(192,42,78,255),
    19:(36,22,48,255), 20:(122,74,154,255), 21:(230,200,255,255),
    22:(255,74,90,255), 23:(15,10,26,255), 24:(200,184,216,255),
    25:(255,42,74,255), 26:(255,176,176,255),
}

def layer(): return [[0]*W for _ in range(W)]
def px(g,x,y,c):
    if 0<=x<W and 0<=y<W: g[y][x]=c
def rect(g,x0,y0,x1,y1,c):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): px(g,x,y,c)
def hline(g,x0,x1,y,c):
    if x0>x1: x0,x1=x1,x0
    for x in range(x0,x1+1): px(g,x,y,c)
def vline(g,x,y0,y1,c):
    if y0>y1: y0,y1=y1,y0
    for y in range(y0,y1+1): px(g,x,y,c)
def line(g,x0,y0,x1,y1,c):
    dx=abs(x1-x0); dy=-abs(y1-y0); sx=1 if x0<x1 else -1; sy=1 if y0<y1 else -1; err=dx+dy
    while True:
        px(g,x0,y0,c)
        if x0==x1 and y0==y1: break
        e2=2*err
        if e2>=dy: err+=dy; x0+=sx
        if e2<=dx: err+=dx; y0+=sy

def hm(g,x0,x1,y,c):
    hline(g,x0,x1,y,c); hline(g,127-x1,127-x0,y,c)
def rm(g,x0,y0,x1,y1,c):
    rect(g,x0,y0,x1,y1,c); rect(g,127-x1,y0,127-x0,y1,c)

def thickline(g,x0,y0,x1,y1,c,r=1):
    dx=abs(x1-x0); dy=-abs(y1-y0)
    sx=1 if x0<x1 else -1; sy=1 if y0<y1 else -1
    err=dx+dy
    while True:
        for oy in range(-r,r+1):
            for ox in range(-r,r+1): px(g,x0+ox,y0+oy,c)
        if x0==x1 and y0==y1: break
        e2=2*err
        if e2>=dy: err+=dy; x0+=sx
        if e2<=dx: err+=dx; y0+=sy

def fill_polygon(g, points, color):
    ys=[p[1] for p in points]
    if not ys: return
    for y in range(min(ys),max(ys)+1):
        xs=[]
        for i in range(len(points)):
            x1,y1=points[i]; x2,y2=points[(i+1)%len(points)]
            if (y1 <= y < y2) or (y2 <= y < y1):
                t=(y-y1)/(y2-y1)
                xs.append(x1+t*(x2-x1))
        xs.sort()
        for i in range(0,len(xs)-1,2):
            xa=int(math.ceil(xs[i])); xb=int(math.floor(xs[i+1]))
            for x in range(xa,xb+1): px(g,x,y,color)

def curve_points(p0,p1,p2,n=44):
    pts=[]
    for i in range(n+1):
        t=i/n; u=1-t
        pts.append((int(round(u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0])),
                    int(round(u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]))))
    out=[]
    for p in pts:
        if not out or out[-1]!=p: out.append(p)
    return out

def draw_blade(g, pts, core=20, light=21, dark=19):
    n=len(pts)
    for i,(x,y) in enumerate(pts):
        if i>=n-3:
            px(g,x,y,light); continue
        x0,y0=pts[max(0,i-1)]; x1,y1=pts[min(n-1,i+1)]
        tx,ty=x1-x0,y1-y0; ln=math.hypot(tx,ty) or 1
        nx,ny=-ty/ln,tx/ln
        for j in (-1,0,1):
            c=light if j<0 else (core if j==0 else dark)
            px(g,int(round(x+nx*j)),int(round(y+ny*j)),c)

def outline(src,color=1,only=None):
    out=[row[:] for row in src]
    for y in range(W):
        for x in range(W):
            if src[y][x]!=0: continue
            hit=False
            for dy in (-1,0,1):
                for dx in (-1,0,1):
                    if dx==0 and dy==0: continue
                    nx,ny=x+dx,y+dy
                    if 0<=nx<W and 0<=ny<W and src[ny][nx]!=0:
                        if only is None or src[ny][nx] in only: hit=True;break
                if hit:break
            if hit: out[y][x]=color
    return out

def shadow_layer():
    g=layer()
    for y,a,b in [(118,46,82),(119,42,86),(120,40,88),(121,44,84),(122,50,78)]:
        hline(g,a,b,y,2)
    return outline(g,3,{2})

def compose(char,shadow):
    for y in range(W):
        for x in range(W):
            if char[y][x]!=0: shadow[y][x]=char[y][x]
    return shadow

# ---------- shared body parts (front/back) ----------
def torso_front(g):
    rect(g,46,46,82,78,11)
    vline(g,46,50,76,10); vline(g,82,50,76,10); vline(g,47,50,76,9); vline(g,81,50,76,9)
    rect(g,50,48,78,70,4)
    rect(g,72,48,78,70,5)
    hline(g,52,76,53,5); hline(g,52,76,58,5); hline(g,54,74,63,5)
    vline(g,63,50,68,5); vline(g,64,50,68,5)
    rect(g,46,48,52,70,12); vline(g,47,50,68,13)
    rect(g,76,48,82,70,10); vline(g,81,50,68,9)
    line(g,52,48,60,60,10); line(g,78,48,70,60,10)
    rect(g,59,52,69,62,7); rect(g,61,54,67,60,25)
    rect(g,62,55,64,57,26); px(g,65,58,24)
    hline(g,50,78,70,14); hline(g,50,78,71,15)
    rect(g,50,72,78,78,10)
    vline(g,63,73,77,9); vline(g,64,73,77,9)
    hline(g,52,76,74,9); hline(g,52,76,76,9)
    rect(g,48,78,80,82,9); hline(g,48,80,78,14); hline(g,48,80,82,15)
    rect(g,60,78,68,82,14); rect(g,62,79,66,81,25); px(g,63,79,26)
    px(g,50,80,14); px(g,78,80,14)
    rect(g,58,82,70,100,16); vline(g,59,84,98,17); vline(g,69,84,98,17)
    hline(g,58,70,100,16); hline(g,59,69,99,15); vline(g,64,84,98,9)
    hline(g,59,69,84,18)

def torso_back(g):
    rect(g,46,46,82,78,11)
    vline(g,46,50,76,10); vline(g,82,50,76,10); vline(g,47,50,76,9); vline(g,81,50,76,9)
    rect(g,50,48,78,70,12)
    rect(g,52,50,60,58,13)
    line(g,52,48,60,60,10); line(g,78,48,70,60,10)
    vline(g,63,50,76,9); vline(g,64,50,76,8)
    for y in range(52,74,4): px(g,62,y,7); px(g,65,y,7)
    rect(g,59,54,69,62,7); rect(g,61,56,67,60,25); px(g,63,57,26)
    hline(g,50,78,70,14); hline(g,50,78,71,15)
    vline(g,63,72,78,9); vline(g,64,72,78,9)
    rect(g,48,78,80,82,9); hline(g,48,80,78,14); hline(g,48,80,82,15)
    rect(g,60,78,68,82,14); rect(g,62,79,66,81,25); px(g,63,79,26)
    rect(g,56,82,72,104,16); vline(g,59,84,102,17); vline(g,69,84,102,17)
    hline(g,56,72,104,16); hline(g,57,71,104,15)

def legs_front(g):
    rect(g,52,82,62,96,10); vline(g,52,84,94,12); vline(g,61,84,94,9)
    rect(g,50,94,63,100,11); hline(g,51,62,95,13); hline(g,50,63,97,14); hline(g,50,63,99,9)
    rect(g,50,100,62,111,10); vline(g,51,101,109,12); vline(g,61,101,110,9)
    rect(g,46,110,62,116,23); hline(g,47,61,111,10); hline(g,47,61,116,9); vline(g,46,111,116,9)
    rect(g,46,111,50,114,12)
    rect(g,66,82,76,96,10); vline(g,67,84,94,12); vline(g,76,84,94,9)
    rect(g,65,94,78,100,11); hline(g,66,77,95,13); hline(g,65,78,97,14); hline(g,65,78,99,9)
    rect(g,66,100,78,111,10); vline(g,67,101,109,12); vline(g,77,101,110,9)
    rect(g,66,110,82,116,23); hline(g,67,81,111,10); hline(g,67,81,116,9); vline(g,82,111,116,9)
    rect(g,78,111,82,114,12)

def pauldrons_front(g):
    # angular plate + outer spike (drawn symmetrically)
    hm(g,36,40,32,13); hm(g,35,41,33,12); hm(g,34,43,34,12)
    hm(g,33,46,35,12); hm(g,32,50,36,12); hm(g,32,52,37,11); hm(g,33,53,38,11)
    rm(g,34,39,52,44,11)
    hm(g,36,50,45,11); hm(g,38,48,46,10)
    hm(g,34,52,44,13); hm(g,33,53,45,14)
    hm(g,35,49,47,10); hm(g,38,46,48,9)
    rm(g,34,39,39,43,13); hm(g,33,38,40,13)
    for x in (38,42,46,50): hm(g,x,x,40,24)
    hm(g,34,34,44,14); hm(g,52,52,44,15); hm(g,36,36,45,14); hm(g,50,50,45,15)

def arms_front(g):
    rect(g,36,52,48,68,10); vline(g,36,54,66,12); vline(g,47,54,67,9)
    rect(g,32,68,48,84,12); vline(g,33,70,81,13); vline(g,47,70,83,10)
    hline(g,32,48,68,14); hline(g,32,48,69,15)
    rect(g,34,84,44,90,9); hline(g,35,43,85,10); px(g,36,88,12); px(g,42,88,12)
    rect(g,80,52,92,68,10); vline(g,81,54,66,12); vline(g,92,54,67,9)
    rect(g,80,68,96,84,12); vline(g,81,70,81,13); vline(g,95,70,83,10)
    hline(g,80,96,68,14); hline(g,80,96,69,15)
    rect(g,84,84,94,90,9); hline(g,85,93,85,10); px(g,86,88,12); px(g,92,88,12)

def collar(g):
    rect(g,58,38,70,44,5)
    rect(g,54,41,74,46,10)
    hline(g,55,73,41,12); hline(g,56,72,42,14); hline(g,57,71,43,24)

def hilts_blades_front(g):
    hline(g,33,47,88,14); hline(g,33,47,89,15)
    rect(g,37,89,43,95,9); hline(g,38,42,90,15); px(g,40,96,14)
    hline(g,81,95,88,14); hline(g,81,95,89,15)
    rect(g,85,89,91,95,9); hline(g,86,90,90,15); px(g,88,96,14)
    draw_blade(g, curve_points((40,91),(34,99),(20,106)))
    draw_blade(g, curve_points((88,91),(94,99),(108,106)))

# ---------- heads ----------
def horn(g, pts, base_r=2, mid_r=1, tip_r=0):
    n=len(pts)
    for i,(x,y) in enumerate(pts):
        t=i/max(1,n-1)
        r=base_r if t<0.35 else (mid_r if t<0.75 else tip_r)
        for oy in range(-r,r+1):
            for ox in range(-r,r+1):
                c=7 if (oy<0 or ox<0) else 8
                px(g,x+ox,y+oy,c)

def head_front(g, meta=False):
    rect(g,52,20,76,38,4)
    rect(g,70,20,76,38,5)
    hline(g,52,76,39,4); hline(g,56,72,40,4)
    rect(g,50,17,78,23,10); hline(g,52,76,18,11)
    rect(g,58,18,70,26,7); rect(g,60,20,68,25,25)
    rect(g,62,21,65,23,26); px(g,66,22,24)
    rect(g,54,26,61,31,1); rect(g,55,27,60,30,22)
    px(g,56,27,24); px(g,59,30,5)
    rect(g,67,26,74,31,1); rect(g,68,27,73,30,22)
    px(g,69,27,24); px(g,72,30,5)
    rect(g,62,30,66,34,5); hline(g,58,70,36,1)
    for x in (59,62,66,69): px(g,x,36,7); px(g,x,37,7)
    px(g,64,38,22)
    horn(g, curve_points((52,21),(44,13),(34,10),22), 2, 1, 0)
    horn(g, curve_points((76,21),(84,13),(94,10),22), 2, 1, 0)
    thickline(g,50,32,44,28,8,0); thickline(g,78,32,84,28,8,0)
    if meta:
        horn(g, curve_points((50,18),(44,13),(40,9),12), 1, 1, 0)
        horn(g, curve_points((78,18),(84,13),(88,9),12), 1, 1, 0)

def head_left(g, meta=False):
    rect(g,44,21,64,38,4); rect(g,56,21,64,38,5)
    hline(g,46,60,39,4); hline(g,50,58,40,4)
    rect(g,42,28,48,36,4); rect(g,42,32,50,36,5)
    rect(g,44,18,64,24,10); hline(g,46,62,19,11)
    rect(g,47,27,54,31,1); rect(g,48,28,53,30,22)
    px(g,49,28,24); px(g,52,30,5)
    hline(g,43,54,36,1)
    for x in (45,49,53): px(g,x,36,7); px(g,x,37,7)
    px(g,47,38,22)
    rect(g,56,19,66,26,7); rect(g,58,21,64,25,25); px(g,60,22,26)
    horn(g, curve_points((62,20),(76,12),(90,10),24), 2, 1, 0)
    horn(g, curve_points((66,20),(76,16),(82,10),14), 1, 1, 0)
    rect(g,58,29,62,34,4); thickline(g,52,31,45,27,8,0)
    if meta:
        horn(g, curve_points((56,18),(50,13),(46,9),12), 1, 1, 0)

def head_up(g, meta=False):
    rect(g,50,18,78,38,5)
    rect(g,52,18,76,24,10)
    vline(g,63,18,36,9); vline(g,64,18,36,8)
    for y in range(20,34,4): px(g,62,y,7); px(g,65,y,7)
    rect(g,58,20,70,28,7); rect(g,60,22,68,27,25)
    px(g,63,23,26); px(g,66,24,24)
    horn(g, curve_points((52,20),(42,12),(34,10),22), 2, 1, 0)
    horn(g, curve_points((76,20),(86,12),(94,10),22), 2, 1, 0)
    thickline(g,54,26,47,20,8,0); thickline(g,74,26,81,20,8,0)
    if meta:
        horn(g, curve_points((50,18),(44,13),(40,9),12), 1, 1, 0)
        horn(g, curve_points((78,18),(84,13),(88,9),12), 1, 1, 0)

def draw_down():
    g=layer()
    torso_front(g); legs_front(g); pauldrons_front(g); arms_front(g); collar(g); head_front(g); hilts_blades_front(g)
    return compose(outline(g,1), shadow_layer())

def draw_up():
    g=layer()
    # cape down the back (before body)
    for y in range(44,101):
        t=(y-44)/56.0
        a=54+int(4*t); b=74-int(4*t)
        hline(g,a,b,y,16)
    hline(g,54,74,44,17); hline(g,53,75,45,17)
    for y in range(48,99,6):
        vline(g,60+(y-48)//6,y,min(y+5,100),17)
        vline(g,68-(y-48)//6,y,min(y+5,100),17)
    hline(g,54,74,100,16); hline(g,55,73,101,15)
    torso_back(g); legs_front(g); pauldrons_front(g); arms_front(g); collar(g); head_up(g); hilts_blades_front(g)
    # back gem over cape
    rect(g,59,55,69,63,14); rect(g,61,57,67,61,25); rect(g,62,58,64,60,26); px(g,65,59,1)
    return compose(outline(g,1), shadow_layer())

def draw_left():
    g=layer()
    # cape behind, folded
    for y in range(44,101):
        t=(y-44)/56.0
        a=74+int(16*t)
        b=88+int(10*math.sin(t*math.pi))
        hline(g,a,b,y,16)
    hline(g,74,86,44,14); hline(g,74,86,45,15); hline(g,74,80,46,18)
    for y in range(48,99,5):
        t=(y-44)/56.0
        a=74+int(16*t); b=88+int(10*math.sin(t*math.pi))
        if b-a>7:
            vline(g,a+3,y,min(y+4,100),17)
            vline(g,b-3,y,min(y+4,100),17)
    for x in range(78,100,4):
        vline(g,x,95,100,16)
    # back arm + blade behind
    rect(g,66,52,76,70,10); vline(g,66,54,66,12)
    rect(g,64,68,78,82,11); hline(g,64,78,68,14); hline(g,64,78,69,15)
    rect(g,68,82,78,88,9); hline(g,68,78,84,10)
    hline(g,66,80,86,14); hline(g,66,80,87,15)
    draw_blade(g, curve_points((74,88),(86,94),(100,102)))
    # tabard / back leg
    rect(g,58,82,68,100,16); vline(g,59,84,98,17); vline(g,67,84,98,17)
    hline(g,58,68,100,16); hline(g,59,67,99,15)
    rect(g,66,82,76,96,10); vline(g,66,84,94,9)
    rect(g,66,94,78,100,11); hline(g,67,77,95,12); hline(g,66,78,97,14)
    rect(g,66,100,78,111,10); vline(g,67,101,109,12); vline(g,77,101,110,9)
    rect(g,66,110,80,116,23); hline(g,67,79,111,10); hline(g,67,79,116,9)
    # front leg
    rect(g,54,82,64,96,10); vline(g,54,84,94,12); vline(g,63,84,94,9)
    rect(g,52,94,65,100,11); hline(g,53,64,95,13); hline(g,52,65,97,14)
    rect(g,52,100,64,111,10); vline(g,53,101,109,12); vline(g,63,101,110,9)
    rect(g,48,110,64,116,23); hline(g,49,63,111,10); hline(g,49,63,116,9)
    rect(g,48,111,52,114,12)
    # torso profile
    rect(g,52,48,78,70,12); rect(g,50,46,80,78,11)
    vline(g,78,50,76,10); vline(g,50,50,76,13); vline(g,51,50,76,12)
    rect(g,50,48,66,70,12); rect(g,52,50,58,58,13)
    line(g,54,48,60,60,10)
    rect(g,57,53,63,61,14); rect(g,58,55,62,59,25); px(g,59,56,26); px(g,61,58,1)
    rect(g,50,78,80,82,9); hline(g,50,80,78,14); hline(g,50,80,82,15)
    rect(g,56,78,62,82,14); rect(g,57,79,61,81,25); px(g,58,79,26)
    # far pauldron
    hline(g,70,82,40,10); rect(g,70,41,84,50,10); hline(g,72,82,49,9)
    hline(g,72,82,41,12); hline(g,70,84,50,14)
    # near pauldron
    hline(g,44,58,40,12); hline(g,42,60,41,12); rect(g,40,42,60,49,12)
    hline(g,42,58,50,11); hline(g,44,56,51,10); hline(g,41,59,49,14)
    rect(g,40,42,44,46,13)
    hline(g,42,46,36,12); hline(g,41,45,37,12); hline(g,41,45,38,13)
    vline(g,41,38,41,13); vline(g,46,37,41,10)
    px(g,44,43,24); px(g,48,43,24); px(g,52,43,24); px(g,56,43,24)
    # front arm
    rect(g,46,54,56,70,10); vline(g,46,56,68,12); vline(g,55,56,69,9)
    rect(g,40,68,56,84,12); vline(g,41,70,81,13); vline(g,55,70,83,10)
    hline(g,40,56,68,14); hline(g,40,56,69,15)
    rect(g,40,84,50,90,9); hline(g,41,49,85,10)
    # collar / head
    rect(g,56,38,68,44,5); rect(g,52,41,72,46,10)
    hline(g,53,71,41,12); hline(g,54,70,42,14); hline(g,55,69,43,24)
    head_left(g)
    # front hilt/blade
    hline(g,38,52,88,14); hline(g,38,52,89,15)
    rect(g,42,89,48,95,9); hline(g,43,47,90,15); px(g,45,96,14)
    draw_blade(g, curve_points((45,91),(34,99),(18,104)))
    return compose(outline(g,1), shadow_layer())


# ================= ANIMATION GENERATOR =================
# Uses the same approved palette/parts as the idle sprite.
# Generates anti_mage_walk_4dir.png and anti_mage_attack_4dir.png (512x512, 4x4).

def to_image(g):
    im = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    pix = im.load()
    for y in range(128):
        for x in range(128):
            if g[y][x]:
                pix[x, y] = PAL[g[y][x]]
    return im

def layer_image(draw_fn, do_outline=True):
    g = layer()
    draw_fn(g)
    if do_outline:
        g = outline(g, 1)
    return to_image(g)

def isolate(img, box):
    x0, y0, x1, y1 = box
    crop = img.crop((x0, y0, x1, y1))
    out = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    out.paste(crop, (x0, y0), crop)
    return out

def composite(base, img, dx=0, dy=0):
    tmp = Image.new('RGBA', (128, 128), (0, 0, 0, 0))
    tmp.paste(img, (dx, dy), img)
    return Image.alpha_composite(base, tmp)

def rotate_layer(img, center, angle):
    if not angle:
        return img
    return img.rotate(angle, resample=Image.NEAREST, center=center, expand=False)

def mirror(img):
    return img.transpose(Image.FLIP_LEFT_RIGHT)

# ---------- down / up ----------
# ---------- wings ----------
def wing_geom(side, flap=0, spread=0, meta=False):
    if meta:
        tips=[(10,10+flap),(3,40+flap),(10,78+flap),(26,104+flap)]
        valleys=[(24,26+flap),(16,58+flap),(22,92+flap)]
        rt=(48,38); rm=(48,70); rb=(48,104)
        poly=[rt,tips[0],valleys[0],tips[1],valleys[1],tips[2],valleys[2],tips[3],rb]
    else:
        tips=[(16,18+flap),(5,48+flap),(16,84+flap)]
        valleys=[(28,34+flap),(20,66+flap)]
        rt=(48,44); rm=(48,66); rb=(48,92)
        poly=[rt,tips[0],valleys[0],tips[1],valleys[1],tips[2],rb]
    tips=[(x+spread,y) for x,y in tips]
    valleys=[(x+spread*0.5,y) for x,y in valleys]
    rt=(rt[0]+spread,rt[1]); rm=(rm[0]+spread,rm[1]); rb=(rb[0]+spread,rb[1])
    if side>0:
        mir=lambda p:(127-p[0],p[1])
        poly=[mir(p) for p in poly]; tips=[mir(p) for p in tips]
        valleys=[mir(p) for p in valleys]; rt=mir(rt); rm=mir(rm); rb=mir(rb)
    return poly,tips,valleys,rt,rm,rb

def draw_wing(g, side, flap=0, spread=0, meta=False):
    poly,tips,valleys,rt,rm,rb=wing_geom(side,flap,spread,meta)
    fill_polygon(g,poly,17)
    for y in range(min(rt[1],rm[1]),max(rb[1],rm[1])+1):
        for x in range(rt[0]-5,rt[0]+1):
            if 0<=x<W and 0<=y<W and g[y][x]==17: px(g,x,y,16)
    lead=curve_points(rt,((rt[0]+tips[0][0])//2,(rt[1]+tips[0][1])//2),tips[0],24)
    for p in lead: px(g,p[0],p[1],18); px(g,p[0],p[1]+1,17)
    for i,t in enumerate(tips):
        start=rt if i==0 else (rb if i==len(tips)-1 else rm)
        thickline(g,start[0],start[1],t[0],t[1],7,1)
        line(g,start[0]+1,start[1],t[0]+1,t[1],8)
        px(g,t[0],t[1],7); px(g,t[0]+1,t[1],8)
    for v in valleys:
        line(g,(rt[0]+rm[0])//2,(rt[1]+rm[1])//2,v[0],v[1],18)

def wings_layer(g, flap=0, spread=0, meta=False):
    draw_wing(g,-1,flap,spread,meta); draw_wing(g,+1,flap,spread,meta)

# ---------- bow (metamorphosis) ----------
def draw_bow(g, direction):
    if direction in ('down','up'):
        pts=curve_points((22,62),(40,98),(64,104),24)+curve_points((64,104),(88,98),(106,62),24)[1:]
        for p in pts: px(g,p[0],p[1],7); px(g,p[0],p[1]+1,8)
        thickline(g,22,62,22,78,10,1); thickline(g,106,62,106,78,10,1)
        line(g,22,64,64,92,26); line(g,106,64,64,92,26)
        rect(g,62,74,66,98,26); rect(g,63,76,65,96,24)
        thickline(g,64,98,64,106,23,1)
        px(g,63,90,26); px(g,64,90,24); px(g,65,90,26)
    else:
        pts=curve_points((32,56),(22,84),(40,104),24)+curve_points((40,104),(58,98),(64,70),24)[1:]
        for p in pts: px(g,p[0],p[1],7); px(g,p[0],p[1]+1,8)
        line(g,32,58,42,86,26); line(g,64,72,42,86,26)
        rect(g,32,80,50,84,26); rect(g,33,81,49,83,24)
        thickline(g,32,82,18,82,23,1)

def static_down(g, meta=False):
    torso_front(g); pauldrons_front(g); collar(g); head_front(g, meta)

def static_up(g, meta=False):
    torso_back(g); pauldrons_front(g); collar(g); head_up(g, meta)

def legs_layer(g):
    legs_front(g)

def arms_layer(g, meta=False):
    arms_front(g)
    if not meta: hilts_blades_front(g)

# ---------- left ----------
def left_cape(g):
    for y in range(44, 101):
        t = (y - 44) / 56.0
        a = 74 + int(16 * t)
        b = 88 + int(10 * math.sin(t * math.pi))
        hline(g, a, b, y, 16)
    hline(g, 74, 86, 44, 14); hline(g, 74, 86, 45, 15); hline(g, 74, 80, 46, 18)
    for y in range(48, 99, 5):
        t = (y - 44) / 56.0
        a = 74 + int(16 * t); b = 88 + int(10 * math.sin(t * math.pi))
        if b - a > 7:
            vline(g, a + 3, y, min(y + 4, 100), 17)
            vline(g, b - 3, y, min(y + 4, 100), 17)
    for x in range(78, 100, 4):
        vline(g, x, 95, 100, 16)

def left_back_arm(g, meta=False):
    rect(g, 66, 52, 76, 70, 10); vline(g, 66, 54, 66, 12)
    rect(g, 64, 68, 78, 82, 11); hline(g, 64, 78, 68, 14); hline(g, 64, 78, 69, 15)
    rect(g, 68, 82, 78, 88, 9); hline(g, 68, 78, 84, 10)
    if not meta:
        hline(g, 66, 80, 86, 14); hline(g, 66, 80, 87, 15)
        draw_blade(g, curve_points((74, 88), (86, 94), (100, 102)))

def left_tabard(g):
    rect(g, 58, 82, 68, 100, 16); vline(g, 59, 84, 98, 17); vline(g, 67, 84, 98, 17)
    hline(g, 58, 68, 100, 16); hline(g, 59, 67, 99, 15)

def left_back_leg(g):
    rect(g, 66, 82, 76, 96, 10); vline(g, 66, 84, 94, 9)
    rect(g, 66, 94, 78, 100, 11); hline(g, 67, 77, 95, 12); hline(g, 66, 78, 97, 14)
    rect(g, 66, 100, 78, 111, 10); vline(g, 67, 101, 109, 12); vline(g, 77, 101, 110, 9)
    rect(g, 66, 110, 80, 116, 23); hline(g, 67, 79, 111, 10); hline(g, 67, 79, 116, 9)

def left_front_leg(g):
    rect(g, 54, 82, 64, 96, 10); vline(g, 54, 84, 94, 12); vline(g, 63, 84, 94, 9)
    rect(g, 52, 94, 65, 100, 11); hline(g, 53, 64, 95, 13); hline(g, 52, 65, 97, 14)
    rect(g, 52, 100, 64, 111, 10); vline(g, 53, 101, 109, 12); vline(g, 63, 101, 110, 9)
    rect(g, 48, 110, 64, 116, 23); hline(g, 49, 63, 111, 10); hline(g, 49, 63, 116, 9)
    rect(g, 48, 111, 52, 114, 12)

def left_static_body(g, meta=False):
    rect(g,52,48,78,70,12); rect(g,50,46,80,78,11)
    vline(g,78,50,76,10); vline(g,50,50,76,13); vline(g,51,50,76,12)
    rect(g,52,48,68,70,4); rect(g,62,48,68,70,5)
    hline(g,54,66,54,5); hline(g,54,66,60,5); hline(g,56,64,66,5)
    vline(g,58,50,68,5)
    line(g,54,48,60,60,10); rect(g,68,48,78,70,10)
    rect(g,57,53,63,61,7); rect(g,58,55,62,59,25); px(g,59,56,26); px(g,61,58,1)
    rect(g,50,78,80,82,9); hline(g,50,80,78,14); hline(g,50,80,82,15)
    rect(g,56,78,62,82,14); rect(g,57,79,61,81,25); px(g,58,79,26)
    hline(g,70,82,40,10); rect(g,70,41,84,50,10); hline(g,72,82,49,9)
    hline(g,72,82,41,12); hline(g,70,84,50,14)
    hline(g,44,58,40,12); hline(g,42,60,41,12); rect(g,40,42,60,49,12)
    hline(g,42,58,50,11); hline(g,44,56,51,10); hline(g,41,59,49,14)
    rect(g,40,42,44,46,13)
    hline(g,42,46,36,12); hline(g,41,45,37,12); hline(g,41,45,38,13)
    vline(g,41,38,41,13); vline(g,46,37,41,10)
    px(g,44,43,24); px(g,48,43,24); px(g,52,43,24); px(g,56,43,24)
    rect(g,56,38,68,44,5); rect(g,52,41,72,46,10)
    hline(g,53,71,41,12); hline(g,54,70,42,14); hline(g,55,69,43,24)
    head_left(g, meta)

def left_front_arm_blade(g, meta=False):
    rect(g, 46, 54, 56, 70, 10); vline(g, 46, 56, 68, 12); vline(g, 55, 56, 69, 9)
    rect(g, 40, 68, 56, 84, 12); vline(g, 41, 70, 81, 13); vline(g, 55, 70, 83, 10)
    hline(g, 40, 56, 68, 14); hline(g, 40, 56, 69, 15)
    rect(g, 40, 84, 50, 90, 9); hline(g, 41, 49, 85, 10)
    if not meta:
        hline(g, 38, 52, 88, 14); hline(g, 38, 52, 89, 15)
        rect(g, 42, 89, 48, 95, 9); hline(g, 43, 47, 90, 15); px(g, 45, 96, 14)
        draw_blade(g, curve_points((45, 91), (34, 99), (18, 104)))

# ---------- builders ----------
SHADOW = to_image(shadow_layer())

def build_down(p, up=False, meta=False):
    base = SHADOW.copy()
    body = p.get('body', (0, 0))
    wing = p.get('wing', (0, 0))
    wings = layer_image(lambda g: wings_layer(g, wing[0], wing[1], meta))
    base = composite(base, wings, body[0], body[1])

    static = layer_image(lambda g: (static_up(g, meta) if up else static_down(g, meta)))
    base = composite(base, static, body[0], body[1])

    legs = layer_image(legs_layer)
    left_leg = isolate(legs, (0, 78, 64, 128))
    right_leg = isolate(legs, (64, 78, 128, 128))
    L = p.get('L', (0, 0)); R = p.get('R', (0, 0))
    base = composite(base, left_leg, L[0], L[1])
    base = composite(base, right_leg, R[0], R[1])

    arms = layer_image(lambda g: arms_layer(g, meta))
    left_arm = isolate(arms, (0, 48, 64, 128))
    right_arm = isolate(arms, (64, 48, 128, 128))
    aL = p.get('armL', (0, 0, 0)); aR = p.get('armR', (0, 0, 0))
    left_arm = rotate_layer(left_arm, (40, 56), aL[0])
    right_arm = rotate_layer(right_arm, (88, 56), aR[0])
    base = composite(base, left_arm, body[0] + aL[1], body[1] + aL[2])
    base = composite(base, right_arm, body[0] + aR[1], body[1] + aR[2])

    if meta:
        bow = layer(); draw_bow(bow, 'up' if up else 'down')
        base = composite(base, to_image(outline(bow, 1)), 0, 0)
    return base

def build_left(p, meta=False):
    base = SHADOW.copy()
    body = p.get('bodyL', p.get('body', (0, 0)))
    wing = p.get('wing', (0, 0))
    base = composite(base, layer_image(lambda g: wings_layer(g, wing[0], wing[1], meta)), body[0], body[1])

    barm = p.get('barm', (0, 0, 0))
    back = layer_image(lambda g: left_back_arm(g, meta))
    back = rotate_layer(back, (72, 56), barm[0])
    base = composite(base, back, body[0] + barm[1], body[1] + barm[2])

    base = composite(base, layer_image(left_tabard), body[0], body[1])

    legs = layer_image(lambda g: (left_back_leg(g), left_front_leg(g)))
    back_leg = isolate(legs, (66, 78, 128, 128))
    front_leg = isolate(legs, (40, 78, 66, 128))
    B = p.get('back', (0, 0)); F = p.get('front', (0, 0))
    base = composite(base, back_leg, B[0], B[1])
    base = composite(base, front_leg, F[0], F[1])

    base = composite(base, layer_image(lambda g: left_static_body(g, meta)), body[0], body[1])

    farm = p.get('farm', (0, 0, 0))
    front = layer_image(lambda g: left_front_arm_blade(g, meta))
    front = rotate_layer(front, (52, 56), farm[0])
    base = composite(base, front, body[0] + farm[1], body[1] + farm[2])

    if meta:
        bow = layer(); draw_bow(bow, 'left')
        base = composite(base, to_image(outline(bow, 1)), 0, 0)
    return base

# ---------- animation parameters ----------
WALK = [
    dict(L=(-3, 0), R=(3, -2), armL=(0, 0, 2), armR=(0, 0, -2), body=(0, 0),
         front=(-4, 0), back=(3, -2), farm=(0, 2, 0), barm=(0, -2, 0), bodyL=(0, 0), wing=(-2, 0)),
    dict(L=(0, -1), R=(0, 0), armL=(0, 0, 0), armR=(0, 0, 0), body=(0, -1),
         front=(0, -1), back=(0, 0), farm=(0, 0, 0), barm=(0, 0, 0), bodyL=(0, -1), wing=(-6, 0)),
    dict(L=(-3, -2), R=(3, 0), armL=(0, 0, -2), armR=(0, 0, 2), body=(0, 0),
         front=(3, -2), back=(-4, 0), farm=(0, -2, 0), barm=(0, 2, 0), bodyL=(0, 0), wing=(2, 0)),
    dict(L=(0, 0), R=(0, -1), armL=(0, 0, 0), armR=(0, 0, 0), body=(0, -1),
         front=(0, 0), back=(0, -1), farm=(0, 0, 0), barm=(0, 0, 0), bodyL=(0, -1), wing=(6, 0)),
]

ATTACK = [
    dict(L=(-1, 0), R=(1, 0), armL=(4, 0, -1), armR=(-4, 0, -1), body=(0, 0),
         front=(-1, 0), back=(1, 0), farm=(3, 0, -1), barm=(-3, 0, -1), bodyL=(0, 0), wing=(-2, 0)),
    dict(L=(0, 0), R=(0, 0), armL=(12, 0, -1), armR=(-12, 0, -1), body=(0, -1),
         front=(0, 0), back=(0, 0), farm=(10, 0, 0), barm=(-10, 0, 0), bodyL=(1, -1), wing=(-8, 2)),
    dict(L=(0, 0), R=(0, 0), armL=(-16, 0, 1), armR=(16, 0, 1), body=(0, 1),
         front=(-2, 0), back=(1, 0), farm=(-14, 0, 0), barm=(12, 0, 0), bodyL=(-1, 1), wing=(-4, 0)),
    dict(L=(0, 0), R=(0, 0), armL=(4, 0, 0), armR=(-4, 0, 0), body=(0, 0),
         front=(0, 0), back=(0, 0), farm=(4, 0, 0), barm=(-4, 0, 0), bodyL=(0, 0), wing=(-2, 0)),
]

IDLE = dict(L=(0, 0), R=(0, 0), armL=(0, 0, 0), armR=(0, 0, 0), body=(0, 0),
            front=(0, 0), back=(0, 0), farm=(0, 0, 0), barm=(0, 0, 0),
            bodyL=(0, 0), wing=(0, 0))

def make_sheet(params):
    sheet = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    for i, p in enumerate(params):
        down = build_down(p, up=False)
        up = build_down(p, up=True)
        left = build_left(p)
        right = mirror(left)
        sheet.paste(down, (i * 128, 0))
        sheet.paste(left, (i * 128, 128))
        sheet.paste(right, (i * 128, 256))
        sheet.paste(up, (i * 128, 384))
    return sheet

root = '/home/main/VsProjects/MyHomepage/backend/static/assets/lht/sprites/heroes/terrorblade'

def make_static_sheet(params, meta=False):
    sheet = Image.new('RGBA', (512, 128), (0, 0, 0, 0))
    down = build_down(params, up=False, meta=meta)
    left = build_left(params, meta=meta)
    right = mirror(left)
    up = build_down(params, up=True, meta=meta)
    for i, fr in enumerate([down, left, right, up]):
        sheet.paste(fr, (i * 128, 0))
    return sheet

idle = make_static_sheet(IDLE, False)
walk = make_sheet(WALK)
attack = make_sheet(ATTACK)
meta = make_static_sheet(IDLE, True)

idle.save(root + '/terrorblade_idle_4dir.png')
walk.save(root + '/terrorblade_walk_4dir.png')
attack.save(root + '/terrorblade_attack_4dir.png')
meta.save(root + '/terrorblade_metamorphosis_4dir.png')

contact = Image.new('RGBA', (1024, 640), (16, 20, 23, 255))
contact.alpha_composite(idle, (0, 0))
contact.alpha_composite(meta, (512, 0))
contact.alpha_composite(walk, (0, 128))
contact.alpha_composite(attack, (512, 128))
contact.save(root + '/terrorblade_contact_sheet.png')

print('idle', idle.size, 'walk', walk.size, 'attack', attack.size, 'meta', meta.size, 'contact', contact.size)
for name, sheet in [('idle', idle), ('walk', walk), ('attack', attack), ('meta', meta)]:
    print(name)
    cols, rows = (4, 1) if name in ('idle', 'meta') else (4, 4)
    for r in range(rows):
        for c in range(cols):
            cell = sheet.crop((c * 128, r * 128, (c + 1) * 128, (r + 1) * 128))
            print(' ', r, c, cell.getbbox())

from PIL import Image
import math

W = 128
PAL = {
    0:(0,0,0,0), 1:(10,7,18,255), 2:(23,18,38,255), 3:(11,8,20,255),
    4:(240,201,164,255), 5:(201,148,112,255),
    6:(245,242,255,255), 7:(214,208,255,255), 8:(164,157,219,255),
    9:(25,18,51,255), 10:(42,29,90,255), 11:(68,48,150,255), 12:(108,86,207,255), 13:(168,149,255,255),
    14:(226,182,92,255), 15:(142,102,33,255),
    16:(53,18,76,255), 17:(95,39,133,255), 18:(138,69,181,255),
    19:(44,76,140,255), 20:(127,176,255,255), 21:(221,242,255,255),
    22:(174,240,255,255), 23:(23,16,41,255), 24:(205,217,242,255),
    25:(176,108,255,255), 26:(230,204,255,255),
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
    rect(g,50,48,78,70,12)
    rect(g,52,50,60,58,13)
    line(g,52,48,60,60,10); line(g,78,48,70,60,10)
    rect(g,59,53,69,63,14); rect(g,61,55,67,61,25); rect(g,62,56,64,58,26)
    px(g,63,57,26); px(g,65,59,1); px(g,66,60,1)
    hline(g,50,78,70,14); hline(g,50,78,71,15)
    rect(g,50,72,78,78,10)
    vline(g,63,73,77,9); vline(g,64,73,77,9)
    hline(g,52,76,74,9); hline(g,52,76,76,9)
    rect(g,48,78,80,82,9); hline(g,48,80,78,14); hline(g,48,80,82,15)
    rect(g,60,78,68,82,14); rect(g,62,79,66,81,25); px(g,63,79,26)
    px(g,50,80,14); px(g,78,80,14)
    # tabard
    rect(g,58,82,70,100,16); vline(g,59,84,98,17); vline(g,69,84,98,17)
    hline(g,58,70,100,16); hline(g,59,69,99,15); vline(g,64,84,98,9)
    hline(g,59,69,84,18)

def torso_back(g):
    rect(g,46,46,82,78,11)
    vline(g,46,50,76,10); vline(g,82,50,76,10); vline(g,47,50,76,9); vline(g,81,50,76,9)
    rect(g,50,48,78,70,12)
    rect(g,52,50,60,58,13)
    line(g,52,48,60,60,10); line(g,78,48,70,60,10)
    hline(g,50,78,70,14); hline(g,50,78,71,15)
    vline(g,63,72,78,9); vline(g,64,72,78,9)
    rect(g,48,78,80,82,9); hline(g,48,80,78,14); hline(g,48,80,82,15)
    rect(g,60,78,68,82,14); rect(g,62,79,66,81,25); px(g,63,79,26)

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
def head_front(g):
    # jagged hair top
    hline(g,50,78,11,6); hline(g,49,79,12,6); hline(g,48,80,13,7)
    rect(g,48,14,80,18,7)
    hline(g,47,81,15,6); hline(g,48,80,16,6); hline(g,50,78,17,8); hline(g,52,76,18,8)
    # tapered side hair
    rect(g,47,19,49,23,7); px(g,47,24,7); px(g,48,25,7); px(g,49,26,8); px(g,50,27,8)
    rect(g,79,19,81,23,7); px(g,81,24,7); px(g,80,25,7); px(g,79,26,8); px(g,78,27,8)
    # face
    rect(g,51,21,77,36,4); rect(g,73,21,77,36,5)
    hline(g,52,76,37,4); hline(g,56,72,38,4)
    # fringe
    hline(g,51,57,21,7); hline(g,55,61,22,8); hline(g,67,73,21,7); hline(g,71,77,22,8)
    # circlet
    hline(g,50,78,19,14); hline(g,50,78,20,15)
    rect(g,60,16,68,22,25); rect(g,62,17,64,19,26); px(g,65,18,26); px(g,66,20,1)
    # brows / eyes
    hline(g,54,61,26,1); hline(g,67,74,26,1)
    rect(g,55,27,61,31,1); rect(g,56,28,60,30,22); px(g,57,28,21); px(g,59,30,19)
    rect(g,67,27,73,31,1); rect(g,68,28,72,30,22); px(g,69,28,21); px(g,71,30,19)
    # nose / mouth
    rect(g,62,30,66,34,5); px(g,63,31,4); px(g,62,34,1); px(g,66,34,1)
    hline(g,59,69,36,5); hline(g,60,68,37,1)
    # ears
    rect(g,48,27,51,33,4); vline(g,48,28,32,5)
    rect(g,77,27,80,33,4); vline(g,80,28,32,5)
    # hair shading / strands
    vline(g,48,20,30,8); vline(g,80,20,30,8)
    vline(g,52,21,26,8); vline(g,76,21,26,8)
    hline(g,50,58,17,6); hline(g,56,64,16,6); hline(g,64,72,17,6); hline(g,70,78,16,6)
    hline(g,51,57,23,8); hline(g,71,77,23,8)
    # spikes
    for sx,sy in [(52,15),(54,13),(60,12),(62,11),(66,11),(68,12),(74,13),(76,15)]:
        px(g,sx,sy,6); px(g,sx+1,sy,7); px(g,sx,sy+1,8)

def head_left(g):
    hline(g,56,74,11,6); hline(g,52,78,12,6); hline(g,49,81,13,6)
    rect(g,47,14,83,18,7)
    hline(g,47,84,15,6); hline(g,48,83,16,6); hline(g,50,82,17,8)
    for y in range(18,38):
        if y<22: a,b=64,84
        elif y<29: a,b=65,84
        elif y<33: a,b=66,83
        elif y<36: a,b=68,82
        else: a,b=70,80
        hline(g,a,b,y,7)
    # jagged hair strands at the back
    px(g,84,24,8); px(g,83,28,8); px(g,82,31,8); px(g,80,34,8); px(g,78,36,8)
    rect(g,46,21,64,36,4); rect(g,58,21,64,36,5)
    hline(g,48,60,37,4); hline(g,52,58,38,4)
    px(g,44,28,4); px(g,43,29,4); px(g,43,30,5); px(g,45,30,5)
    hline(g,46,52,35,5); px(g,47,36,1)
    rect(g,49,27,54,31,1); rect(g,50,28,53,30,22); px(g,51,28,21); px(g,53,30,19)
    hline(g,48,55,26,1)
    rect(g,60,28,63,33,4); vline(g,63,29,32,5)
    hline(g,46,62,21,7); hline(g,44,54,22,8); hline(g,58,66,20,8)
    hline(g,47,80,19,14); hline(g,47,80,20,15)
    rect(g,68,16,74,22,25); rect(g,70,17,72,19,26); px(g,73,18,26); px(g,74,20,1)
    vline(g,78,20,33,6); vline(g,82,20,30,8); vline(g,66,22,34,8)
    hline(g,50,58,17,6); hline(g,66,74,16,6); hline(g,72,80,18,6)
    for sx,sy in [(52,15),(54,13),(60,12),(62,11),(70,11),(74,13),(80,15),(82,17)]:
        px(g,sx,sy,6); px(g,sx+1,sy,7); px(g,sx,sy+1,8)

def head_up(g):
    hline(g,56,72,11,6); hline(g,52,76,12,6); hline(g,49,79,13,6)
    rect(g,47,14,81,18,7)
    hline(g,47,81,15,6); hline(g,48,80,16,6); hline(g,50,78,17,8)
    for y in range(18,38):
        if y<24: a,b=47,81
        elif y<30: a,b=48,80
        elif y<34: a,b=49,79
        elif y<37: a,b=51,77
        else: a,b=54,74
        hline(g,a,b,y,7)
    vline(g,63,15,36,8); vline(g,64,15,36,8)
    vline(g,49,20,33,8); vline(g,79,20,33,8)
    hline(g,50,58,17,6); hline(g,56,64,16,6); hline(g,64,72,17,6); hline(g,70,78,16,6)
    px(g,47,28,8); px(g,48,31,8); px(g,49,34,8); px(g,80,28,8); px(g,79,31,8); px(g,78,34,8)
    hline(g,50,78,19,14); hline(g,50,78,20,15)
    rect(g,60,16,68,22,25); rect(g,62,17,64,19,26); px(g,65,18,26); px(g,66,20,1)
    for sx,sy in [(52,15),(54,13),(60,12),(62,11),(66,11),(68,12),(74,13),(76,15)]:
        px(g,sx,sy,6); px(g,sx+1,sy,7); px(g,sx,sy+1,8)

# ---------- frames ----------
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
def static_down(g):
    torso_front(g); pauldrons_front(g); collar(g); head_front(g)

def static_up(g):
    for y in range(44, 101):
        t = (y - 44) / 56.0
        a = 54 + int(4 * t); b = 74 - int(4 * t)
        hline(g, a, b, y, 16)
    hline(g, 54, 74, 44, 17); hline(g, 53, 75, 45, 17)
    for y in range(48, 99, 6):
        vline(g, 60 + (y - 48) // 6, y, min(y + 5, 100), 17)
        vline(g, 68 - (y - 48) // 6, y, min(y + 5, 100), 17)
    hline(g, 54, 74, 100, 16); hline(g, 55, 73, 101, 15)
    torso_back(g); pauldrons_front(g); collar(g); head_up(g)
    rect(g, 59, 55, 69, 63, 14); rect(g, 61, 57, 67, 61, 25)
    rect(g, 62, 58, 64, 60, 26); px(g, 65, 59, 1)

def legs_layer(g):
    legs_front(g)

def arms_layer(g):
    arms_front(g); hilts_blades_front(g)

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

def left_back_arm(g):
    rect(g, 66, 52, 76, 70, 10); vline(g, 66, 54, 66, 12)
    rect(g, 64, 68, 78, 82, 11); hline(g, 64, 78, 68, 14); hline(g, 64, 78, 69, 15)
    rect(g, 68, 82, 78, 88, 9); hline(g, 68, 78, 84, 10)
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

def left_static_body(g):
    rect(g, 52, 48, 78, 70, 12); rect(g, 50, 46, 80, 78, 11)
    vline(g, 78, 50, 76, 10); vline(g, 50, 50, 76, 13); vline(g, 51, 50, 76, 12)
    rect(g, 50, 48, 66, 70, 12); rect(g, 52, 50, 58, 58, 13)
    line(g, 54, 48, 60, 60, 10)
    rect(g, 57, 53, 63, 61, 14); rect(g, 58, 55, 62, 59, 25); px(g, 59, 56, 26); px(g, 61, 58, 1)
    rect(g, 50, 78, 80, 82, 9); hline(g, 50, 80, 78, 14); hline(g, 50, 80, 82, 15)
    rect(g, 56, 78, 62, 82, 14); rect(g, 57, 79, 61, 81, 25); px(g, 58, 79, 26)
    hline(g, 70, 82, 40, 10); rect(g, 70, 41, 84, 50, 10); hline(g, 72, 82, 49, 9)
    hline(g, 72, 82, 41, 12); hline(g, 70, 84, 50, 14)
    hline(g, 44, 58, 40, 12); hline(g, 42, 60, 41, 12); rect(g, 40, 42, 60, 49, 12)
    hline(g, 42, 58, 50, 11); hline(g, 44, 56, 51, 10); hline(g, 41, 59, 49, 14)
    rect(g, 40, 42, 44, 46, 13)
    hline(g, 42, 46, 36, 12); hline(g, 41, 45, 37, 12); hline(g, 41, 45, 38, 13)
    vline(g, 41, 38, 41, 13); vline(g, 46, 37, 41, 10)
    px(g, 44, 43, 24); px(g, 48, 43, 24); px(g, 52, 43, 24); px(g, 56, 43, 24)
    rect(g, 56, 38, 68, 44, 5); rect(g, 52, 41, 72, 46, 10)
    hline(g, 53, 71, 41, 12); hline(g, 54, 70, 42, 14); hline(g, 55, 69, 43, 24)
    head_left(g)

def left_front_arm_blade(g):
    rect(g, 46, 54, 56, 70, 10); vline(g, 46, 56, 68, 12); vline(g, 55, 56, 69, 9)
    rect(g, 40, 68, 56, 84, 12); vline(g, 41, 70, 81, 13); vline(g, 55, 70, 83, 10)
    hline(g, 40, 56, 68, 14); hline(g, 40, 56, 69, 15)
    rect(g, 40, 84, 50, 90, 9); hline(g, 41, 49, 85, 10)
    hline(g, 38, 52, 88, 14); hline(g, 38, 52, 89, 15)
    rect(g, 42, 89, 48, 95, 9); hline(g, 43, 47, 90, 15); px(g, 45, 96, 14)
    draw_blade(g, curve_points((45, 91), (34, 99), (18, 104)))

# ---------- builders ----------
SHADOW = to_image(shadow_layer())

def build_down(p, up=False):
    base = SHADOW.copy()
    body = p.get('body', (0, 0))
    static = layer_image(static_up if up else static_down)
    base = composite(base, static, body[0], body[1])

    legs = layer_image(legs_layer)
    left_leg = isolate(legs, (0, 78, 64, 128))
    right_leg = isolate(legs, (64, 78, 128, 128))
    L = p.get('L', (0, 0)); R = p.get('R', (0, 0))
    base = composite(base, left_leg, L[0], L[1])
    base = composite(base, right_leg, R[0], R[1])

    arms = layer_image(arms_layer)
    left_arm = isolate(arms, (0, 48, 64, 128))
    right_arm = isolate(arms, (64, 48, 128, 128))
    aL = p.get('armL', (0, 0, 0)); aR = p.get('armR', (0, 0, 0))
    left_arm = rotate_layer(left_arm, (40, 56), aL[0])
    right_arm = rotate_layer(right_arm, (88, 56), aR[0])
    base = composite(base, left_arm, body[0] + aL[1], body[1] + aL[2])
    base = composite(base, right_arm, body[0] + aR[1], body[1] + aR[2])
    return base

def build_left(p):
    base = SHADOW.copy()
    body = p.get('bodyL', p.get('body', (0, 0)))

    base = composite(base, layer_image(left_cape), body[0], body[1])

    barm = p.get('barm', (0, 0, 0))
    back = layer_image(left_back_arm)
    back = rotate_layer(back, (72, 56), barm[0])
    base = composite(base, back, body[0] + barm[1], body[1] + barm[2])

    base = composite(base, layer_image(left_tabard), body[0], body[1])

    legs = layer_image(lambda g: (left_back_leg(g), left_front_leg(g)))
    back_leg = isolate(legs, (66, 78, 128, 128))
    front_leg = isolate(legs, (40, 78, 66, 128))
    B = p.get('back', (0, 0)); F = p.get('front', (0, 0))
    base = composite(base, back_leg, B[0], B[1])
    base = composite(base, front_leg, F[0], F[1])

    base = composite(base, layer_image(left_static_body), body[0], body[1])

    farm = p.get('farm', (0, 0, 0))
    front = layer_image(left_front_arm_blade)
    front = rotate_layer(front, (52, 56), farm[0])
    base = composite(base, front, body[0] + farm[1], body[1] + farm[2])
    return base

# ---------- animation parameters ----------
WALK = [
    dict(L=(-3, 0), R=(3, -2), armL=(0, 0, 2), armR=(0, 0, -2), body=(0, 0),
         front=(-4, 0), back=(3, -2), farm=(0, 2, 0), barm=(0, -2, 0), bodyL=(0, 0)),
    dict(L=(0, -1), R=(0, 0), armL=(0, 0, 0), armR=(0, 0, 0), body=(0, -1),
         front=(0, -1), back=(0, 0), farm=(0, 0, 0), barm=(0, 0, 0), bodyL=(0, -1)),
    dict(L=(-3, -2), R=(3, 0), armL=(0, 0, -2), armR=(0, 0, 2), body=(0, 0),
         front=(3, -2), back=(-4, 0), farm=(0, -2, 0), barm=(0, 2, 0), bodyL=(0, 0)),
    dict(L=(0, 0), R=(0, -1), armL=(0, 0, 0), armR=(0, 0, 0), body=(0, -1),
         front=(0, 0), back=(0, -1), farm=(0, 0, 0), barm=(0, 0, 0), bodyL=(0, -1)),
]

ATTACK = [
    dict(L=(-1, 0), R=(1, 0), armL=(4, 0, -1), armR=(-4, 0, -1), body=(0, 0),
         front=(-1, 0), back=(1, 0), farm=(3, 0, -1), barm=(-3, 0, -1), bodyL=(0, 0)),
    dict(L=(0, 0), R=(0, 0), armL=(12, 0, -1), armR=(-12, 0, -1), body=(0, -1),
         front=(0, 0), back=(0, 0), farm=(10, 0, 0), barm=(-10, 0, 0), bodyL=(1, -1)),
    dict(L=(0, 0), R=(0, 0), armL=(-20, 0, 1), armR=(20, 0, 1), body=(0, 1),
         front=(-2, 0), back=(1, 0), farm=(-18, 0, 0), barm=(15, 0, 0), bodyL=(-1, 1)),
    dict(L=(0, 0), R=(0, 0), armL=(4, 0, 0), armR=(-4, 0, 0), body=(0, 0),
         front=(0, 0), back=(0, 0), farm=(4, 0, 0), barm=(-4, 0, 0), bodyL=(0, 0)),
]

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

def make_gif(sheet, path, duration):
    frames = []
    for i in range(4):
        strip = Image.new('RGBA', (512, 128), (0, 0, 0, 0))
        for row in range(4):
            cell = sheet.crop((i * 128, row * 128, (i + 1) * 128, (row + 1) * 128))
            strip.paste(cell, (row * 128, 0))
        canvas = Image.new('RGBA', (512, 128), (16, 20, 23, 255))
        canvas.alpha_composite(strip)
        frames.append(canvas.convert('RGB').convert('P', palette=Image.ADAPTIVE, colors=128))
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=duration, loop=0, disposal=2)

root = '/home/main/VsProjects/MyHomepage/backend/static/assets/lht/sprites/heroes/anti_mage'
walk = make_sheet(WALK)
attack = make_sheet(ATTACK)
walk.save(root + '/anti_mage_walk_4dir.png')
attack.save(root + '/anti_mage_attack_4dir.png')
make_gif(walk, root + '/previews/anti_mage_walk.gif', 110)
make_gif(attack, root + '/previews/anti_mage_attack.gif', 150)

for name, sheet in [('walk', walk), ('attack', attack)]:
    print(name, sheet.size)
    for row in range(4):
        for col in range(4):
            cell = sheet.crop((col * 128, row * 128, (col + 1) * 128, (row + 1) * 128))
            print(' ', row, col, cell.getbbox())
print('saved')

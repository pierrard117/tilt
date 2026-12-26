# Blender (bpy) : modélise le télescope Webb, en mètres, et l'exporte. Usage : python3 telescope.py <dossier de sortie>
# Repère : +y = là où il regarde, +z = côté froid, -z = vers le Soleil. Proportions d'après les dimensions publiées par la NASA.
import bpy,bmesh,math,sys,random
from math import pi,cos,sin,sqrt
from mathutils import Vector,Matrix,noise
OUT=sys.argv[1].rstrip('/')+'/'
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
MATS={};P={};H=4.3 # hauteur de l'axe optique
def mat(n):
    if n not in MATS:MATS[n]=bpy.data.materials.new(n)
    return MATS[n]
def poser(piece,bm,m,piv=(0,0,0),bis=0,seg=1,lisse=30,M=None):
    if M:bm.transform(M)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(piece);bm.to_mesh(me);bm.free();o=bpy.data.objects.new(piece,me);sc.collection.objects.link(o);me.materials.append(mat(m))
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    if bis:
        d=o.modifiers.new('b','BEVEL');d.width=bis;d.segments=seg;d.limit_method='ANGLE';d.angle_limit=.5;bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(lisse));P.setdefault(piece,[piv,[]])[1].append(o);return o
def boite(piece,c,t,m,piv=(0,0,0),bis=.03,M=None):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);b.transform(Matrix.Translation(c)@Matrix.Diagonal((*t,1)));return poser(piece,b,m,piv,bis,2,30,M)
def barre(piece,a,b_,r,m,piv=(0,0,0),n=12,r2=None):
    a,b_=Vector(a),Vector(b_);d=b_-a;b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r2 or r,depth=d.length);return poser(piece,b,m,piv,0,1,40,Matrix.Translation((a+b_)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4())
def prisme(pts,y0,y1):
    b=bmesh.new();f=b.faces.new([b.verts.new((x,y0,z)) for x,z in pts]);r=bmesh.ops.extrude_face_region(b,geom=[f]);bmesh.ops.translate(b,verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,y1-y0,0));return b
# --- 18 miroirs : hexagones de 1,32 m, sur une courbure commune ---
PAS=1.327;SEG=[]
for q in range(-2,3):
    for r in range(-2,3):
        if 0<max(abs(q),abs(r),abs(q+r))<=2:SEG.append((PAS*sqrt(3)/2*q,PAS*(r+q/2)))
SEG.sort(key=lambda p:(round(math.hypot(*p),2),math.atan2(p[0],p[1])));COURB=16.
ry=lambda x,z:(x*x+z*z)/(2*COURB)
R6=1.30/sqrt(3)
for i,(x,z) in enumerate(SEG):
    n='miroir_%02d'%(i+1);c=(x,ry(x,z),H+z);b=bmesh.new();N=9
    # face avant finement maillée et concave
    V={}
    ax=[Vector((R6*cos(k*pi/3),0,R6*sin(k*pi/3))) for k in range(6)]
    def pt(p):
        k=(round(p.x,4),round(p.z,4))
        if k not in V:
            e=max(0,(max(abs(p.z)/(R6*sqrt(3)/2),abs(p.x*sqrt(3)/2+p.z/2)/(R6*sqrt(3)/2),abs(p.x*sqrt(3)/2-p.z/2)/(R6*sqrt(3)/2))-.985)/.015)
            V[k]=b.verts.new((p.x,.05+ry(x+p.x,z+p.z)-ry(x,z)-.014*e,p.z))
        return V[k]
    rad=[j/N*.985 for j in range(N+1)]+[1]
    for k in range(6):
        A,B=ax[k],ax[(k+1)%6]
        L=[[(A*r).lerp(B*r,t/max(1,min(j,N))) for t in range(max(1,min(j,N))+1)] if j else [Vector()] for j,r in enumerate(rad)]
        for j in range(1,len(rad)):
            a_,b_=L[j-1],L[j]
            if len(a_)==len(b_):
                for t in range(len(a_)-1):b.faces.new([pt(a_[t]),pt(b_[t]),pt(b_[t+1]),pt(a_[t+1])])
            else:
                for t in range(len(b_)-1):
                    b.faces.new([pt(a_[t]),pt(b_[t]),pt(b_[t+1])])
                    if t<len(a_)-1:b.faces.new([pt(a_[t]),pt(b_[t+1]),pt(a_[t+1])])
    poser(n,b,'or',c,0,1,25,Matrix.Translation(c))
    pb=prisme([(v.x,v.z) for v in ax],-.02,.03)
    for v in pb.verts:v.co.y+=ry(x+v.co.x,z+v.co.z)-ry(x,z)
    poser(n,pb,'beryllium',c,.008,1,30,Matrix.Translation(c))
    # dos nervuré et vérins
    for k in range(3):boite(n,(c[0],c[1]-.05,c[2]),(.07,.07,1.05),'beryllium',c,0,Matrix.Translation(c)@Matrix.Rotation(k*pi/3,4,'Y')@Matrix.Translation([-w for w in c]))
    for k in range(3):a=k*2*pi/3+pi/2;barre(n,(c[0]+.3*cos(a),c[1]-.05,c[2]+.3*sin(a)),(c[0]+.12*cos(a),c[1]-.3,c[2]+.12*sin(a)),.022,'noir',c,8)
# --- Structures arrière : centre et deux ailes (3 miroirs chacune) ---
XA=PAS*sqrt(3)/2*1.5
def fond_panier(piece,sg,piv):
    for x,z in sg:
        h=[(x+.62*cos(k*pi/3),H+z+.62*sin(k*pi/3)) for k in range(6)]
        for k in range(6):a,b_=h[k],h[(k+1)%6];y=ry(x,z)-.42;barre(piece,(a[0],y,a[1]),(b_[0],y,b_[1]),.034,'carbone',piv,8);barre(piece,(a[0],y,a[1]),(x,y+.13,H+z),.026,'carbone',piv,8)
ce=[p for p in SEG if abs(p[0])<XA];ga=[p for p in SEG if p[0]<-XA];dr=[p for p in SEG if p[0]>XA]
PG=(-XA,-.25,H);PD=(XA,-.25,H)
fond_panier('dos',ce+[(0,0)],(0,0,0));fond_panier('aile_g',ga,PG);fond_panier('aile_d',dr,PD)
for x in(-1.5,-.75,0,.75,1.5):barre('dos',(x,-.62,H-2.3),(x,-.62,H+2.3),.05,'carbone')
for z in(-2.2,-1.1,0,1.1,2.2):barre('dos',(-1.65,-.62,H+z),(1.65,-.62,H+z),.05,'carbone')
for s,n,pv in((-1,'aile_g',PG),(1,'aile_d',PD)):
    barre(n,(s*XA,-.32,H-1.9),(s*XA,-.32,H+1.9),.06,'carbone',pv)
    for z in(-1.4,0,1.4):barre(n,(s*XA,-.32,H+z),(s*(XA+1.0),-.18,H+z),.04,'carbone',pv,8)
# optique centrale : cône noir
b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=False,segments=48,radius1=.52,radius2=.27,depth=1.25);poser('dos',b,'noir',lisse=60,M=Matrix.Translation((0,.62,H))@Matrix.Rotation(-pi/2,4,'X'))
poser('dos',prisme([(.6*cos(k*pi/3),H+.6*sin(k*pi/3)) for k in range(6)],-.06,.02),'noir',bis=.02)
# bloc des instruments, enveloppé de couverture thermique
boite('dos',(0,-1.75,H-.1),(2.3,2.0,2.5),'couverture',bis=.12);boite('dos',(0,-2.85,H-.2),(1.7,.35,1.7),'radiateur',bis=.05)
for z in(-.75,-.35,.05,.45,.85):boite('dos',(0,-3.04,H-.2+z*.95),(1.6,.05,.26),'radiateur',bis=.01)
boite('dos',(0,-.9,H-2.55),(2.4,1.0,.22),'carbone')
# --- Miroir secondaire et ses trois bras ---
S2=(0,7.05,H);PS=(0,.2,H+2.75)
for a,b_ in(((0,.2,H+2.75),(0,6.95,H+.32)),((-1.95,.2,H-2.05),(-.24,6.95,H-.2)),((1.95,.2,H-2.05),(.24,6.95,H-.2))):
    a,b_=Vector(a),Vector(b_);w=(b_-a).cross(Vector((0,0,1)) if abs(a.x)>.1 else Vector((1,0,0))).normalized()*.07
    barre('secondaire',a+w,b_+w*.6,.036,'carbone',PS,10);barre('secondaire',a-w,b_-w*.6,.036,'carbone',PS,10)
    for k in range(9):t0,t1=k/9,(k+1)/9;s=1 if k%2 else -1;barre('secondaire',a.lerp(b_,t0)+w*s,a.lerp(b_,t1)-w*s,.013,'carbone',PS,6)
    for k in(.5,):boite('secondaire',a.lerp(b_,k),(.24,.2,.24),'beryllium',PS,.03)
b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=64,radius1=.4,radius2=.4,depth=.14);poser('secondaire',b,'noir',PS,.02,2,30,Matrix.Translation((0,7.1,H))@Matrix.Rotation(pi/2,4,'X'))
b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=64,v_segments=48,radius=1.8);bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<sqrt(1.8**2-.375**2)],context='VERTS');poser('secondaire',b,'or',PS,0,1,60,Matrix.Translation((0,7.03,H))@Matrix.Rotation(pi/2,4,'X')@Matrix.Translation((0,0,-sqrt(1.8**2-.375**2))))
# --- Tour, satellite, panneau solaire, antenne ---
b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=40,radius1=.5,radius2=.5,depth=2.5);poser('tour',b,'couverture',(0,0,0),.02,1,40,Matrix.Translation((0,-.8,.55)))
for a in range(4):an=a*pi/2+pi/4;barre('tour',(.75*cos(an),-.8+.75*sin(an),-.7),(.95*cos(an),-.8+.7*sin(an),1.7),.045,'carbone')
boite('satellite',(0,-.6,-1.75),(3.3,3.1,1.0),'couverture_or',bis=.1);boite('satellite',(0,-.6,-1.18),(2.9,2.7,.22),'carbone',bis=.03)
for x in(-1,1):
    boite('satellite',(x*1.68,-.6,-1.75),(.06,2.3,.7),'radiateur',bis=.01)
    for y in(-1.5,.3):b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=False,segments=24,radius1=.16,radius2=.06,depth=.3);poser('satellite',b,'noir',lisse=60,M=Matrix.Translation((x*1.2,y,-2.38)))
AN=(0,-.3,-2.3);barre('antenne',(0,-.3,-2.2),(0,-.3,-2.75),.05,'beryllium',AN);b=bmesh.new();N=14
for j in range(N):
    for i in range(48):pass
vs=[[b.verts.new((.62*j/N*cos(i*pi/24),.62*j/N*sin(i*pi/24),-.25*(1-(j/N)**2)*-1)) for i in range(48)] for j in range(1,N+1)]
for j in range(N-1):
    for i in range(48):b.faces.new([vs[j][i],vs[j+1][i],vs[j+1][(i+1)%48],vs[j][(i+1)%48]])
b.faces.new(vs[0]);poser('antenne',b,'blanc',AN,0,1,60,Matrix.Translation((0,-.3,-3.0)));barre('antenne',(0,-.3,-2.75),(0,-.3,-3.2),.03,'noir',AN)
# panneau solaire : cinq volets, chacun son objet pour se déplier
for k in range(5):
    y0=-2.2-k*1.18;pv=(0,y0,-1.75);boite('solaire_%d'%(k+1),(0,y0-.59,-1.75),(2.2,1.14,.045),'carbone',pv,.01)
    for i in range(6):
        for j in range(3):boite('solaire_%d'%(k+1),(-.9+i*.36,y0-.22-j*.37,-1.777),(.345,.355,.012),'cellule',pv,0)
# --- Bouclier : une toile, posée 5 fois par l'appli. Contour en losange allongé, 21,2 x 14,2 m ---
CO=[(0,10.6),(2.3,10.3),(7.1,1.1),(7.1,-1.1),(2.9,-10.3),(0,-10.6)];CO=CO+[(-x,y) for x,y in CO[1:-1][::-1]]
def bordure(i,t):
    a,b_=Vector(CO[i]),Vector(CO[(i+1)%len(CO)]);n=Vector((b_.y-a.y,a.x-b_.x)).normalized();l=(b_-a).length;c=a.lerp(b_,t);c-=n*(-1 if n.dot(c)<0 else 1)*sin(pi*t)*.055*l;return c
CT=[bordure(i,t/30) for i in range(len(CO)) for t in range(30)]
b=bmesh.new();A=34;cen=b.verts.new((0,0,0));an=[]
def pli(x,y):
    r=math.hypot(x,y);z=noise.noise(Vector((x*.55,y*.55,3)))*.05+noise.noise(Vector((x*1.7,y*1.7,9)))*.026
    a=math.atan2(y,x);return z+.016*sin(a*61+noise.noise(Vector((x*.4,y*.4,1)))*5)*min(1,r/5)
for k in range(1,A+1):
    an.append([b.verts.new((c.x*k/A,c.y*k/A,pli(c.x*k/A,c.y*k/A))) for c in CT])
n=len(CT)
for i in range(n):b.faces.new([cen,an[0][i],an[0][(i+1)%n]])
for k in range(A-1):
    for i in range(n):b.faces.new([an[k][i],an[k+1][i],an[k+1][(i+1)%n],an[k][(i+1)%n]])
bmesh.ops.dissolve_degenerate(b,dist=.012,edges=b.edges);bmesh.ops.triangulate(b,faces=b.faces)
poser('toile',b,'toile',lisse=70)
# palettes et mâts du bouclier
for s,nm in((1,'palette_av'),(-1,'palette_ar')):
    pv=(0,s*1.9,-.75)
    boite(nm,(0,s*5.7,-1.0),(1.5,7.4,.12),'carbone',pv,.03)
    for x in(-.72,.72):barre(nm,(x,s*2,-.9),(x*(2.3 if s>0 else 3),s*10.2,-.82),.06,'carbone',pv)
    barre(nm,(-2.4,s*10.3,-.8),(2.4,s*10.3,-.8),.05,'carbone',pv)
    for x in(-2.3,2.3):barre(nm,(x,s*10.3,-.95),(x,s*10.35,.35),.035,'carbone',pv)
for s,nm in((-1,'mat_g'),(1,'mat_d')):
    for k in range(3):barre(nm,(s*(1.2+k*2),0,-.85),(s*(3.3+k*2),0,-.85),.12-k*.025,'beryllium',(0,0,0),20)
    for y in(-1.1,1.1):barre(nm,(s*7.15,0,-.85),(s*7.2,y,-.75),.035,'carbone',(0,0,0));barre(nm,(s*7.2,y,-.95),(s*7.2,y,.35),.035,'carbone',(0,0,0))
b=bmesh.new();bmesh.ops.create_cube(b,size=1);poser('volet',b,'toile_dos',(0,-10.6,-.7),0,M=Matrix.Translation((0,-11.5,-.9))@Matrix.Rotation(-.12,4,'X')@Matrix.Diagonal((2.6,1.9,.02,1)))
for n,(piv,l) in P.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:o.select_set(True)
    bpy.context.view_layer.objects.active=l[0]
    if len(l)>1:bpy.ops.object.join()
    o=bpy.context.object;o.name=n;o.data.name=n;sc.cursor.location=piv;bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
tot=0
for o in bpy.data.objects:o.data.calc_loop_triangles();t=len(o.data.loop_triangles);tot+=t;print('P',o.name,t,[round(c,2) for c in o.location])
print('triangles',tot);bpy.ops.wm.save_as_mainfile(filepath=OUT+'telescope.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'brut.glb',export_texcoords=False,export_yup=False)

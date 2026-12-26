# Blender (bpy) : modélise le mouvement et l'exporte. Usage : python3 mouvement.py <dossier de sortie> [rendu]
import bpy,math,sys
from math import pi,cos,sin
from shapely.geometry import Point,Polygon,LineString,box
from shapely.ops import unary_union as U
from shapely.affinity import rotate,translate
OUT=sys.argv[1].rstrip('/')+'/'
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
MATS={}
def mat(n):
    if n not in MATS:MATS[n]=bpy.data.materials.new(n)
    return MATS[n]
P={} # pièce -> objets à fusionner ; pivot
def fin(o,piece,m,piv,ang=30):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    o.data.materials.clear();o.data.materials.append(mat(m))
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
    P.setdefault(piece,[piv,[]])[1].append(o);return o
def plaque(piece,geo,z0,z1,m,piv=(0,0,0),bis=.25):
    """Extrude une forme 2D entre z0 et z1 avec des arêtes biseautées (anglage)."""
    cu=bpy.data.curves.new(piece,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';h=(z1-z0)/2;b=min(bis,h*.9);cu.extrude=h-b;cu.bevel_depth=b;cu.bevel_resolution=0;cu.offset=-b
    for g in (geo.geoms if hasattr(geo,'geoms') else [geo]):
        for r in [g.exterior,*g.interiors]:
            c=list(r.simplify(.012).coords)[:-1]
            if len(c)<3:continue
            s=cu.splines.new('POLY');s.points.add(len(c)-1);s.use_cyclic_u=True
            for p,(x,y) in zip(s.points,c):p.co=(x,y,0,1)
    o=bpy.data.objects.new(piece,cu);sc.collection.objects.link(o);o.location=(0,0,(z0+z1)/2)
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');bpy.ops.object.transform_apply()
    return fin(bpy.context.object,piece,m,piv)
def tour(piece,prof,m,c=(0,0),n=64,piv=None,ferme=False,ang=30):
    """Solide de révolution : profil [(rayon, z)...]."""
    v,f=[],[];k=len(prof)
    for i in range(n):
        a=2*pi*i/n
        for r,z in prof:v.append((c[0]+r*cos(a),c[1]+r*sin(a),z))
    for i in range(n):
        for j in range(k if ferme else k-1):
            a,b=i*k+j,i*k+(j+1)%k;d,e=((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k;f.append((a,d,e,b))
    me=bpy.data.meshes.new(piece);me.from_pydata(v,[],f);me.validate();o=bpy.data.objects.new(piece,me);sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=1e-4);bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    return fin(o,piece,m,piv or (0,0,0),ang)
def tube(piece,pts,r,m,piv,res=2):
    cu=bpy.data.curves.new(piece,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=res;s=cu.splines.new('POLY');s.points.add(len(pts)-1)
    for p,c in zip(s.points,pts):p.co=(*c,1)
    o=bpy.data.objects.new(piece,cu);sc.collection.objects.link(o)
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return fin(bpy.context.object,piece,m,piv,60)
disc=lambda x,y,r,q=32:Point(x,y).buffer(r,quad_segs=q)
def cercle(x,y,r):return disc(x,y,r)
def dents(N,mo):
    R=N*mo/2;p=[];q=2*pi/N
    for i in range(N):
        a=i*q
        for d,r in((-.33,R-1.2*mo),(-.24,R-.1*mo),(-.13,R+.85*mo),(.13,R+.85*mo),(.24,R-.1*mo),(.33,R-1.2*mo)):p.append((r*cos(a+d*q),r*sin(a+d*q)))
    return Polygon(p)
def roue(N,mo,bras,moyeu,jante,lb,courbe=0):
    g=dents(N,mo);R=N*mo/2-1.2*mo-jante;vide=disc(0,0,R).difference(disc(0,0,moyeu))
    for i in range(bras):
        a=2*pi*i/bras;pts=[(r*cos(a+courbe*(r/R)),r*sin(a+courbe*(r/R))) for r in [R*1.05*k/12 for k in range(13)]]
        vide=vide.difference(LineString(pts).buffer(lb/2))
    return g.difference(vide.buffer(-.45).buffer(.45))
T=lambda g,c:translate(g,c[0],c[1])
def vis(piece,x,y,z,r=1.15,piv=(0,0,0),m='acier_bleu'):
    tete=disc(x,y,r).difference(rotate(box(x-r*1.2,y-.16,x+r*1.2,y+.16),(x*37+y*71)%180,origin=(x,y)))
    plaque(piece,disc(x,y,r),z-.5,z-.1,m,piv,.05);plaque(piece,tete,z-.12,z+.3,m,piv,.09)
def rubis(piece,x,y,z,r=1.2,piv=(0,0,0)):
    tour(piece,[(r+.55,z-.3),(r+.55,z+.12),(r+.4,z+.26),(r+.05,z+.26),(r,z+.05)],'or',(x,y),40,piv)
    tour(piece,[(r,z-.2),(r,z+.08),(r*.62,z+.22),(r*.5,z-.02),(.28,z-.1)],'rubis',(x,y),32,piv)

M=.42;C=(0,0);B1=(-17.82,10.29);B2=(17.82,10.29);MO=(8.94,-16.65);TB=(0,-32.1);LU=(0,35)
# --- Boîtier : titane, moletage, rehaut noir ---
tour('boitier',[(48.6,-7.5),(54.5,-7.5),(56.4,-6.4),(57,-5),(57,10.5),(56.2,13.4),(53.6,15.6),(50.6,16.4),(49.4,16.2),(48.9,15.4),(48.9,14),(48.6,13.6)],'titane_brosse',n=180,ferme=True,ang=24)
mol=U([rotate(box(56.9,-.42,57.9,.42),i*3,origin=(0,0)) for i in range(120)]);mol=U([mol,disc(0,0,57.1,64)]).difference(disc(0,0,56,64))
plaque('boitier',mol,-3.2,8.4,'titane_poli',bis=.22)
tour('boitier',[(48.7,13.7),(45.6,11.2),(45.6,10.2),(48.7,10.2)],'noir',n=120,ferme=True)
for i in range(12):
    if i==9:continue # six heures : place au tourbillon
    g=rotate(box(41.6 if i%3 else 40.4,-.75 if i%3 else -1.15,45.2,.75 if i%3 else 1.15),i*30,origin=(0,0));plaque('boitier',g,11.2,12.6,'titane_poli',bis=.3)
    plaque('boitier',g.buffer(-.42),12.5,12.72,'lume',bis=.03)
    plaque('boitier',rotate(box(44.6,-.4,48.6,.4),i*30,origin=(0,0)),10.5,11.4,'noir',bis=.05)
cour=[(0,57.5),(4.2,57.5),(4.6,58),(4.6,63),(4.1,63.6),(0,63.6)]
o=tour('boitier',cour,'titane_poli',n=48);o.rotation_euler=(0,pi/2,0);o.location=(0,0,2.5);bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.transform_apply()
for i in range(28):
    a=2*pi*i/28;o=tube('boitier',[(58.5,4.6*cos(a),2.5+4.6*sin(a)),(62.6,4.6*cos(a),2.5+4.6*sin(a))],.3,'titane_poli',(0,0,0),1)
# --- Fond ---
tour('fond',[(0,-9.4),(52,-9.4),(53.4,-8.8),(53.4,-7.7),(0,-7.7)],'titane_brosse',n=120)
for i in range(6):vis('fond',50.6*cos(i*pi/3),50.6*sin(i*pi/3),-7.4,1.2)
# --- Platine ---
pl=disc(0,0,48.2,64).difference(U([cercle(*TB,9.4),cercle(*LU,8.1),disc(0,0,1.4)]))
plaque('platine',pl,-3.2,-.2,'platine',bis=.4)
tour('platine',[(8.1,-3),(8.1,.6),(8.7,1.1),(9.4,1.1),(9.9,.6),(9.9,-.4)],'or',LU,72);tour('platine',[(9.4,-3),(9.4,.4),(9.9,.9),(10.9,.9),(11.4,.4),(11.4,-.4)],'or',TB,72)
for a in(75,105,165,15,232,308):vis('platine',45.2*cos(math.radians(a)),45.2*sin(math.radians(a)),0,1.3)
for c in(B1,B2,MO,C):rubis('platine',*c,-.1,1.3)
# --- Barillets ---
for n,c in(('barillet_1',B1),('barillet_2',B2)):
    pv=(*c,0);plaque(n,T(dents(84,M).difference(disc(0,0,2)),c),.7,1.7,'or',pv,.14)
    tour(n,[(15.6,1.6),(15.6,3.1),(15.2,3.5),(13.4,3.5),(13.1,3.2),(4.4,3.2),(4.1,3.5),(3,3.5),(2.8,3.9),(1.2,3.9),(1.2,.2)],'titane_soleil',c,90,pv)
    pts=[((4.9+7.7*t)*cos(t*2*pi*6),(4.9+7.7*t)*sin(t*2*pi*6)) for t in [i/220 for i in range(221)]]
    plaque(n,T(LineString(pts).buffer(.17,cap_style=2),c),3.1,3.55,'acier_bleu',pv,.04)
    for i in range(3):vis(n,c[0]+14.3*cos(i*2.0944+.5),c[1]+14.3*sin(i*2.0944+.5),3.55,.55,pv,'acier_bleu')
# --- Roue de centre ---
plaque('centre',dents(14,M),.4,3.9,'acier',bis=.12);plaque('centre',roue(80,M,5,4.6,1.7,1.5),4.3,5,'or',bis=.16)
tour('centre',[(3.3,4.9),(3.3,5.6),(2.9,5.9),(1.3,5.9),(1.1,6.2),(1.1,13.6),(0,13.6)],'acier',C,40)
# --- Roue moyenne ---
pv=(*MO,0);plaque('moyenne',T(dents(10,M),MO),3.6,5.8,'acier',pv,.1);plaque('moyenne',T(roue(75,M,5,3.6,1.6,1.4),MO),6,6.7,'or',pv,.16)
tour('moyenne',[(2.6,6.6),(2.6,7.2),(2.2,7.5),(.8,7.5),(.7,8.4),(0,8.4)],'acier',MO,36,pv);tour('moyenne',[(0,-.4),(.8,-.4),(.8,3.7)],'acier',MO,24,pv)
# --- Tourbillon : roue fixe, cage, échappement, ancre, balancier, spiral ---
pv=(*TB,0);mf=.1636
plaque('roue_fixe',T(dents(80,mf).difference(disc(0,0,4.6)),TB),7.1,7.6,'or',pv,.06)
for i in range(3):
    a=i*2.0944+.52;q=(TB[0]+10.4*cos(a),TB[1]+10.4*sin(a))
    tube('roue_fixe',[(TB[0]+5.4*cos(a),TB[1]+5.4*sin(a),7.3),(TB[0]+5.4*cos(a),TB[1]+5.4*sin(a),4.6),(*q,2.6),(*q,.4)],.42,'acier',pv)
plaque('cage',T(dents(10,M).difference(disc(0,0,.9)),TB),5.7,6.9,'acier',pv,.1);tour('cage',[(1.0,6.8),(1.0,8.3)],'acier',TB,24,pv)
def etoile(R,r0,l):
    g=disc(0,0,R,40).difference(disc(0,0,R-1.15,40))
    for i in range(3):a=i*2*pi/3+pi/2;g=g.union(LineString([(0,0),(R*.97*cos(a),R*.97*sin(a))]).buffer(l/2))
    return g.union(disc(0,0,r0)).buffer(.7).buffer(-1.0).buffer(.3)
ES=(7.2*cos(-pi/6),7.2*sin(-pi/6)) # position de l'échappement dans la cage
plaque('cage',T(U([etoile(12.9,2.6,1.3),disc(*ES,1.5),LineString([ES,(12.3*cos(-pi/6),12.3*sin(-pi/6))]).buffer(.6)]).difference(disc(*ES,.75)),TB),8.1,8.8,'titane_poli',pv,.2)
plaque('cage',T(etoile(12.9,2.4,1.15),TB),14,14.7,'titane_poli',pv,.24)
for i in range(3):
    a=i*2*pi/3+pi/2;c=(TB[0]+12.25*cos(a),TB[1]+12.25*sin(a));tour('cage',[(.62,8.7),(.62,10),(.42,10.3),(.42,12.8),(.62,13.1),(.62,14.1)],'acier',c,20,pv);vis('cage',*c,14.75,.62,pv)
rubis('cage',*TB,14.7,.95,pv)
# échappement : 15 dents, origine sur son axe
e=(TB[0]+ES[0],TB[1]+ES[1]);p=[]
for i in range(15):
    a=2*pi*i/15
    for d,r in((0,2.75),(.10,3.0),(.235,3.72),(.30,3.72),(.27,3.2),(.34,2.75)):p.append((r*cos(a+d),r*sin(a+d)))
g=Polygon(p).difference(disc(0,0,2.25).difference(disc(0,0,.9)).difference(U([rotate(box(0,-.25,2.6,.25),i*90,origin=(0,0)) for i in range(4)])))
plaque('echappement',T(g,e),9.5,9.95,'acier',(*e,0),.06);plaque('echappement',T(dents(8,mf),e),7,9.5,'acier',(*e,0),.03);tour('echappement',[(.3,9.9),(.3,11),(0,11)],'acier',e,16,(*e,0))
# ancre, dessinée le long de l'axe échappement -> balancier
u=(-cos(-pi/6),-sin(-pi/6));an=(e[0]+u[0]*4.55,e[1]+u[1]*4.55);w=(-u[1],u[0]);pt=lambda a,b:(an[0]+u[0]*a+w[0]*b,an[1]+u[1]*a+w[1]*b)
g=U([LineString([pt(-.9,2.5),pt(.15,1.1),pt(0,0),pt(.15,-1.1),pt(-.9,-2.5)]).buffer(.36),LineString([pt(0,0),pt(1.35,0)]).buffer(.28),LineString([pt(1.9,.55),pt(1.35,0),pt(1.9,-.55)]).buffer(.17),disc(*an,.62)])
plaque('ancre',g,9.45,9.95,'acier',(*an,0),.07)
for s_ in(1,-1):plaque('ancre',LineString([pt(-1.0,2.45*s_),pt(-1.75,2.2*s_)]).buffer(.24,cap_style=2),9.4,10.05,'rubis',(*an,0),.04)
tour('ancre',[(.26,8.9),(.26,10.6),(0,10.6)],'acier',an,14,(*an,0))
g=disc(0,0,9.9,40).difference(disc(0,0,8.8,40)).union(box(-9.2,-.5,9.2,.5)).union(disc(0,0,1.6)).buffer(.5).buffer(-.5);plaque('balancier',T(g,TB),11,11.8,'or',pv,.16)
for i in range(12):
    a=i*pi/6+.26;tube('balancier',[(TB[0]+9.7*cos(a),TB[1]+9.7*sin(a),11.4),(TB[0]+10.7*cos(a),TB[1]+10.7*sin(a),11.4)],.34,'or',pv)
tour('balancier',[(0,8.9),(.34,8.9),(.34,10.2),(1,10.2),(1,10.6),(.4,10.6),(.4,13.9),(0,13.9)],'acier',TB,20,pv)
pts=[((1.0+5.2*t)*cos(t*2*pi*8),(1.0+5.2*t)*sin(t*2*pi*8)) for t in [i/300 for i in range(301)]];plaque('spiral',T(LineString(pts).buffer(.075,cap_style=2),TB),12.5,13,'acier_bleu',pv,.02)
# --- Pont squelette ---
def fuseau(a,b,la,lb):
    dx,dy=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dy);nx,ny=-dy/L,dx/L;return Polygon([(a[0]+nx*la,a[1]+ny*la),(b[0]+nx*lb,b[1]+ny*lb),(b[0]-nx*lb,b[1]-ny*lb),(a[0]-nx*la,a[1]-ny*la)])
bras=[];att=[]
arc=lambda r,a0,a1:LineString([(r*cos(math.radians(a)),r*sin(math.radians(a))) for a in range(a0,a1+1,2)])
for s_,c in((-1,B1),(1,B2)):
    q=(40.5*cos(math.radians(90-s_*62)),40.5*sin(math.radians(90-s_*62)));att.append(q);bras+=[fuseau(C,c,2.1,1.5),fuseau(c,q,1.5,2.6),disc(*c,4.2),disc(*q,3)]
q3=(38.6*cos(math.radians(-38)),38.6*sin(math.radians(-38)));q4=(38.6*cos(math.radians(218)),38.6*sin(math.radians(218)));att+=[q3,q4]
bras+=[fuseau(C,MO,2.1,1.5),fuseau(MO,q3,1.5,2.4),fuseau(C,q4,1.9,2.4),disc(*q3,2.9),disc(*q4,2.9),disc(*MO,3.5),disc(0,0,5.2)]
pont=U(bras).buffer(1.6).buffer(-2.2).buffer(.6);pont=pont.difference(disc(0,0,2))
plaque('pont',pont,7.9,9.5,'pont',bis=.42)
for q in att:vis('pont',*q,9.55,1.35);tour('pont',[(1.9,-.3),(1.9,7.95)],'titane_poli',q,28)
for c in(B1,B2,MO):rubis('pont',*c,9.45,1.35)
tour('pont',[(2,9.2),(2,9.7),(2.3,9.95),(3.2,9.95),(3.4,9.7),(3.4,9.4)],'or',C,48)
# --- Aiguilles (pointent vers midi) ---
def aig(n,L,l,z,q,r):
    g=Polygon([(-l*.55,-q),(l*.55,-q),(l,L*.72),(0,L),(-l,L*.72)]).union(disc(0,0,r));vd=Polygon([(-l*.2,r+1.5),(l*.2,r+1.5),(l*.52,L*.70),(0,L-2.4),(-l*.52,L*.70)])
    plaque(n,g.difference(vd).difference(disc(0,0,.8)),z,z+.75,'titane_poli',bis=.26);plaque(n,vd.buffer(.12),z+.12,z+.5,'lume',bis=.03)
aig('heures',26,1.75,13,6,2.4);aig('minutes',39.5,1.45,14.3,7.5,2.1);tour('minutes',[(1.9,15),(1.9,15.4),(1.5,15.7),(0,15.7)],'or',C,36)
# --- Verre et anneau de l'année ---
tour('verre',[(48.8,15.6),(46,16.9),(38,18),(26,18.8),(12,19.3),(0,19.4)],'verre',n=72,ang=180)
tour('annee',[(65.2,-1.5),(70.4,-1.5),(71.1,-.8),(71.1,1.4),(70.4,2.1),(65.2,2.1),(64.6,1.4),(64.6,-.8)],'annee',n=180,ferme=True)
# --- Fusion, pivots ---
for n,(piv,l) in P.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in l:o.select_set(True)
    bpy.context.view_layer.objects.active=l[0]
    if len(l)>1:bpy.ops.object.join()
    o=bpy.context.object;o.name=n;o.data.name=n;sc.cursor.location=piv;bpy.ops.object.origin_set(type='ORIGIN_CURSOR');P[n]=o
tot=0
for n,o in P.items():o.data.calc_loop_triangles();t=len(o.data.loop_triangles);tot+=t;print(n,t)
print('triangles',tot)
bpy.ops.wm.save_as_mainfile(filepath=OUT+'mouvement.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'brut.glb',export_materials='EXPORT',export_texcoords=False,export_yup=False)

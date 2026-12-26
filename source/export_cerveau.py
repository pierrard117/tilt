# Blender (bpy) : prépare le cerveau pour le web. Usage : python3 export_cerveau.py <dossier fsaverage5> <dossier annot> <sortie>
import bpy,nibabel as nib,numpy as np,math,sys,json
from collections import defaultdict
from mathutils import kdtree
N,A,OUT=[p.rstrip('/')+'/' for p in sys.argv[1:4]]
Z={'vue':['lateraloccipital','cuneus','pericalcarine','lingual'],'ouie':['superiortemporal','transversetemporal','bankssts'],'mouvement':['precentral','paracentral'],'langage':['parsopercularis','parstriangularis','parsorbitalis'],'decision':['rostralmiddlefrontal','caudalmiddlefrontal','superiorfrontal','frontalpole']}
K=list(Z)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
leds={k:[] for k in K};objs=[]
def border(v,f,nm,mask):
    nx=defaultdict(list);P={}
    for t in f:
        e=[tuple(sorted((int(t[i]),int(t[(i+1)%3])))) for i in range(3)];e=[x for x in e if mask[x[0]]!=mask[x[1]]]
        if len(e)==2:
            nx[e[0]].append(e[1]);nx[e[1]].append(e[0])
            for a,b in e:P[(a,b)]=(v[a]+v[b])/2+(nm[a]+nm[b])*.5
    seen=set();R=[]
    for s in P:
        if s in seen:continue
        c=[s];seen.add(s)
        while 1:
            w=[x for x in nx[c[-1]] if x not in seen]
            if not w:break
            c.append(w[0]);seen.add(w[0])
        if len(c)<24:continue
        p=np.array([P[x] for x in c])
        for _ in range(4):p=(np.roll(p,1,0)+2*p+np.roll(p,-1,0))/4
        R.append([[round(float(x),1),round(float(z),1),round(float(-y),1)] for x,y,z in p[::2]]) # repère glTF (Y en haut)
    return R
def data_attr(me,ao,su,zo):
    if '_DATA' in me.attributes:me.attributes.remove(me.attributes['_DATA'])
    a=me.attributes.new('_DATA','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',np.c_[ao,su,zo].astype('f4').ravel())
info={}
for h,hh in(('left','lh'),('right','rh')):
    v,f=[a.data for a in nib.load(N+f'pial_{h}.gii.gz').darrays];su=nib.load(N+f'sulc_{h}.gii.gz').darrays[0].data
    lab,_,names=nib.freesurfer.read_annot(A+f'fsa5_{hh}_aparc.annot');lb=np.array([x.decode() for x in names],dtype=object)[lab];v=v.astype(float)
    me=bpy.data.meshes.new(h);me.from_pydata(v.tolist(),[],f.tolist());me.polygons.foreach_set('use_smooth',[True]*len(f))
    nm=np.zeros(len(v)*3);me.vertices.foreach_get('normal',nm);nm=nm.reshape(-1,3);zid=np.zeros(len(v))
    for i,k in enumerate(K):
        if k=='langage' and h=='right':continue
        w=np.isin(lb,Z[k]);zid[w]=i+1;leds[k]+=border(v,f,nm,w)
    o=bpy.data.objects.new(h,me);sc.collection.objects.link(o)
    m=o.modifiers.new('s','SUBSURF');m.levels=m.render_levels=1;m=o.modifiers.new('d','DECIMATE');m.ratio=.42
    bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
    kd=kdtree.KDTree(len(v));[kd.insert(p,i) for i,p in enumerate(v)];kd.balance();S_=[];Zi=[]
    for q in o.data.vertices:
        r=kd.find_n(q.co,4);w=np.array([1/(d+.05) for *_,d in r]);S_.append(sum(w*[su[i] for _,i,_ in r])/w.sum());Zi.append(zid[r[0][1]])
    info[h]=(np.array(S_),np.array(Zi));objs.append(o);print(h,len(o.data.vertices),len(o.data.polygons))
for n,sx in(('cervelet_g',-1),('cervelet_d',1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=56,ring_count=40,location=(sx*23,-63,-44));o=bpy.context.object;o.name=n;o.scale=(29,26,19);o.rotation_euler=(math.radians(-14),0,0);bpy.ops.object.transform_apply();o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));info[n]=(np.zeros(len(o.data.vertices)),np.full(len(o.data.vertices),6.));objs.append(o)
cu=bpy.data.curves.new('tronc','CURVE');cu.dimensions='3D';cu.bevel_depth=1;cu.bevel_resolution=8;cu.use_fill_caps=True;s=cu.splines.new('BEZIER');s.bezier_points.add(3)
for p,co,r in zip(s.bezier_points,[(0,-20,-14),(0,-27,-36),(0,-36,-62),(0,-44,-92)],[13,15,9,6.5]):p.co=co;p.radius=r;p.handle_left_type=p.handle_right_type='AUTO'
o=bpy.data.objects.new('tronc',cu);sc.collection.objects.link(o);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=bpy.context.object;info['tronc']=(np.zeros(len(o.data.vertices)),np.full(len(o.data.vertices),7.));objs.append(o)
# occlusion ambiante calculée par Cycles, stockée par sommet
r=sc.render;r.engine='CYCLES';sc.cycles.samples=48;sc.world=bpy.data.worlds.new('w');sc.world.light_settings.distance=30
mt=bpy.data.materials.new('m');r.bake.target='VERTEX_COLORS'
for o in objs:
    o.data.materials.clear();o.data.materials.append(mt);c=o.data.color_attributes.new('ao','FLOAT_COLOR','POINT');o.data.color_attributes.active_color=c
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='AO')
    x=np.zeros(len(o.data.vertices)*4);o.data.color_attributes['ao'].data.foreach_get('color',x);ao=x[::4]
    s,z=info[o.name];data_attr(o.data,ao,np.clip((s+1.5)/3.3,0,1),z/8);o.data.color_attributes.remove(o.data.color_attributes['ao']);print(o.name,'ao',ao.min().round(2),ao.mean().round(2),ao.max().round(2))
bpy.ops.export_scene.gltf(filepath=OUT+'brut.glb',export_attributes=True,export_materials='NONE',export_texcoords=False,export_yup=True)
json.dump(leds,open(OUT+'contours.json','w'),separators=(',',':'));print({k:[len(p) for p in x] for k,x in leds.items()})

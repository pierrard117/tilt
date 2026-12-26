# Rendus Cycles du mouvement. Usage : python3 rendu.py <mouvement.blend> <sortie.png> <L> <H> <echantillons> <vue: face|eclate|cage|icone>
import bpy,sys,math
from mathutils import Vector
B,OUT,W,H,SP,VUE=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),sys.argv[6]
bpy.ops.wm.open_mainfile(filepath=B);sc=bpy.context.scene
def lin(h):return tuple((c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4) for c in[int(h[i:i+2],16)/255 for i in(1,3,5)])+(1,)
D={'titane_brosse':('#8d9196',1,.36),'titane_poli':('#c9ccd0',1,.1),'titane_soleil':('#a9adb3',1,.24),'noir':('#08090b',.2,.35),'platine':('#2b2e34',1,.34),'pont':('#3a3e46',1,.26),'or':('#e2a878',1,.17),'acier':('#d6d9dd',1,.12),'acier_bleu':('#2438a8',1,.16),'rubis':('#c4083a',0,.04),'lume':('#d4ff3a',0,.5),'verre':('#ffffff',0,0),'annee':('#7d8187',1,.28)}
for m in bpy.data.materials:
    if m.name not in D:continue
    c,me,ro=D[m.name];b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=lin(c);b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=ro
    if m.name=='lume':b.inputs['Emission Color'].default_value=lin(c);b.inputs['Emission Strength'].default_value=1.6
    if m.name=='rubis':b.inputs['Coat Weight'].default_value=1;b.inputs['Emission Color'].default_value=lin(c);b.inputs['Emission Strength'].default_value=.25
O=bpy.data.objects;O['verre'].hide_render=True
EC={'fond':-46,'boitier':-22,'platine':-16,'barillet_1':4,'barillet_2':4,'centre':14,'moyenne':24,'roue_fixe':10,'cage':34,'echappement':34,'ancre':34,'balancier':44,'spiral':50,'pont':48,'heures':62,'minutes':70,'annee':-22}
if VUE=='eclate':
    for n,z in EC.items():O[n].location.z+=z
O['heures'].rotation_euler.z=math.radians(-305);O['minutes'].rotation_euler.z=math.radians(-54)
led=bpy.data.materials.new('led');b=led.node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=lin('#d4ff3a');b.inputs['Emission Strength'].default_value=9
off=bpy.data.materials.new('off');off.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.02,.02,.02,1)
for i in range(60):
    a=math.pi/2-i*math.pi/30;bpy.ops.mesh.primitive_cube_add(size=1,location=(47.1*math.cos(a),47.1*math.sin(a),12.75+(EC['boitier'] if VUE=='eclate' else 0)),rotation=(0,0,a));o=bpy.context.object;o.scale=(1.5,.7,.5);o.rotation_euler=(0,-.68,a);o.data.materials.append(led if i<38 else off)
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=7.7,location=(0,35,.6+(EC['platine'] if VUE=='eclate' else 0)));bpy.ops.object.shade_smooth();m=bpy.data.materials.new('lune');m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.6,.58,.55,1);bpy.context.object.data.materials.append(m)
def aire(p,l,h,e,c=(1,1,1)):
    d=bpy.data.lights.new('a','AREA');d.shape='RECTANGLE';d.size=l;d.size_y=h;d.energy=e;d.color=c;o=bpy.data.objects.new('a',d);o.location=p;o.rotation_euler=(Vector((0,0,0))-Vector(p)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;sc.collection.objects.link(o)
aire((-130,120,170),60,220,5.5e5);aire((190,30,90),30,240,3.2e5,(.86,.92,1));aire((0,-190,90),240,24,2.2e5);aire((20,60,260),130,18,2.6e5)
w=bpy.data.worlds.new('w');sc.world=w;w.node_tree.nodes['Background'].inputs[0].default_value=(.010,.011,.014,1)
cam=bpy.data.cameras.new('c');c=bpy.data.objects.new('c',cam);sc.collection.objects.link(c);sc.camera=c;cam.lens=85;cam.sensor_width=36;cam.sensor_fit='HORIZONTAL';cam.clip_end=5000
v={'face':((-70,-150,390),(0,0,2),1),'eclate':((-330,-300,190),(0,0,12),1),'cage':((-28,-120,95),(0,-31,9),1),'icone':((-18,-75,120),(0,-31.6,11),1)}[VUE]
c.location=v[0];c.rotation_euler=(Vector(v[1])-c.location).to_track_quat('-Z','Y').to_euler();d=(Vector(v[1])-c.location).length
cam.angle=2*math.atan({'face':74,'eclate':96,'cage':24,'icone':16.2}[VUE]*(1 if W<=H else W/H)/d)
if VUE in('cage','icone'):cam.dof.use_dof=True;cam.dof.focus_distance=d;cam.dof.aperture_fstop=.22 if VUE=='cage' else .5
r=sc.render;r.engine='CYCLES';sc.cycles.samples=SP;sc.cycles.use_denoising=True;r.resolution_x=W;r.resolution_y=H;r.threads_mode='FIXED';r.threads=2;sc.view_settings.view_transform='Khronos PBR Neutral';r.filepath=OUT;bpy.ops.render.render(write_still=True)

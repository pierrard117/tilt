# Occlusion ambiante de la platine, calculée par Cycles. Usage : python3 ombres.py <mouvement.blend> <sortie.png>
import bpy,sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]);sc=bpy.context.scene;O=bpy.data.objects
for n in('verre','annee','heures','minutes'):O[n].hide_render=True
o=O['platine']
while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
uv=o.data.uv_layers.new(name='plan')
for l in o.data.loops:c=o.data.vertices[l.vertex_index].co;uv.data[l.index].uv=((c.x+50)/100,(c.y+50)/100)
# faces du dessus seulement, pour ne pas mélanger le recto et le verso
bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
import bmesh
b=bmesh.new();b.from_mesh(o.data);b.normal_update();bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<.5],context='FACES');b.to_mesh(o.data)
im=bpy.data.images.new('ao',1024,1024);im.colorspace_settings.name='Non-Color'
o.data.materials.clear();m=bpy.data.materials.new('b');o.data.materials.append(m);t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im;m.node_tree.nodes.active=t
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.world=bpy.data.worlds.new('w');sc.world.light_settings.distance=14;sc.render.bake.margin=6
bpy.ops.object.bake(type='AO');im.filepath_raw=sys.argv[2];im.file_format='PNG';im.save()

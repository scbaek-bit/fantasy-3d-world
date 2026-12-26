# Offline render of actual Three.js posed geometry; not a game screenshot.
import bpy, json, sys, pathlib, math
from mathutils import Vector
root=pathlib.Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False
sc.render.resolution_x=420;sc.render.resolution_y=420;sc.render.resolution_percentage=100
sc.render.film_transparent=True;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.world=bpy.data.worlds.new('World');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.6,.7,.78,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.48
def light(name,loc,power,size,color):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color;ob=bpy.data.objects.new(name,data);sc.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.75))-ob.location).to_track_quat('-Z','Y').to_euler()
light('key',(-3,-4,5),320,4,(1,.86,.70));light('fill',(3,-2,3),170,3,(.77,.87,1));light('rim',(1,4,4),230,3,(.8,1,.83))
cam=bpy.data.cameras.new('cam');cam.type='ORTHO';cam.ortho_scale=2.18
ob=bpy.data.objects.new('camera',cam);sc.collection.objects.link(ob);sc.camera=ob
def material(name,img,color):
 m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.76
 if img:
  tex=nt.nodes.new('ShaderNodeTexImage');tex.image=img
  mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[2].default_value=(*color,1)
  nt.links.new(tex.outputs['Color'],mix.inputs[1]);nt.links.new(mix.outputs[0],bs.inputs['Base Color'])
 else:bs.inputs['Base Color'].default_value=(*color,1)
 return m
for cls in ('knight','ranger','mage'):
 image=bpy.data.images.load(str(root/(cls+'.png')))
 for pose in ('idle','attack'):
  created=[]
  data=json.loads((root/(cls+'-'+pose+'.json')).read_text())
  for i,r in enumerate(data):
   mesh=bpy.data.meshes.new(r['name'] or 'effect');mesh.from_pydata([(x,-z,y) for x,y,z in r['verts']],[],r['faces']);mesh.update()
   uv=mesh.uv_layers.new()
   for lp in mesh.loops:uv.data[lp.index].uv=r['uvs'][lp.vertex_index]
   item=bpy.data.objects.new(r['name'] or 'effect',mesh);sc.collection.objects.link(item);created.append(item)
   mesh.materials.append(material(cls+str(i),image if r['texture'] else None,r['color']))
   for p in mesh.polygons:p.use_smooth=True
  if pose=='idle':ob.location=(2.0,-5,2.2);target=Vector((0,0,.75));cam.ortho_scale=2.1
  else:ob.location=(3.8,-4.4,2.5);target=Vector((0,-.3,.76));cam.ortho_scale=2.55
  ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
  sc.render.filepath=str(root/(cls+'-'+pose+'.png'));bpy.ops.render.render(write_still=True)
  for item in created:bpy.data.objects.remove(item,do_unlink=True)

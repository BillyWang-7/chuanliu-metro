"""Run on districts.blend. Use the existing camera and opaque black occluders."""
import bpy,random
from pathlib import Path
scene=bpy.context.scene
def emission(name,color):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.new('ShaderNodeEmission');n.inputs[0].default_value=(*color,1)
 m.node_tree.links.new(n.outputs[0],m.node_tree.nodes.get('Material Output').inputs[0])
 return m
black=emission('Occluder',(0,0,0));amber=emission('Tea',(1,.49,.12));ice=emission('Office',(.29,.77,1))
for obj in list(scene.objects):
 if obj.type!='MESH':continue
 for slot in obj.material_slots:slot.material=black
 name=obj.name.split('.')[0];rng=random.Random(obj.name)
 if 'Timber bay' in name:
  if rng.random()<.58:
   obj.data.materials.append(amber);obj.data.polygons[1].material_index=len(obj.data.materials)-1
 elif name.endswith(('office','terrace','store')):
  v=[obj.data.vertices[i].co for i in obj.data.polygons[1].vertices];a,b,_,q=v
  w=round((b-a).length+.32,3);h=q.z;rows=max(1,round(h/(2.2 if 'terrace' in name else 1.5)))
  verts=[];faces=[]
  for j in range(rows):
   for i in range(int(w)):
    if rng.random()>.49:continue
    idx=len(verts)
    for u,t in [(.22,.26),(.79,.26),(.79,.69),(.22,.69)]:
     p=a+(b-a)*((i+u-.16)/(w-.32))+(q-a)*((j+t)/rows);p.y-=.012;verts.append(tuple(p))
    faces.append([idx+i for i in range(4)])
  mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.materials.append(ice if 'office' in name else amber)
  scene.collection.objects.link(bpy.data.objects.new('Windows',mesh))
scene.render.filepath=str(Path(__file__).resolve().parents[2]/'assets/windows.png')
bpy.ops.render.render(write_still=True)

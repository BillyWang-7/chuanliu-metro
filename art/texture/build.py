"""Blender background build. Coordinates in plan.json use the game map axes."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent.parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.resolution_x=1152;scene.render.resolution_y=2304
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Standard'
scene.render.image_settings.color_mode='RGBA'
mats={}
def material(hexcode):
    if hexcode not in mats:
        m=bpy.data.materials.new('Facade '+hexcode)
        m.use_nodes=True
        t=m.node_tree
        node=t.nodes.new('ShaderNodeEmission')
        node.inputs[0].default_value=[(int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
        t.links.new(node.outputs[0],t.nodes.get('Material Output').inputs[0])
        mats[hexcode]=m
    return mats[hexcode]
def mesh(name,faces):
    vs=[];fs=[]
    for col,points in faces:
        fs.append(list(range(len(vs),len(vs)+len(points))))
        vs.extend(points)
    data=bpy.data.meshes.new(name)
    data.from_pydata(vs,[],fs)
    palette=list(dict.fromkeys(c for c,_ in faces))
    for c in palette:data.materials.append(material(c))
    for p,(c,_) in zip(data.polygons,faces):p.material_index=palette.index(c)
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
def box(name,x,y,z,w,d,h,colors):
    p=[(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    q=[(a,b,z+h) for a,b,_ in p]
    mesh(name,[(colors[i%2],[p[i-1],p[i],q[i],q[i-1]]) for i in range(4)]+[(colors[2],q)])
import json
from mathutils import Matrix
base=Path(__file__).parent
plan=json.loads((base/'plan.json').read_text())
origins=[[608,368],[784,400],[772,736]]
rows=[]
for k,(kind,u,v,w,d,h) in enumerate(plan['houses']):
 i=0 if u<700 else 1 if v<600 else 2
 ox,oy=origins[i];x=u-ox;y=oy-v-64*i
 rows.append([i,kind,u,v,w,d,h])
 r=random.Random(300+k)
 def cube(label,a,b,z,W,D,H,cols):
    box('%02d '%k+label,x+a,y+b,z,W,D,H,cols.split())
 stone='99816c c9b397 f5e8ca';glass='375468 568098 b5d9d9'
 old=kind in ['hall','wing','gate']
 cube(kind,0,0,0,w-.32,d-.32,h,stone if old else glass)
 if kind=='shop':
    cube('Awning',0,-d*.5-.38,1.32,w*.94,.94,.22,'88372a b64931 cd593e')
    for j in range(1,int(w),2):cube('Awning stripe',j-w/2,-d*.5-.38,1.55,.24,.94,.04,stone)
 if old or kind=='shop':
    tile=r.choice(['546372','61686c','415762','5d7479','526065']) if old else '343f48'
    vert=d>w
    W,D=(d,w) if vert else (w,d)
    def pt(a,b,z):return (x-b,y+a,z) if vert else (x+a,y+b,z)
    faces=[]
    for j in [-1,1]:
      for n in range(3):
       a,b=n/3,(n+1)/3
       def edge(f,s):
         return pt(s*(W*.5-.48*(1-f)),j*D*.5*f,h+.68*(1-f)**2)
       faces.append((tile if j<0 else '829393',[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)]))
      faces.append(('a6b3ae',[pt(j*(W*.5-.48),0,h+.68),pt(j*W*.5,-D/2,h),pt(j*W*.5,D/2,h)]))
    mesh('Hipped roof',faces)
    cube('Ridge',0,0,h+.61,.14 if vert else w-.54,d-.54 if vert else .14,.18,'afa893 c8c8aa e1d8b9')
    if not vert:
     n=max(2,int(w/1.4))
     for m in range(n):
      cube('Timber bay',w*((m+.5)/n-.5),-d/2+.12,.18,w/n*.72,.12,h*.7,'704431 603f34 a87655' if old else glass)
     cube('Eave',0,-d/2+.03,h-.24,w,.2,.18,'82412b a95831 c88746')
 else:
    if kind=='terrace':
     cube('Podium',0,-d*.32,0,w+.6,d*.53,h*.42,'7c7066 b69c82 e3cb9c')
     cube('Balcony garden',0,-d*.45,h*.42,w*.84,d*.21,.38,'829955 829955 799952')
    floors=max(1,round(h/(2.2 if kind=='terrace' else 1.5)))
    for j in range(floors):
     cube('Floor',0,0,(j+.78)*h/floors,w,d,.18,'64818a b4c9c6 e7e0c9')
    for j in range(1,int(w)):
     cube('Fin',j-w/2,-d/2,0,.1,.2,h,'91b3b3 b8d4cf e4e4c7')
    cube('Parapet',0,0,h,w,d,.3,stone)
    cube('Inset',0,0,h+.31,w-.8,d-.8,.06,'798888 829a9b 91a6a3')
    if kind=='office':
     cube('Plant',-.6,.4,h+.4,w*.57,d*.55,.76,glass)
     for j in [-1,1]:cube('Vent',j*1.2-.6,.3,h+1.2,1.7,1.6,.21,'58747c 8daab5 d7d7c6')
    elif k%3==1 or k==69:
     for a in (-1,1):cube('Northlight',a*w*.21,0,h+.46,w*.29,d*.67,.44,'486077 86a5ae b4d1d3')
     cube('Cornice',0,-d/2,1.43,w,.65,.22,'a24c2b b25736 c06b44')
    else:
     cube('Planted terrace',0,.4,h+.39,w*.82,d*.47,.24,'708763 91ab78 a2b977')
     cube('Skylight',1,-1,h+.39,w*(.32 if k%2 else .55),1.5,.5,glass)
     cube('Sunshade',0,-d*.5,1.6,w*.8,.85,.14,'b28264 d09362 e7ac6b')
# Oblique orthographic projection, consistent across panels.
for obj in scene.objects:
 obj.data.transform(Matrix(((1,0,-.24,0),(0,1,.60,0),(0,0,1,0),(0,0,0,1))))
bpy.ops.object.camera_add(location=(48,-96,80))
cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=192
scene.render.filepath='//../../assets/texture.png'
bpy.ops.wm.save_as_mainfile(filepath=str(base/'districts.blend'),compress=True)
bpy.ops.render.render(write_still=True)
(root/'js/plots.js').write_text("'use strict';\n// Generated by art/texture/build.py\nconst districtPlots="+json.dumps(rows,separators=(',',':'))+";\n")
with (root/'js/plots.js').open('a') as f:
 f.write('const courtBounds='+json.dumps([[min(x for x,y in poly),min(y for x,y in poly),max(x for x,y in poly),max(y for x,y in poly)] for poly in plan['plots']],separators=(',',':'))+';\n')

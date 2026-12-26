"""Blender --background --factory-startup --python art/tianfu.py"""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0
scene.render.engine='CYCLES'
scene.cycles.samples=3
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=640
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
pale=['566674','96a6a2','e6dfc9']
for side in [-1,1]:
    x=side*48
    box('Podium',x,0,0,74,67,10,pale)
    box('Retail arcade',x,-24,0,66,27,15,['315064','538798','b4cfd1'])
    box('Canopy',x,-37,13,71,9,2,pale)
    for k in range(-4,5):box('Colonnade',x+k*7,-39,0,1.6,2,13,pale)
    faces=[]
    def pt(i,z,extra=0):
        angle=i*math.pi/16
        a=math.cos(angle);b=math.sin(angle)
        radius=29+extra-4*(z/218)**2+2*math.sin(z/64)
        return (x+math.copysign(abs(a)**.62,a)*radius,math.copysign(abs(b)**.62,b)*radius*.84,z)
    def quad(i,j,z,h,c,b=0):
        faces.append((c,[pt(i,z,b),pt(j,z,b),pt(j,h,b),pt(i,h,b)]))
    rng=random.Random(side+24)
    for i in range(32):
        base=['43738b','3b6980','304f6b','31576d','43859a','639eac','79b2b9','44788a'][i//4]
        for floor in range(40):
            z=11+5*floor
            quad(i,i+1,z,z+5,base)
            quad(i,i+1,z+4,z+5,'b2d6d4' if floor%6==0 else '264e69',.25)
            if rng.random()<.13:quad(i+.1,i+.9,z+.4,z+3,'98cac8',.42)
        quad(i,i+1,211,218,'a0ced1')
        quad(i,i+1,216,218,'e3eddb',.6)
        if i%4==0:quad(i,i+.44,12,218,'dbe7db',.9)
    faces.append(('94b6bf',[pt(i,218) for i in range(32)]))
    mesh('West tower' if side<0 else 'East tower',faces)
    box('Roof',x,0,218,30,23,2,['46657a','759197','cadbd6'])
    box('Plant',x,0,220,22,12,2,['46657a','759197','89a3aa'])
bpy.ops.object.camera_add(location=(130,-500,444))
cam=bpy.context.object
scene.camera=cam
cam.rotation_euler=(Vector((0,0,105))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=250
cam.data.clip_end=2000
scene.render.filepath='//../assets/tianfu.png'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/tianfu.blend'),compress=True)
bpy.ops.render.render(write_still=True)
# Second, registered light pass for a screen blend. The editable file keeps daytime colors.
for color,mat in mats.items():
    tint={'98cac8':(1,.64,.22),'dbe7db':(.18,.75,1),'b2d6d4':(.17,.58,.87),
          'e3eddb':(1,.82,.36),'264e69':(.01,.025,.055),'96a6a2':(.8,.38,.12)}.get(color,(0,0,0))
    mat.node_tree.nodes.get('Emission').inputs[0].default_value=(*tint,1)
scene.render.filepath='//../assets/tianfu-lights.png'
bpy.ops.render.render(write_still=True)

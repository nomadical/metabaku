import bpy, os, sys, numpy as np, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import body as B
from mathutils import Vector
def scene(w=1400, h=900):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    names = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]; s.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in names or not names else names[0]
    s.render.resolution_x, s.render.resolution_y = w, h; W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.65, 0.8, 1); W.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = 3; L.angle = 0.02; o = bpy.data.objects.new('sun', L); o.rotation_euler = (math.radians(50), 0, math.radians(35)); s.collection.objects.link(o); s.view_settings.view_transform = 'Standard'; return s
Z = lambda V: np.c_[V[:, 0], -V[:, 2], V[:, 1]]  # y up -> Blender's z up
def mesh(name, V, F, color=(0.6, 0.4, 0.3), rough=0.6, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(Z(V).tolist(), [], F); m.update(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    M = bpy.data.materials.new(name); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; m.materials.append(M); return o
def shoot(path, eye, at, fov=30):
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.angle = math.radians(fov); o = bpy.data.objects.new('c', c); s.collection.objects.link(o); e, a = Vector((eye[0], -eye[2], eye[1])), Vector((at[0], -at[2], at[1])); o.location = e; o.rotation_euler = (a - e).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; s.render.filepath = path; bpy.ops.render.render(write_still=True)

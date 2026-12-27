# สร้างและเรนเดอร์บ้านด้วย Blender (Cycles)
#   blender -b --python tools/house.py -- <โฟลเดอร์วัสดุ Poly Haven> <โฟลเดอร์ผลลัพธ์> <งาน> [ตัวเลือก]
#   งาน: state:มุม,...  เช่น 2:0,5:0 (state 0 = พิมพ์เขียว ... 5 = เข้าอยู่) หรือ town
# หน่วยเป็นเมตร หน้าบ้านหันไปทาง -Y
import bpy, sys, math, random, os, time
from mathutils import Vector
A, OUT, JOBS, *OPT = sys.argv[sys.argv.index('--') + 1:]
opt = dict(o.split('=') for o in OPT)
W, H, SPP = int(opt.get('w', 1200)), int(opt.get('h', 900)), int(opt.get('spp', 64))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(7)

# ---------- วัสดุ ----------
def mat(name, color=(.8, .8, .8), rough=.6, metal=0, tex=None, scale=1, tint=None, bump=1, emit=0, uv=False, matte=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = emit
    if tex:
        c = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3
        l.new(c.outputs['UV' if uv else 'Object'], mp.inputs['Vector'])
        def img(k, data):
            p = f'{A}/tex/{tex}_{k}.jpg'
            if not os.path.exists(p): return None
            t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p, check_existing=True)
            if data: t.image.colorspace_settings.name = 'Non-Color'
            if not uv: t.projection = 'BOX'; t.projection_blend = .2
            l.new(mp.outputs['Vector'], t.inputs['Vector']); return t
        d = img('diff', False)
        if tint:
            x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[0].default_value = tint[1]; x.inputs[7].default_value = (*tint[0], 1)
            l.new(d.outputs[0], x.inputs[6]); l.new(x.outputs[2], b.inputs['Base Color'])
        else: l.new(d.outputs[0], b.inputs['Base Color'])
        r = img('rough', True)
        if r and not matte: l.new(r.outputs[0], b.inputs['Roughness'])
        q = img('disp', True)
        if q and bump:
            u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = min(1, bump); u.inputs['Distance'].default_value = .03 * bump
            l.new(q.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    return m

M = dict(
    white=mat('white', tex='beige_wall_001', scale=.35, tint=((.86, .84, .8), .88), bump=.25),
    grey=mat('grey', tex='beige_wall_001', scale=.35, tint=((.27, .255, .24), .9), bump=.25),
    sand=mat('sand', tex='beige_wall_001', scale=.35, tint=((.52, .43, .33), .8), bump=.25),
    roof=mat('roof', rough=.82, tex='grey_roof_tiles_02', scale=.36, tint=((.05, .043, .039), .72), bump=1.3, uv=True, matte=True),
    trim=mat('trim', (.045, .038, .034), .7), frame=mat('frame', (.035, .03, .028), .35, .6),
    wood=mat('wood', tex='american_walnut_veneer', scale=.6, tint=((.36, .17, .07), .35), bump=.1),
    concrete=mat('concrete', tex='concrete_floor_02', scale=.3, tint=((.62, .59, .54), .45), bump=.3),
    paving=mat('paving', tex='rectangular_paving', scale=.3, tint=((.6, .56, .5), .5), bump=.6),
    soil=mat('soil', tex='leafy_grass', scale=.35, tint=((.1, .16, .035), .55), bump=.5),
    plate=mat('plate', (.075, .038, .02), .38), gold=mat('gold', (.62, .33, .07), .28, 1), brass=mat('brass', (.62, .36, .12), .3, 1),
    room=mat('room', (.78, .66, .5), .8), curtain=mat('curtain', (.85, .79, .7), .9), sofa=mat('sofa', (.3, .2, .13), .8),
    asphalt=mat('asphalt', tex='clean_asphalt', scale=.2, tint=((.16, .15, .145), .5), bump=.3),
)
glass = bpy.data.materials.new('glass'); glass.use_nodes = True
g = glass.node_tree; gn = g.nodes; gn.clear()
mx, tr, gl, fr, ou = [gn.new(x) for x in ('ShaderNodeMixShader', 'ShaderNodeBsdfTransparent', 'ShaderNodeBsdfGlossy', 'ShaderNodeLayerWeight', 'ShaderNodeOutputMaterial')]
tr.inputs[0].default_value = (.86, .9, .9, 1); gl.inputs['Roughness'].default_value = .02; fr.inputs[0].default_value = .22
g.links.new(fr.outputs[0], mx.inputs[0]); g.links.new(tr.outputs[0], mx.inputs[1]); g.links.new(gl.outputs[0], mx.inputs[2]); g.links.new(mx.outputs[0], ou.inputs[0]); M['glass'] = glass
line = bpy.data.materials.new('line'); line.use_nodes = True
b = line.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.55, .28, .06, 1); b.inputs['Metallic'].default_value = .7; b.inputs['Roughness'].default_value = .35
b.inputs['Emission Color'].default_value = (.76, .4, .1, 1); b.inputs['Emission Strength'].default_value = .35

# ---------- รูปทรง ----------
STAGE = [bpy.data.collections.new(f's{i}') for i in range(5)]
GHOST = [[] for _ in range(5)]     # เส้นพิมพ์เขียวของแต่ละส่วน
LIGHTS = []
root = bpy.data.collections.new('house')
for c in STAGE: root.children.link(c)

def mesh(col, name, v, f, m, bevel=0, uvs=None):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(M[m]); me.update()
    if uvs:
        lay = me.uv_layers.new()
        for i, uv in enumerate(uvs): lay.data[i].uv = uv
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 2
    return o

BOX = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
def corners(x0, x1, y0, y1, z0, z1): return [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
def edges(s, v, e): GHOST[s] += [(v[a], v[b]) for a, b in e]
def ghost(s, *b): edges(s, corners(*b), [(0, 1), (1, 2), (2, 3), (3, 0), (4, 5), (5, 6), (6, 7), (7, 4), (0, 4), (1, 5), (2, 6), (3, 7)])
def box(s, m, x0, x1, y0, y1, z0, z1, bevel=.012, g=False):
    if g: ghost(s, x0, x1, y0, y1, z0, z1)
    if m == 'glass':  # แผ่นเดียว ถ้าเป็นกล่องแสงจะสะท้อนวนข้างในจนดำ
        q = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)] if x1 - x0 > y1 - y0 else [(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)]
        return mesh(STAGE[s], m, q, [(0, 1, 2, 3)], m)
    return mesh(STAGE[s], m, corners(x0, x1, y0, y1, z0, z1), BOX, m, bevel)

# ผนังที่เจาะช่องเปิดจริง: axis 'x' = ผนังขนานแกน X
def wall(m, axis, a0, a1, z0, z1, at, thick, holes=()):
    xs = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]}); zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]})
    for i in range(len(zs) - 1):
        run = None
        for j in range(len(xs)):
            solid = j < len(xs) - 1 and not any(h[0] <= xs[j] < h[1] and h[2] <= zs[i] < h[3] for h in holes)
            if solid and run is None: run = xs[j]
            if not solid and run is not None:
                r = (run, xs[j]); run = None
                box(1, m, *(r if axis == 'x' else (at, at + thick)), *((at, at + thick) if axis == 'x' else r), zs[i], zs[i + 1], 0)

# หน้าต่าง: กรอบ บาน กระจก ผ้าม่าน และห้องข้างหลัง
def window(axis, a0, a1, z0, z1, at, out, panes=2, curtain=True):
    t = .06
    def b(m, p0, p1, q0, q1, r0, r1, bev=.006): return box(2, m, p0, p1, *sorted((at + out * q0, at + out * q1)), r0, r1, bev) if axis == 'x' else box(2, m, *sorted((at + out * q0, at + out * q1)), p0, p1, r0, r1, bev)
    b('frame', a0, a1, -.06, .05, z0, z0 + t); b('frame', a0, a1, -.06, .05, z1 - t, z1)
    for k in range(panes + 1):
        x = a0 + (a1 - a0 - t) * k / panes; b('frame', x, x + t, -.06, .05, z0, z1)
    b('glass', a0 + t, a1 - t, -.012, 0, z0 + t, z1 - t, 0)
    q = (a0, a1, at, at, z0, z1) if axis == 'x' else (at, at, a0, a1, z0, z1); ghost(2, *q)
    if curtain:
        for side in (0, 1):
            w = (a1 - a0) * .17; x0 = a0 + .03 if not side else a1 - w - .03
            n = 7
            for k in range(n): b('curtain', x0 + w * k / n, x0 + w * (k + .8) / n, -.3 - .05 * (k % 2), -.22 - .05 * (k % 2), z0 + .02, z1 + .1, .02)

def lamp(x, y, z, power, size=.5, warm=(1, .62, .3)):
    d = bpy.data.lights.new('l', 'AREA'); d.energy = power; d.color = warm; d.size = size
    o = bpy.data.objects.new('l', d); o.location = (x, y, z); STAGE[2].objects.link(o); LIGHTS.append((d, power)); return o

# หลังคาปั้นหยา มีมุมลายกระเบื้องตามความลาด ครอบสัน และเชิงชาย
def hip(x0, x1, y0, y1, z, h):
    w, d = x1 - x0, y1 - y0; k = min(w, d) / 2
    if w >= d: p, q = (x0 + k, (y0 + y1) / 2, z + h), (x1 - k, (y0 + y1) / 2, z + h)
    else: p, q = ((x0 + x1) / 2, y0 + k, z + h), ((x0 + x1) / 2, y1 - k, z + h)
    a, b_, c, e = (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)
    faces = [(a, b_, q, p), (b_, c, q), (c, e, p, q), (e, a, p)] if w >= d else [(a, b_, p), (b_, c, q, p), (c, e, q), (e, a, p, q)]
    v, f, uv = [], [], []
    for F in faces:
        i = len(v); v += F; f.append(tuple(range(i, i + len(F))))
        o = Vector(F[0]); u = (Vector(F[1]) - o).normalized(); nrm = u.cross(Vector(F[2]) - o).normalized(); s = nrm.cross(u)
        uv += [((Vector(P) - o).dot(u), (Vector(P) - o).dot(s)) for P in F]
    mesh(STAGE[1], 'roof', v, f, 'roof', uvs=uv)
    for s, t in ((p, q), (a, p), (e, p) if w >= d else (b_, p), (b_, q) if w >= d else (e, q), (c, q)):
        s, t = Vector(s), Vector(t); L = (t - s).length
        if L < .05: continue
        me = bpy.data.meshes.new('cap'); n = 8; vs = []
        ax = (t - s).normalized(); sd = ax.cross(Vector((0, 0, 1))).normalized(); up = sd.cross(ax)
        for P in (s, t): vs += [P + sd * math.cos(math.pi * i / (n - 1)) * .11 + up * math.sin(math.pi * i / (n - 1)) * .08 for i in range(n)]
        mesh(STAGE[1], 'cap', vs, [(i, i + 1, i + n + 1, i + n) for i in range(n - 1)], 'trim'); GHOST[1].append((tuple(s), tuple(t)))
    box(1, 'white', x0 - .03, x1 + .03, y0 - .03, y1 + .03, z - .2, z - .005, .01, True)
    box(1, 'trim', x0 - .1, x1 + .1, y0 - .1, y0 - .02, z - .1, z + .03); box(1, 'trim', x0 - .1, x1 + .1, y1 + .02, y1 + .1, z - .1, z + .03)
    box(1, 'trim', x0 - .1, x0 - .02, y0 - .1, y1 + .1, z - .1, z + .03); box(1, 'trim', x1 + .02, x1 + .1, y0 - .1, y1 + .1, z - .1, z + .03)

# ---------- 1 ฐานบ้าน ----------
F = .3  # ระดับพื้น
box(0, 'concrete', -5.4, 5.4, -3.6, 4.2, 0, F, .02, True)
box(0, 'paving', -5.6, .2, -8.2, -3.6, 0, .1, .02, True)
box(0, 'concrete', .9, 3.1, -4.5, -3.6, 0, .16, .02, True)
for x, y in ((-5.13, -3.33), (.27, -3.33), (5.13, -3.33), (.27, .3), (5.13, .3), (-5.13, 1.75), (-5.13, 3.94), (.27, 3.94), (5.13, 3.94)):  # ตอม่ออยู่ในแนวผนังและเสา
    box(0, 'concrete', x - .15, x + .15, y - .15, y + .15, F, F + .35, .01)

# ---------- 2 โครงสร้าง ผนัง หลังคา ----------
U, T = 3.35, 6.35  # พื้นชั้นสอง / ใต้หลังคา
wall('white', 'x', .1, 5.3, F, U, -3.5, .18, [(.75, 1.85, F, 2.75), (2.5, 4.9, F + .1, 2.75)])
wall('sand', 'y', -3.5, 4.1, F, U, .1, .18)
wall('white', 'y', -3.32, 4.1, F, U, 5.12, .18, [(-2.4, -.4, 1.1, 2.7), (1.2, 2.9, 1.1, 2.7)])
wall('white', 'x', -5.3, 5.3, F, U, 3.92, .18)
wall('white', 'y', 1.6, 3.92, F, U, -5.3, .18); wall('sand', 'x', -5.12, .1, F, U, 1.6, .18, [(-1.5, -.5, F, 2.5)])
# โรงรถโล่งไม่มีเสากลาง ใช้คานรับแทน รถจึงเข้าออกได้จริง
box(1, 'white', -5.3, -4.98, -3.5, -3.18, F, U, .01); box(1, 'white', -4.98, .1, -3.5, -3.2, U - .42, U - .1, .01)
box(1, 'white', -5.4, 5.4, -3.65, 4.2, U - .1, U + .2, .015, True)
box(1, 'wood', -5.1, .1, -3.4, 1.6, U - .16, U - .11, 0)
wall('grey', 'x', -5.3, -.2, U + .2, T, -3.5, .18, [(-4.7, -3.9, U + .75, T - .5), (-3.2, -1, U + .55, T - .5)])
wall('white', 'x', 2.9, 5.3, U + .2, T, -3.5, .18, [(3.3, 4.9, U + .55, T - .5)])
wall('sand', 'x', -.2, 2.9, U + .2, T, -2.2, .18, [(.3, 2.4, U + .2, T - .55)])
wall('white', 'y', -3.5, -2.02, U + .2, T, -.38, .18); wall('white', 'y', -3.5, -2.02, U + .2, T, 2.9, .18)
wall('white', 'y', -3.32, 4.1, U + .2, T, 5.12, .18, [(-2.6, -1, U + 1, T - .5), (.8, 2.8, U + 1, T - .5)])
wall('white', 'y', -3.32, 4.1, U + .2, T, -5.3, .18, [(-2.6, -1, U + 1, T - .5), (.8, 2.4, U + 1, T - .5)])
wall('white', 'x', -5.3, 5.3, U + .2, T, 3.92, .18)
# กรอบขาวยื่นรอบหน้าต่างชั้นบน แบบบ้านเดี่ยวสมัยใหม่
def portal(x0, x1, z0, z1, d=.4):
    for a in ((x0, x1, z1 - .14, z1), (x0, x1, z0, z0 + .14)): box(1, 'white', a[0], a[1], -3.5 - d, -3.45, a[2], a[3], .01)
    for a in (x0, x1 - .14): box(1, 'white', a, a + .14, -3.5 - d, -3.45, z0, z1, .01)
    ghost(1, x0, x1, -3.5 - d, -3.5, z0, z1)
portal(-5.4, -.1, U + .06, T - .12); portal(2.9, 5.4, U + .06, T - .12)
ghost(1, -5.3, 5.3, -3.5, 4.1, F, T)
hip(-6.3, 6.3, -4.35, 5, T + .15, 1.75)
hip(-6.3, .75, -4.95, 1.2, T + .1, 1.32)
# ห้องด้านใน เห็นผ่านช่องหน้าต่าง
box(1, 'room', .3, 5.1, .2, .3, F, U - .1, 0); box(1, 'room', -5.1, 5.1, .6, .7, U + .2, T, 0); box(1, 'room', -5.1, 5.1, -3.3, 3.9, U + .2, U + .24, 0)
box(1, 'room', -5.1, 5.1, -3.3, 3.9, T - .02, T + .02, 0); box(1, 'room', .28, 5.1, -3.3, 3.9, F, F + .03, 0)
box(1, 'sofa', 3, 4.8, -1.2, -.4, F, F + .75, .08)

# ---------- 3 ประตู หน้าต่าง ไฟ ----------
window('x', 2.5, 4.9, F + .1, 2.75, -3.42, -1, 3); window('x', -4.7, -3.9, U + .75, T - .5, -3.42, -1, 1, False); window('x', -3.2, -1, U + .55, T - .5, -3.42, -1, 3)
window('x', 3.3, 4.9, U + .55, T - .5, -3.42, -1, 2); window('x', .3, 2.4, U + .2, T - .55, -2.12, -1, 2)
for y0, y1 in ((-2.4, -.4), (1.2, 2.9)): window('y', y0, y1, 1.1, 2.7, 5.22, 1)
for y0, y1 in ((-2.6, -1), (.8, 2.8)): window('y', y0, y1, U + 1, T - .5, 5.22, 1)
for y0, y1 in ((-2.6, -1), (.8, 2.4)): window('y', y0, y1, U + 1, T - .5, -5.22, -1)
box(2, 'wood', .8, 1.8, -3.46, -3.38, F, 2.72, .01, True); box(2, 'brass', 1.62, 1.66, -3.54, -3.5, 1, 2, .01); box(2, 'wood', -1.48, -.52, 1.55, 1.62, F, 2.48)
for k in range(9): box(2, 'wood', 2.02 + k * .05, 2.045 + k * .05, -3.58, -3.5, F, U - .1, .003)
box(2, 'glass', -.2, 2.9, -3.52, -3.5, U + .2, U + 1.15, 0); box(2, 'frame', -.2, 2.9, -3.54, -3.48, U + 1.15, U + 1.2)
for k in range(12): box(2, 'wood', -5.42 + 0, -5.34, -3.3 + k * .2, -3.24 + k * .2, U + .3, T - .2, .004)
for x, y in ((-4, -2), (-1.3, -2), (-4, .4), (-1.3, .4)):
    lamp(x, y, U - .18, 26, .16); box(2, 'brass', x - .09, x + .09, y - .09, y + .09, U - .175, U - .155, 0)
lamp(2.8, -1.4, U - .2, 130, 1.4); lamp(-2.8, -1.6, T - .1, 120, 1.2); lamp(3.9, -1.6, T - .1, 110, 1); lamp(1.3, -.9, T - .1, 90, 1)
for y in (2.2,): lamp(4, y, T - .1, 60, 1); lamp(4, y, U - .2, 60, 1)
lamp(1.3, -3.75, U - .12, 14, .12); lamp(1.3, -2.9, T - .08, 16, .12)

# ---------- 4 สวน ----------
def bring(name):
    with bpy.data.libraries.load(f'{A}/{name}/{name}.blend') as (src, dst): dst.objects = src.objects
    obs = [o for o in dst.objects if o and o.type == 'MESH' and not o.name.lower().startswith(('sphere', 'icosphere', 'plane', 'ground'))]
    if any('LOD0' in o.name for o in obs): obs = [o for o in obs if 'LOD0' in o.name]  # เฉพาะรุ่นละเอียดสุด
    tops = []
    for o in obs:
        c = bpy.data.collections.new(name); c.objects.link(o)
        bpy.context.view_layer.update(); bb = [Vector(p) for p in o.bound_box]; wb = [o.matrix_basis @ p for p in bb]; o.parent = None
        c['home'] = [(min(p[0] for p in wb) + max(p[0] for p in wb)) / 2, (min(p[1] for p in wb) + max(p[1] for p in wb)) / 2, min(p[2] for p in wb)]  # ตำแหน่งเดิมในไฟล์ ใช้ประกอบชิ้นส่วนกลับ
        o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0); o.scale = (1, 1, 1)
        size = [max(p[i] for p in bb) - min(p[i] for p in bb) for i in range(3)]
        cx = [(max(p[i] for p in bb) + min(p[i] for p in bb)) / 2 for i in range(2)]; z = min(p[2] for p in bb)
        c.instance_offset = (*cx, z); tops.append((c, size))
    print('ASSET', name, len(tops), [(o.name, tuple(round(v, 2) for v in s)) for o, (_, s) in zip(obs, tops)][:6]); return tops
def put(col, asset, x, y, z, height=None, rot=None, width=None):
    c, s = asset; o = bpy.data.objects.new(c.name, None); o.instance_type = 'COLLECTION'; o.instance_collection = c
    k = height / s[2] if height else width / max(s[0], s[1]) if width else 1
    o.location = (x, y, z); o.scale = (k,) * 3; o.rotation_euler = (0, 0, random.random() * 6.28 if rot is None else rot); col.objects.link(o); return o
G = STAGE[3]
CAR = (-2.44, -.92)  # กลางโรงรถ ห่างเสา ผนัง และผนังหลังทุกด้าน
if opt.get('green', '1') == '1':
    box(3, 'soil', .2, 6.9, -8.2, -3.6, 0, .09, .02); box(3, 'soil', 5.4, 6.9, -3.6, 5.6, 0, .09, .02); box(3, 'soil', -6.9, -5.4, -3.6, 5.6, 0, .09, .02); box(3, 'soil', -6.9, -5.6, -8.2, -3.6, 0, .09, .02); box(3, 'soil', -5.4, 5.4, 4.2, 5.6, 0, .09, .02)
    for k in range(4): box(3, 'concrete', 1.2, 2.8, -5.35 - k * .75, -4.8 - k * .75, .05, .14, .015, True)
    # กอหญ้าสนาม: ใบเรียวหลายใบต่อกอ แล้ววางซ้ำ
    M['blade'] = mat('blade', (.14, .27, .045), .6); M['blade2'] = mat('blade2', (.23, .36, .07), .6)
    grass = []
    for t in range(6):
        v, f = [], []
        for _ in range(150):
            r, q = .2 * math.sqrt(random.random()), random.random() * 6.283; x, y = r * math.cos(q), r * math.sin(q); a = random.random() * 6.283; h = random.uniform(.05, .11); w = .0045; dx, dy = math.cos(a), math.sin(a); ln = random.uniform(.01, .05); i = len(v)
            v += [(x - dx * w, y - dy * w, 0), (x + dx * w, y + dy * w, 0), (x + dx * w * .7 - dy * ln * .4, y + dy * w * .7 + dx * ln * .4, h * .6), (x - dx * w * .7 - dy * ln * .4, y - dy * w * .7 + dx * ln * .4, h * .6), (x - dy * ln, y + dx * ln, h)]
            f += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
        c = bpy.data.collections.new('tuft'); mesh(c, 'tuft', v, f, 'blade' if t % 2 else 'blade2'); grass.append((c, [.4, .4, .1]))
    s2, s3, s4 = bring('shrub_02'), bring('shrub_03'), bring('shrub_04'); peri = bring('periwinkle_plant')
    big = bring(opt.get('tree', 'jacaranda_tree')); small = bring('searsia_lucida'); pot = bring('planter_box_01'); pac = bring('pachira_aquatica_01')
    def lawn(x0, x1, y0, y1, n):
        for _ in range(n):
            x, y = random.uniform(x0, x1), random.uniform(y0, y1)
            if .95 < x < 3.05 and y > -8.1 and y < -4: continue
            put(G, random.choice(grass), x, y, .08, width=random.uniform(.36, .46))
    lawn(.35, 6.75, -8.05, -3.8, 950); lawn(5.6, 6.75, -3.6, 5.4, 380); lawn(-6.75, -5.75, -8.05, 5.4, 450); lawn(-5.4, 5.4, 4.4, 5.4, 300)
    tall = max(big, key=lambda a: a[1][2]); put(G, tall, -6.1, 3.6, .06, height=8.2, rot=.6); put(G, tall, 6.1, 4.9, .06, height=7.2, rot=2.4); put(G, max(small, key=lambda a: a[1][2]), 6, -7.3, .06, height=2.1, rot=2)
    for k in range(9): put(G, random.choice(random.choice((s2, s4))), 3.35 + k * .22, -4.0 + random.uniform(-.1, .1), .06, height=random.uniform(.5, .8))
    for k in range(13): put(G, random.choice(random.choice((s2, s3, s4))), 6.4, -3 + k * .6, .06, height=random.uniform(.8, 1.15))
    for k in range(9): put(G, random.choice(random.choice((s2, s4))), -6.35, -7.6 + k * .75, .06, height=random.uniform(.5, .8))
    for k in range(7): put(G, random.choice(peri), .55 + random.uniform(-.1, .1), -7.7 + k * .55, .06, height=random.uniform(.25, .4))
    put(G, max(pac, key=lambda a: a[1][2]), .55, -3.95, .1, height=1.5)
    GHOST[3] += [((6 + math.cos(i / 24 * 6.283) * .9, -7.2 + math.sin(i / 24 * 6.283) * .9, .06), (6 + math.cos((i + 1) / 24 * 6.283) * .9, -7.2 + math.sin((i + 1) / 24 * 6.283) * .9, .06)) for i in range(24)]
    # ---------- 5 เข้าอยู่ ----------
    car = bring('covered_car'); st = bring('outdoor_table_chair_set_01')
    body = max(car, key=lambda a: a[1][1])[0]['home']; low = min(a[0]['home'][2] for a in car)
    for a in car: q = a[0]['home']; put(STAGE[4], a, CAR[0] + q[0] - body[0], CAR[1] + q[1] - body[1], F + q[2] - low, rot=0); print('PART', a[0].name, [round(v, 2) for v in q])
    k = 0
    for a in st: put(STAGE[4], a, 4.4 + (0, .85, -.8)[k], -6 + (0, .25, -.2)[k], .1, rot=(0, -1.4, 1.5)[k]); k += 1
ghost(4, CAR[0] - .95, CAR[0] + .95, CAR[1] - 2.2, CAR[1] + 2.2, F, F + 1.4)

# ---------- แสง กล้อง ----------
def world(name, strength, rot, sat=1):
    w = bpy.data.worlds.new(name); w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    e = n.new('ShaderNodeTexEnvironment'); h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; e.image = bpy.data.images.load(f'{A}/hdri/{name}.hdr'); c = n.new('ShaderNodeTexCoord'); m = n.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value[2] = rot
    l.new(c.outputs['Generated'], m.inputs[0]); l.new(m.outputs[0], e.inputs[0]); l.new(e.outputs[0], h.inputs['Color']); l.new(h.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = strength; return w
# แสงพลบค่ำทุกภาพ ไฟในบ้านติดตั้งแต่ส่วนที่ 3
sc.world = world('industrial_sunset_02_puresky', .55, 2.4, .55)
sun = bpy.data.lights.new('sun', 'SUN'); so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); sun.angle = .1
so.rotation_euler = (math.radians(56), 0, math.radians(-48)); sun.energy = 1.7; sun.color = (1, .66, .42)
for d, p in LIGHTS: d.energy = p * 1.7

cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
def look(frm, to): co.location = frm; co.rotation_euler = (Vector(to) - Vector(frm)).to_track_quat('-Z', 'Y').to_euler()

sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SPP; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 7; cy.transparent_max_bounces = 24; cy.use_adaptive_sampling = True; cy.sample_clamp_indirect = 6
pr = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = kind; pr.get_devices(); on = [d for d in pr.devices if d.type == kind]
        for d in pr.devices: d.use = d.type == kind
        if on: cy.device = 'GPU'; print('DEVICE', kind, on[0].name); break
    except Exception as ex: print('no', kind, ex)
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.image_settings.file_format = 'PNG'

def lines(seg, name):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .022; cu.bevel_resolution = 1; cu.materials.append(line)
    for a, b in seg:
        s = cu.splines.new('POLY'); s.points.add(1); s.points[0].co = (*a, 1); s.points[1].co = (*b, 1)
    return bpy.data.objects.new(name, cu)

if JOBS != 'town':
    sc.collection.children.link(root); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
    base = bpy.data.collections.new('base'); sc.collection.children.link(base)
    mesh(base, 'plate', corners(-7.3, 7.3, -8.6, 6, -.34, 0), BOX, 'plate', .1); mesh(base, 'edge', corners(-7.33, 7.33, -8.63, 6.03, -.24, -.18), BOX, 'gold', .01)
    fl = mesh(base, 'floor', [(-60, -60, -.34), (60, -60, -.34), (60, 60, -.34), (-60, 60, -.34)], [(0, 1, 2, 3)], 'plate'); fl.is_shadow_catcher = True
    gh = [lines(s, f'g{i}') for i, s in enumerate(GHOST)]
    for o in gh: base.objects.link(o)
    cam.type = 'ORTHO'; cam.ortho_scale = float(opt.get('ortho', 23.6)); cam.clip_end = 300
    for job in JOBS.split(','):
        state, ang = job.split(':'); state = int(state); t = time.time()
        for i in range(5): STAGE[i].hide_render = i >= state; gh[i].hide_render = i < state
        yaw, pitch = math.radians(float(ang) - 32 + 64), math.radians(float(opt.get('pitch', 24))); C = Vector((0, -.6, 2.7))
        look(C + Vector((math.sin(yaw) * math.cos(pitch), -math.cos(yaw) * math.cos(pitch), math.sin(pitch))) * 60, C)
        sc.render.filepath = f'{OUT}/h{state}_{ang}.png'; bpy.ops.render.render(write_still=True); print('DONE', job, round(time.time() - t, 1), 's', flush=True)
else:
    # ---------- หมู่บ้านยามเย็นสำหรับหน้าเข้าสู่ระบบ ----------
    town = bpy.data.collections.new('town'); sc.collection.children.link(town)
    plan = bpy.data.collections.new('plan'); mesh(plan, 'pad', corners(-6.9, 6.9, -8.2, 5.6, 0, .1), BOX, 'concrete', .02)
    for i, seg in enumerate(GHOST): plan.objects.link(lines(seg, f't{i}'))
    def lot(c, x, y, rot=0):
        o = bpy.data.objects.new('lot', None); o.instance_type = 'COLLECTION'; o.instance_collection = c; o.location = (x, y, 0); o.rotation_euler = (0, 0, rot); town.objects.link(o)
    for k in range(-3, 4): lot(plan if k == 1 else root, k * 14.6, 0)
    for k in range(-4, 5): lot(root, k * 14.6 + 5, 21, math.pi)
    for k in range(-5, 6): lot(root, k * 14.6, 50)
    mesh(town, 'land', [(-400, -200, -.03), (400, -200, -.03), (400, 600, -.03), (-400, 600, -.03)], [(0, 1, 2, 3)], 'soil')
    for y0, y1 in ((-16.2, -9.8), (32, 38.5)):
        mesh(town, 'road', corners(-200, 200, y0, y1, -.02, .02), BOX, 'asphalt')
        for a, b in ((y0 - 1.5, y0), (y1, y1 + 1.5)): mesh(town, 'walk', corners(-200, 200, a, b, 0, .13), BOX, 'paving', .02)
    post = bring('street_lamp_01')
    for k in range(-4, 5):
        for a in post: put(town, a, k * 14.6 + 7.3, -9.1, .13, height=4.2 if a[1][2] > 1 else None, rot=0)
        d = bpy.data.lights.new('street', 'POINT'); d.energy = 160; d.color = (1, .68, .36); d.shadow_soft_size = .15; o = bpy.data.objects.new('street', d); o.location = (k * 14.6 + 7.3, -9.1, 4.1); town.objects.link(o)
    for k in range(26): put(town, tall, -150 + k * 12 + random.uniform(-3, 3), 72 + random.uniform(-4, 8), 0, height=random.uniform(8, 13))
    sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'  # ท้องฟ้าโปร่งใส หน้าเว็บวางตัวหนังสือไว้หลังหลังคา
    cam.lens = float(opt.get('lens', 38)); cam.shift_y = float(opt.get('shift', 0)); cam.clip_end = 900
    f = [float(v) for v in opt.get('from', '-9,-31,9.5').split(',')]; to = [float(v) for v in opt.get('to', '8,0,3.4').split(',')]
    look(f, to); cam.dof.use_dof = False
    t = time.time(); sc.render.filepath = f'{OUT}/town.png'; bpy.ops.render.render(write_still=True); print('DONE town', round(time.time() - t, 1), 's')

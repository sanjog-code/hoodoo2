"""
HOODOO Atelier — Exact 1:1 Metric-Scaled 3D Asset Suite v2.1 (Blender 5.3.0)
Sculptural, watertight, hollow 3-tier streetwear, footwear & accessory CAD assets
matching the studio photography in public/assets/collection_v2/.

Key engineering upgrades over v2.0:
- Garments: Voxel-remeshed continuous dropped-shoulder torso+sleeve shells with hollow
  dark interior cavities, rounded draped double-layer hoods (zero floating rim wires),
  flush cosine-ribbed cuffs/hems (zero z-fighting), crisp flat pockets & hardware.
- Footwear: Real hollow foot openings with padded collar linings & recessed insoles,
  arched low tongues following the instep, tight crossed laces, strictly tucked sole lugs,
  and open-back contoured mule footbed matching kk_01/02/03_front.webp.
- Accessories: Tall upright 18oz canvas tote with smooth arched handles & hollow interior,
  plush 144-segment rounded knit beanie with flat conformed label, and seamless 6-panel
  dad cap whose visor arc originates directly on the crown ellipsoid with a surface-projected
  cream Crosshair Monogram emblem.

Run headlessly:
  & "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" -b -P scripts/blender/build_hoodoo_v2.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

ROOT = r"C:\Users\sanjo\Downloads\hoodoo2"
OUT_GLB = os.path.join(ROOT, "public", "assets", "models_v2")
OUT_BLEND = os.path.join(ROOT, "scripts", "blender", "blends")
OUT_QA = os.path.join(ROOT, "test-results", "blender_qa")
os.makedirs(OUT_GLB, exist_ok=True)
os.makedirs(OUT_BLEND, exist_ok=True)
os.makedirs(OUT_QA, exist_ok=True)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    return scene


def hex_to_rgba(h, alpha=1.0):
    h = h.lstrip('#')
    def srgb_to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b), alpha)


def make_pbr_material(name, hex_color, roughness=0.88, metallic=0.0, sheen=0.0,
                      noise_scale=90.0, bump_strength=0.14, bump_dist=0.002):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = hex_to_rgba(hex_color)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    if 'Sheen Weight' in bsdf.inputs:
        bsdf.inputs['Sheen Weight'].default_value = sheen
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.25 if metallic < 0.2 else 0.65

    if bump_strength > 0:
        tex_coord = nt.nodes.new('ShaderNodeTexCoord')
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = noise_scale
        noise.inputs['Detail'].default_value = 6.0
        noise.inputs['Roughness'].default_value = 0.65
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = bump_strength
        bump.inputs['Distance'].default_value = bump_dist
        nt.links.new(tex_coord.outputs['Object'], noise.inputs['Vector'])
        nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def new_mesh_obj(name, bm):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def shade_smooth(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def finalize_obj(obj, mat, subsurf_levels=1, bevel_width=0.0, bevel_segs=2,
                 solidify_thick=0.0, solidify_offset=0.0, weighted_normal=True):
    if mat is not None:
        if len(obj.data.materials) == 0:
            obj.data.materials.append(mat)
        else:
            obj.data.materials[0] = mat
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)

    if solidify_thick > 0:
        sol = obj.modifiers.new('Solidify', 'SOLIDIFY')
        sol.thickness = solidify_thick
        sol.offset = solidify_offset
        sol.use_even_offset = True
    if bevel_width > 0:
        bev = obj.modifiers.new('Bevel', 'BEVEL')
        bev.width = bevel_width
        bev.segments = bevel_segs
        bev.limit_method = 'ANGLE'
        bev.angle_limit = math.radians(32)
    if subsurf_levels > 0:
        sub = obj.modifiers.new('Subsurf', 'SUBSURF')
        sub.levels = subsurf_levels
        sub.render_levels = subsurf_levels

    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)

    shade_smooth(obj)
    if weighted_normal and len(obj.data.polygons) > 0:
        wn = obj.modifiers.new('WeightedNormal', 'WEIGHTED_NORMAL')
        wn.keep_sharp = True
        bpy.ops.object.modifier_apply(modifier=wn.name)
    return obj


def add_loft_rings(bm, rings, closed_v=True, cap_bottom=False, cap_top=False):
    verts_rings = [[bm.verts.new(pt) for pt in ring] for ring in rings]
    n_u = len(rings)
    n_v = len(rings[0])
    for i in range(n_u - 1):
        for j in range(n_v):
            jn = (j + 1) % n_v
            if not closed_v and j == n_v - 1:
                continue
            bm.faces.new((
                verts_rings[i][j],
                verts_rings[i][jn],
                verts_rings[i + 1][jn],
                verts_rings[i + 1][j],
            ))
    if cap_bottom:
        bm.faces.new(list(reversed(verts_rings[0])))
    if cap_top:
        bm.faces.new(verts_rings[-1])
    return verts_rings


def add_curve_tube(name, points, radius, mat, resolution=14, bevel_res=8, smooth_bezier=True):
    curve_data = bpy.data.curves.new(name=name, type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = resolution
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True
    if smooth_bezier and len(points) >= 3:
        spline = curve_data.splines.new('NURBS')
        spline.points.add(len(points) - 1)
        for idx, pt in enumerate(points):
            spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
        spline.use_endpoint_u = True
        spline.order_u = min(4, len(points))
    else:
        spline = curve_data.splines.new('POLY')
        spline.points.add(len(points) - 1)
        for idx, pt in enumerate(points):
            spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.active_object
    obj.data.materials.append(mat)
    shade_smooth(obj)
    return obj


def add_box_part(name, center, size, mat, bevel=0.002, segs=3, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bmesh.ops.rotate(bm, matrix=Euler(rot, 'XYZ').to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    obj = new_mesh_obj(name, bm)
    return finalize_obj(obj, mat, subsurf_levels=0, bevel_width=bevel, bevel_segs=segs)


def add_cyl_part(name, center, radius, depth, mat, verts=24, rot=(0, 0, 0), bevel=0.001):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts,
                          radius1=radius, radius2=radius, depth=depth)
    bmesh.ops.rotate(bm, matrix=Euler(rot, 'XYZ').to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(center), verts=bm.verts)
    obj = new_mesh_obj(name, bm)
    return finalize_obj(obj, mat, subsurf_levels=0, bevel_width=bevel, bevel_segs=2)


def add_torus_part(name, center, major_r, minor_r, mat, major_seg=24, minor_seg=12, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r, minor_radius=minor_r,
        major_segments=major_seg, minor_segments=minor_seg,
        location=center, rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    shade_smooth(obj)
    return obj


def world_bbox(objs):
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    bpy.context.view_layer.update()
    for obj in objs:
        for corner in obj.bound_box:
            wc = obj.matrix_world @ Vector(corner)
            mins.x = min(mins.x, wc.x)
            mins.y = min(mins.y, wc.y)
            mins.z = min(mins.z, wc.z)
            maxs.x = max(maxs.x, wc.x)
            maxs.y = max(maxs.y, wc.y)
            maxs.z = max(maxs.z, wc.z)
    return mins, maxs


def normalize_and_ground(objs, target_dims=None, name_prefix="Item", preserve_aspect=False):
    mins, maxs = world_bbox(objs)
    size = maxs - mins
    center = (mins + maxs) * 0.5

    sx = sy = sz = 1.0
    if target_dims is not None:
        tx, ty, tz = target_dims
        if preserve_aspect:
            s = min(tx / max(size.x, 1e-5), ty / max(size.y, 1e-5), tz / max(size.z, 1e-5))
            sx = sy = sz = s
        else:
            if size.x > 1e-5: sx = tx / size.x
            if size.y > 1e-5: sy = ty / size.y
            if size.z > 1e-5: sz = tz / size.z

    xf = Matrix.Diagonal((sx, sy, sz, 1.0)) @ Matrix.Translation((-center.x, -center.y, -mins.z))
    for obj in objs:
        obj.data.transform(xf)
        obj.data.update()
        obj.matrix_world = Matrix.Identity(4)

    # Smart UV unwrap per object cleanly
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objs:
        if obj.type == 'MESH' and len(obj.data.polygons) > 0:
            obj.select_set(True)
    if bpy.context.selected_objects:
        bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.015)
        bpy.ops.object.mode_set(mode='OBJECT')

    nmin, nmax = world_bbox(objs)
    nsize = nmax - nmin
    print(f"[BBOX] {name_prefix}: {nsize.x:.3f}m x {nsize.y:.3f}m x {nsize.z:.3f}m (minZ={nmin.z:.4f})")
    return nsize


# ---------------------------------------------------------------------------
# 1. Garment Sculpting Builders (Voxel-Unified Continuous Drape + Real Collar)
# ---------------------------------------------------------------------------
def build_garment_shell(primary_mat, rib_mat, dark_mat, label_mat,
                        torso_w=0.56, torso_d=0.20, torso_h=0.59,
                        rib_h=0.068, sleeve_len=0.54, sleeve_r_top=0.098,
                        sleeve_r_bot=0.058, has_hem_rib=True, has_cuff_rib=True,
                        neck_r=0.096, neck_h=0.036, sleeve_angle_deg=23,
                        is_tee=False, voxel_size=0.009):
    objs = []

    # Step 1: Torso loft (blouson above hem rib, broad dropped shoulders)
    bm = bmesh.new()
    n_seg = 48
    if is_tee:
        z_levels = [
            (0.0,            0.99, 0.94),
            (0.10,           1.00, 0.98),
            (0.30,           1.01, 1.00),
            (torso_h - 0.14, 1.02, 0.99),
            (torso_h - 0.05, 0.98, 0.88),
            (torso_h,        0.46, 0.56),
        ]
    else:
        z_levels = [
            (rib_h * 0.72,   0.92, 0.88),
            (rib_h + 0.03,   1.02, 0.98),
            (0.22,           1.04, 1.02),
            (0.40,           1.05, 1.00),
            (torso_h - 0.07, 1.04, 0.90),
            (torso_h - 0.02, 0.86, 0.74),
            (torso_h,        0.45, 0.54),
        ]
    rings = []
    for z, wx_mul, dy_mul in z_levels:
        rx = (torso_w * 0.5) * wx_mul
        ry = (torso_d * 0.5) * dy_mul
        ring = []
        for j in range(n_seg):
            ang = 2.0 * math.pi * j / n_seg
            ca, sa = math.cos(ang), math.sin(ang)
            sx = math.copysign(abs(ca) ** 0.68, ca) * rx
            sy = math.copysign(abs(sa) ** 0.78, sa) * ry
            # Subtle soft fabric fullness & chest curve
            if 0.08 < z < torso_h - 0.06:
                drape = 0.004 * math.sin(ang * 4.0) * (1.0 - z / torso_h)
                sy += drape
                if sa < 0:
                    sy -= 0.010 * math.sin(math.pi * z / torso_h)
            zz = z
            if z > torso_h - 0.025:
                zz -= 0.024 * max(0.0, -sa)
            ring.append(Vector((sx, sy, zz)))
        rings.append(ring)
    add_loft_rings(bm, rings, closed_v=True, cap_bottom=True, cap_top=True)
    torso = new_mesh_obj("Body_Shell", bm)
    finalize_obj(torso, primary_mat, subsurf_levels=1, weighted_normal=False)

    # Step 2: Sleeves anchored DEEP inside shoulder slope so voxel-remesh welds seamlessly!
    ang_rad = math.radians(sleeve_angle_deg)
    sleeve_objs = []
    cuff_anchors = []
    for side, sname in [(-1, "L"), (1, "R")]:
        bm_s = bmesh.new()
        n_sv = 28
        n_su = 8
        rings_s = []
        # Origin sits INSIDE torso (-0.095m deeper than shoulder silhouette) for zero seam notch
        sh_origin = Vector((side * (torso_w * 0.34), -0.004, torso_h - 0.115))
        dir_vec = Vector((side * math.sin(ang_rad), -0.022, -math.cos(ang_rad))).normalized()
        up_ref = Vector((0, 1, 0))
        tangent = dir_vec.cross(up_ref).normalized()
        binorm = tangent.cross(dir_vec).normalized()
        for i in range(n_su):
            t = i / (n_su - 1)
            p_c = sh_origin + dir_vec * (t * (sleeve_len + 0.075))
            if not is_tee:
                p_c.x += side * 0.012 * math.sin(math.pi * t)
            # Soft sleeve blouson above cuff
            if is_tee:
                r_x = sleeve_r_top * (1.0 - 0.12 * t)
                r_y = r_x * 0.86
            else:
                bulge = 1.0 + 0.10 * math.sin(math.pi * min(1.0, t * 1.15))
                r_x = (sleeve_r_top * (1.0 - t) + sleeve_r_bot * 1.16 * t) * bulge
                r_y = r_x * 0.88
            ring = []
            for j in range(n_sv):
                a = 2.0 * math.pi * j / n_sv
                fold = 0.0025 * math.sin(a * 3.0 + t * 4.0)
                pt = p_c + tangent * ((r_x + fold) * math.cos(a)) + binorm * ((r_y + fold) * math.sin(a))
                ring.append(pt)
            rings_s.append(ring)
        add_loft_rings(bm_s, rings_s, closed_v=True, cap_bottom=True, cap_top=True)
        sl = new_mesh_obj(f"Sleeve_{sname}", bm_s)
        finalize_obj(sl, primary_mat, subsurf_levels=1, weighted_normal=False)
        sleeve_objs.append(sl)
        cuff_anchors.append((side, sname, sh_origin + dir_vec * (sleeve_len + 0.058), dir_vec, tangent, binorm))

    # Step 3: Join torso + sleeves and run VOXEL REMESH + SMOOTH for seamless continuous dropped shoulders!
    bpy.ops.object.select_all(action='DESELECT')
    torso.select_set(True)
    for sl in sleeve_objs:
        sl.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = "Garment_Body"

    rem = body.modifiers.new("Remesh", 'REMESH')
    rem.mode = 'VOXEL'
    rem.voxel_size = voxel_size
    rem.adaptivity = 0.001
    rem.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=rem.name)

    sm = body.modifiers.new("Smooth", 'SMOOTH')
    sm.factor = 0.65
    sm.iterations = 10
    bpy.ops.object.modifier_apply(modifier=sm.name)

    shade_smooth(body)
    body.data.materials.clear()
    body.data.materials.append(primary_mat)
    objs.append(body)

    # Step 4: Crisp flush hem waistband rib (rounded cosine ribs, sits cleanly around waist)
    if has_hem_rib:
        bm_r = bmesh.new()
        n_rv = 96
        rings_r = []
        for z, sc in [(0.0, 0.90), (0.015, 0.925), (rib_h * 0.65, 0.935), (rib_h, 0.922)]:
            ring = []
            for j in range(n_rv):
                ang = 2.0 * math.pi * j / n_rv
                ca, sa = math.cos(ang), math.sin(ang)
                rib_bump = 0.0015 * math.cos(ang * 48.0)
                sx = math.copysign(abs(ca) ** 0.70, ca) * (torso_w * 0.5 * sc + rib_bump)
                sy = math.copysign(abs(sa) ** 0.78, sa) * (torso_d * 0.5 * sc + rib_bump)
                ring.append(Vector((sx, sy, z)))
            rings_r.append(ring)
        add_loft_rings(bm_r, rings_r, closed_v=True, cap_bottom=True, cap_top=True)
        hem = new_mesh_obj("Hem_Rib", bm_r)
        objs.append(finalize_obj(hem, rib_mat, subsurf_levels=0, bevel_width=0.002, weighted_normal=True))

    # Step 5: Ribbed Wrist Cuffs anchored cleanly at sleeve tips
    if has_cuff_rib:
        for side, sname, c_start, dir_vec, tangent, binorm in cuff_anchors:
            bm_c = bmesh.new()
            n_cv = 64
            c_end = c_start + dir_vec * 0.062
            rings_c = []
            for tc, rad_s in [(0.0, sleeve_r_bot * 0.98), (0.25, sleeve_r_bot * 0.95),
                              (0.7, sleeve_r_bot * 0.87), (1.0, sleeve_r_bot * 0.82)]:
                pc = c_start.lerp(c_end, tc)
                ring = []
                for j in range(n_cv):
                    a = 2.0 * math.pi * j / n_cv
                    rb = 0.0013 * math.cos(a * 32.0)
                    pt = pc + tangent * ((rad_s + rb) * math.cos(a)) + binorm * ((rad_s * 0.86 + rb) * math.sin(a))
                    ring.append(pt)
                rings_c.append(ring)
            add_loft_rings(bm_c, rings_c, closed_v=True, cap_bottom=True, cap_top=True)
            cuff = new_mesh_obj(f"Cuff_{sname}", bm_c)
            objs.append(finalize_obj(cuff, rib_mat, subsurf_levels=0, bevel_width=0.0015))

    # Step 6: Ribbed Neck Collar Band + Dark Interior Hollow Recess + Woven Tag
    bm_n = bmesh.new()
    n_nv = 64
    rings_n = []
    for dz, rm in [(0.0, 1.06), (neck_h * 0.35, 1.03), (neck_h * 0.78, 0.97), (neck_h, 0.94)]:
        ring = []
        for j in range(n_nv):
            a = 2.0 * math.pi * j / n_nv
            ca, sa = math.cos(a), math.sin(a)
            rb = 0.0010 * math.cos(a * 40.0) if dz > 0.005 else 0.0
            sx = ca * (neck_r * rm + rb)
            sy = sa * (neck_r * 0.78 * rm + rb)
            zz = torso_h - 0.018 + dz - 0.022 * max(0.0, -sa)
            ring.append(Vector((sx, sy, zz)))
        rings_n.append(ring)
    add_loft_rings(bm_n, rings_n, closed_v=True, cap_bottom=False, cap_top=False)
    collar = new_mesh_obj("Neck_Collar", bm_n)
    objs.append(finalize_obj(collar, rib_mat, subsurf_levels=1, solidify_thick=0.012, solidify_offset=-0.5))

    # Dark interior recess oval inside collar so neck looks hollow
    objs.append(add_cyl_part("Neck_Interior", (0.0, 0.0, torso_h - 0.002),
                             neck_r * 0.84, 0.018, dark_mat, verts=32, bevel=0.002))
    # Back inner neck label
    objs.append(add_box_part("Neck_Tag", (0.0, neck_r * 0.62, torso_h + 0.004),
                             (0.044, 0.004, 0.018), label_mat, bevel=0.001))

    return objs


def add_sculpted_hood(primary_mat, dark_mat, base_z=0.555, hood_h=0.22, width=0.255, depth=0.22):
    """Draped double-layer open-front hood wrapping seamlessly around the collar with a closed rounded crown."""
    bm = bmesh.new()
    n_u = 14
    n_v = 36
    rings = []
    for i in range(n_u):
        t = i / (n_u - 1)
        z = base_z + t * hood_h
        # Full rounded dome profile widening softly at cheek then closing cleanly over the top crown
        w_curve = math.sin(math.pi * (0.20 + 0.72 * t))
        w_t = width * 0.5 * (0.88 + 0.16 * w_curve) * (1.0 - 0.58 * (t ** 3.2))
        d_t = depth * 0.5 * (0.98 - 0.22 * (t ** 2.4))
        y_shift = 0.032 + 0.042 * (t ** 1.3)
        ring = []
        for j in range(n_v):
            # Front opens toward -Y at the lower/mid face, then seals shut across the very top crown (t->1)
            open_span = math.pi * (0.76 - 0.24 * (t ** 2.4))
            a = -open_span + (2.0 * open_span) * (j / (n_v - 1))
            sx = math.sin(a) * w_t
            sy = y_shift + math.cos(a) * d_t
            if t < 0.28 and abs(a) > open_span * 0.78:
                sy -= 0.020 * (1.0 - t / 0.28)
            # Rounded arch drop toward the sides near crown so hood forms a soft dome
            zz = z - 0.030 * (t ** 2.2) * (1.0 - math.cos(a * 0.7))
            ring.append(Vector((sx, sy, zz)))
        rings.append(ring)
    add_loft_rings(bm, rings, closed_v=False, cap_bottom=False, cap_top=True)
    hood = new_mesh_obj("Hood_Shell", bm)
    # Thick soft double-layer fleece wall with rolled rounded edge via solidify + subsurf
    finalize_obj(hood, primary_mat, subsurf_levels=2, solidify_thick=0.017, solidify_offset=-0.25)

    # Dark inner shadow cap deep inside hood cavity
    bm_in = bmesh.new()
    rings_in = []
    for i in range(6):
        t = i / 5.0
        z = base_z + 0.020 + t * (hood_h * 0.62)
        w_t = width * 0.30 * (1.0 - 0.26 * (t ** 2))
        d_t = depth * 0.30 * (1.0 - 0.24 * (t ** 2))
        ring = []
        for j in range(20):
            a = -math.pi * 0.62 + (2.0 * math.pi * 0.62) * (j / 19.0)
            ring.append(Vector((math.sin(a) * w_t, 0.056 + math.cos(a) * d_t, z)))
        rings_in.append(ring)
    add_loft_rings(bm_in, rings_in, closed_v=False, cap_bottom=False, cap_top=True)
    inner = new_mesh_obj("Hood_Lining", bm_in)
    finalize_obj(inner, dark_mat, subsurf_levels=1, solidify_thick=0.004)
    return [hood, inner]


def add_kangaroo_pocket(primary_mat, rib_mat, z_bot=0.095, z_top=0.315, split_zip=False):
    objs = []
    if not split_zip:
        bm = bmesh.new()
        rows = [
            (z_bot,       0.148, -0.106),
            (z_bot+0.075, 0.162, -0.114),
            (z_bot+0.155, 0.132, -0.113),
            (z_top,       0.098, -0.108),
        ]
        rings = []
        for z, hw, yd in rows:
            ring = []
            for k in range(7):
                u = (k / 6.0) * 2.0 - 1.0
                ring.append(Vector((u * hw, yd - 0.006 * (1.0 - u * u), z)))
            rings.append(ring)
        add_loft_rings(bm, rings, closed_v=False)
        pk = new_mesh_obj("Pocket_Kangaroo", bm)
        objs.append(finalize_obj(pk, primary_mat, subsurf_levels=1, solidify_thick=0.010, bevel_width=0.002))
        for s in (-1, 1):
            objs.append(add_curve_tube(
                f"Pocket_Welt_{s}",
                [(s * 0.150, -0.111, z_bot + 0.015), (s * 0.163, -0.118, z_bot + 0.08),
                 (s * 0.132, -0.116, z_bot + 0.155), (s * 0.100, -0.111, z_top - 0.005)],
                0.0045, rib_mat, resolution=10, bevel_res=5, smooth_bezier=True
            ))
    else:
        for s in (-1, 1):
            bm = bmesh.new()
            rows = [
                (z_bot,        0.022, 0.142, -0.108),
                (z_bot+0.080,  0.022, 0.154, -0.114),
                (z_bot+0.150,  0.022, 0.128, -0.113),
                (z_top,        0.022, 0.096, -0.108),
            ]
            rings = []
            for z, x_in, x_out, yd in rows:
                ring = []
                for k in range(5):
                    u = k / 4.0
                    xx = s * (x_in + (x_out - x_in) * u)
                    ring.append(Vector((xx, yd - 0.004 * math.sin(math.pi * u), z)))
                rings.append(ring)
            add_loft_rings(bm, rings, closed_v=False)
            pk = new_mesh_obj(f"Pocket_Split_{s}", bm)
            objs.append(finalize_obj(pk, primary_mat, subsurf_levels=1, solidify_thick=0.009, bevel_width=0.0015))
            objs.append(add_curve_tube(
                f"Split_Welt_{s}",
                [(s * 0.143, -0.111, z_bot + 0.010), (s * 0.154, -0.118, z_bot + 0.085),
                 (s * 0.128, -0.116, z_bot + 0.152), (s * 0.097, -0.111, z_top - 0.005)],
                0.004, rib_mat, resolution=10, bevel_res=5
            ))
    return objs


def build_hoodie_slab():
    reset_scene()
    p = make_pbr_material("Fabric_Primary", "#353533", roughness=0.92, sheen=0.42, noise_scale=140, bump_strength=0.16)
    r = make_pbr_material("Fabric_Rib", "#282826", roughness=0.94, sheen=0.36, noise_scale=190, bump_strength=0.22)
    dk = make_pbr_material("Interior_Dark", "#141413", roughness=0.96, bump_strength=0.10)
    l = make_pbr_material("Label_Woven", "#111110", roughness=0.58, bump_strength=0.04)
    objs = build_garment_shell(p, r, dk, l, torso_w=0.58, torso_d=0.21, torso_h=0.59,
                               rib_h=0.072, sleeve_len=0.52, sleeve_r_top=0.102, sleeve_r_bot=0.056)
    objs += add_sculpted_hood(p, dk, base_z=0.555, hood_h=0.22, width=0.255, depth=0.22)
    objs += add_kangaroo_pocket(p, r, z_bot=0.095, z_top=0.315, split_zip=False)
    normalize_and_ground(objs, target_dims=(0.68, 0.24, 0.72), name_prefix="hoodie_slab")
    return objs


def build_hoodie_zip():
    reset_scene()
    p = make_pbr_material("Fabric_Primary", "#222120", roughness=0.92, sheen=0.40, noise_scale=140, bump_strength=0.16)
    r = make_pbr_material("Fabric_Rib", "#1A1918", roughness=0.94, sheen=0.34, noise_scale=190, bump_strength=0.22)
    dk = make_pbr_material("Interior_Dark", "#111110", roughness=0.96, bump_strength=0.10)
    brass = make_pbr_material("Hardware_Brass", "#B9975B", roughness=0.28, metallic=0.93, noise_scale=80, bump_strength=0.04)
    l = make_pbr_material("Label_Woven", "#EDEAE3", roughness=0.62, bump_strength=0.04)
    objs = build_garment_shell(p, r, dk, l, torso_w=0.56, torso_d=0.20, torso_h=0.58,
                               rib_h=0.068, sleeve_len=0.51, sleeve_r_top=0.100, sleeve_r_bot=0.055)
    objs += add_sculpted_hood(p, dk, base_z=0.545, hood_h=0.21, width=0.245, depth=0.21)
    objs += add_kangaroo_pocket(p, r, z_bot=0.095, z_top=0.305, split_zip=True)
    # Center antique brass full zipper
    objs.append(add_box_part("Zip_Tape", (0.0, -0.108, 0.295), (0.020, 0.008, 0.56), r, bevel=0.001))
    objs.append(add_box_part("Zip_Teeth", (0.0, -0.114, 0.295), (0.008, 0.007, 0.555), brass, bevel=0.001))
    objs.append(add_box_part("Zip_Slider", (0.0, -0.120, 0.538), (0.015, 0.012, 0.022), brass, bevel=0.002))
    objs.append(add_box_part("Zip_Pull", (0.0, -0.126, 0.515), (0.010, 0.004, 0.032), brass, bevel=0.001))
    normalize_and_ground(objs, target_dims=(0.66, 0.23, 0.70), name_prefix="hoodie_zip")
    return objs


def build_hoodie_funnel():
    reset_scene()
    p = make_pbr_material("Fabric_Primary", "#8B8A86", roughness=0.91, sheen=0.40, noise_scale=130, bump_strength=0.15)
    r = make_pbr_material("Fabric_Rib", "#767570", roughness=0.94, sheen=0.35, noise_scale=185, bump_strength=0.20)
    dk = make_pbr_material("Interior_Dark", "#4E4D49", roughness=0.95, bump_strength=0.10)
    blk = make_pbr_material("Hardware_Black", "#191918", roughness=0.36, metallic=0.68, bump_strength=0.04)
    l = make_pbr_material("Label_Woven", "#141413", roughness=0.58, bump_strength=0.04)
    objs = build_garment_shell(p, r, dk, l, torso_w=0.57, torso_d=0.21, torso_h=0.585,
                               rib_h=0.070, sleeve_len=0.52, sleeve_r_top=0.100, sleeve_r_bot=0.056,
                               neck_r=0.105, neck_h=0.122)
    # Concealed black half-zip placket seated flush against chest + tall funnel collar curve
    objs.append(add_box_part("Placket_Zip_Chest", (0.0, -0.100, 0.452), (0.016, 0.012, 0.220), blk, bevel=0.002))
    objs.append(add_box_part("Placket_Zip_Collar", (0.0, -0.088, 0.608), (0.016, 0.012, 0.118), blk, bevel=0.002, rot=(-0.18, 0, 0)))
    objs.append(add_box_part("HalfZip_Pull", (0.0, -0.098, 0.638), (0.012, 0.006, 0.024), blk, bevel=0.001))
    # Dual vertical side welt pockets matching hd_03_front.webp
    for s in (-1, 1):
        objs.append(add_box_part(f"Welt_Pocket_{s}", (s * 0.195, -0.098, 0.215), (0.028, 0.016, 0.165),
                                 r, bevel=0.004, rot=(0, 0, s * 0.10)))
    normalize_and_ground(objs, target_dims=(0.67, 0.24, 0.71), name_prefix="hoodie_funnel")
    return objs


def build_tee_vernon():
    reset_scene()
    p = make_pbr_material("Fabric_Primary", "#363634", roughness=0.93, sheen=0.28, noise_scale=165, bump_strength=0.12)
    r = make_pbr_material("Fabric_Rib", "#2B2B29", roughness=0.94, sheen=0.25, noise_scale=200, bump_strength=0.18)
    dk = make_pbr_material("Interior_Dark", "#181817", roughness=0.96, bump_strength=0.08)
    l = make_pbr_material("Label_Woven", "#111110", roughness=0.58, bump_strength=0.04)
    objs = build_garment_shell(p, r, dk, l, torso_w=0.54, torso_d=0.135, torso_h=0.68,
                               sleeve_len=0.23, sleeve_r_top=0.095, sleeve_r_bot=0.082,
                               has_hem_rib=False, has_cuff_rib=False, neck_r=0.090, neck_h=0.036,
                               sleeve_angle_deg=34, is_tee=True, voxel_size=0.0085)
    normalize_and_ground(objs, target_dims=(0.62, 0.14, 0.74), name_prefix="tee_vernon")
    return objs


def build_tee_longsleeve():
    reset_scene()
    p = make_pbr_material("Fabric_Primary", "#544033", roughness=0.93, sheen=0.28, noise_scale=160, bump_strength=0.12)
    r = make_pbr_material("Fabric_Rib", "#443429", roughness=0.95, sheen=0.26, noise_scale=200, bump_strength=0.20)
    dk = make_pbr_material("Interior_Dark", "#2A1F18", roughness=0.96, bump_strength=0.08)
    l = make_pbr_material("Label_Woven", "#EAE5DC", roughness=0.62, bump_strength=0.04)
    objs = build_garment_shell(p, r, dk, l, torso_w=0.54, torso_d=0.14, torso_h=0.69,
                               sleeve_len=0.52, sleeve_r_top=0.092, sleeve_r_bot=0.052,
                               has_hem_rib=False, has_cuff_rib=True, neck_r=0.090, neck_h=0.036,
                               sleeve_angle_deg=26, is_tee=True, voxel_size=0.0085)
    normalize_and_ground(objs, target_dims=(0.62, 0.15, 0.75), name_prefix="tee_longsleeve")
    return objs


def build_tee_pocket():
    reset_scene()
    p = make_pbr_material("Fabric_Primary", "#DFDAD0", roughness=0.92, sheen=0.26, noise_scale=165, bump_strength=0.12)
    r = make_pbr_material("Fabric_Rib", "#CEC8BC", roughness=0.94, sheen=0.24, noise_scale=200, bump_strength=0.18)
    dk = make_pbr_material("Interior_Dark", "#B5AFA3", roughness=0.96, bump_strength=0.08)
    l = make_pbr_material("Label_Woven", "#141413", roughness=0.58, bump_strength=0.04)
    objs = build_garment_shell(p, r, dk, l, torso_w=0.53, torso_d=0.135, torso_h=0.67,
                               sleeve_len=0.23, sleeve_r_top=0.094, sleeve_r_bot=0.080,
                               has_hem_rib=False, has_cuff_rib=False, neck_r=0.088, neck_h=0.036,
                               sleeve_angle_deg=34, is_tee=True, voxel_size=0.0085)
    # Flush stitched left chest pocket matching te_03_front.webp
    objs.append(add_box_part("Chest_Pocket", (0.102, -0.072, 0.452), (0.118, 0.008, 0.132), p, bevel=0.002))
    objs.append(add_box_part("Pocket_Hem", (0.102, -0.075, 0.510), (0.119, 0.006, 0.015), r, bevel=0.001))
    normalize_and_ground(objs, target_dims=(0.61, 0.14, 0.73), name_prefix="tee_pocket")
    return objs


# ---------------------------------------------------------------------------
# 2. Footwear Builders (Real Hollow Last, Curved Tongue, Strictly Tucked Lugs)
# ---------------------------------------------------------------------------
def foot_width_at(u):
    if u < 0.15:
        return 0.58 + 0.22 * math.sin((u / 0.15) * math.pi * 0.5)
    elif u < 0.42:
        return 0.72 + 0.08 * math.cos(((u - 0.15) / 0.27) * math.pi)
    elif u < 0.76:
        return 0.78 + 0.22 * math.sin(((u - 0.42) / 0.34) * math.pi * 0.75)
    else:
        return max(0.10, 0.94 * math.cos(((u - 0.76) / 0.24) * math.pi * 0.48))


def sole_pt(a, length, width, scale=1.0, z=0.0):
    u = (math.cos(a) + 1.0) * 0.5  # 0=heel(-Y), 1=toe(+Y)
    y = (u - 0.5) * length
    hw = width * 0.5 * foot_width_at(u) * scale
    x = math.copysign(1.0, math.sin(a)) * (abs(math.sin(a)) ** 0.55) * hw
    toe_lift = 0.010 * (max(0.0, (u - 0.70) / 0.30) ** 1.7)
    return Vector((x, y, z + toe_lift))


def build_shoe_core(upper_mat, sole_mat, tread_mat, lace_mat, hardware_mat, label_mat, dark_mat,
                    length=0.295, width=0.114, sole_h=0.028, collar_h=0.095,
                    lugged=False, mule=False, brass_drings=False):
    objs = []
    n_v = 40

    # Tier 1: Midsole / Foxing Band
    bm_sole = bmesh.new()
    rings_sole = []
    for k, (z, fl) in enumerate([
        (0.008 if lugged else 0.0, 1.01),
        (sole_h * 0.48, 1.03 if lugged else 1.015),
        (sole_h, 0.99),
    ]):
        rings_sole.append([sole_pt(2.0 * math.pi * j / n_v, length, width, fl, z) for j in range(n_v)])
    add_loft_rings(bm_sole, rings_sole, closed_v=True, cap_bottom=True, cap_top=True)
    sole = new_mesh_obj("Sole_Midsole", bm_sole)
    objs.append(finalize_obj(sole, sole_mat, subsurf_levels=1, bevel_width=0.002))

    # Tier 2: Strictly Bottom-Tucked Lugged Outsole (never pokes outside midsole footprint!)
    if lugged:
        for iy in range(10):
            u = 0.10 + iy * 0.088
            yy = (u - 0.5) * length
            hw = width * 0.33 * foot_width_at(u)
            toe_lift = 0.010 * (max(0.0, (u - 0.70) / 0.30) ** 1.7)
            cols = (-0.52, 0.52) if mule else (-0.58, 0.0, 0.58)
            for cx in cols:
                lw = hw * 0.58 if len(cols) == 2 else hw * 0.44
                objs.append(add_box_part(
                    f"Lug_{iy}_{cx:.2f}",
                    (cx * hw, yy, 0.004 + toe_lift),
                    (lw, 0.014, 0.009), tread_mat, bevel=0.0015
                ))

    # Tier 1: Hollow Sculpted Upper Last (toe dome closed, ankle collar open!)
    if mule:
        # Open-back suede clog vamp matching kk_03_front.webp
        bm_vamp = bmesh.new()
        n_uz = 10
        n_va = 28
        rings_m = []
        for k in range(n_uz):
            t = k / (n_uz - 1)
            # Sweeps from sole edge (u=0.22..1.0) over instep dome
            u_front = 1.0 - 0.14 * t
            u_back = 0.24 + 0.22 * t
            ring = []
            for j in range(n_va):
                s = j / (n_va - 1)
                ang = -math.pi * 0.78 + s * (math.pi * 1.56)  # wraps toe (+Y) around both sides
                u = 0.5 * (u_back + u_front) + 0.5 * (u_front - u_back) * math.cos(ang)
                y = (u - 0.5) * length
                hw = width * 0.47 * foot_width_at(u) * (1.0 - 0.52 * (t ** 1.45))
                x = math.sin(ang) * hw
                instep_h = (collar_h - sole_h) * (0.35 + 0.65 * math.sin(min(1.0, (1.0 - u) / 0.58) * math.pi * 0.5))
                toe_lift = 0.010 * (max(0.0, (u - 0.70) / 0.30) ** 1.7)
                z = sole_h - 0.002 + math.sin(t * math.pi * 0.5) * instep_h + toe_lift
                ring.append(Vector((x, y, z)))
            rings_m.append(ring)
        add_loft_rings(bm_vamp, rings_m, closed_v=False, cap_bottom=False, cap_top=True)
        vamp = new_mesh_obj("Upper_Mule", bm_vamp)
        objs.append(finalize_obj(vamp, upper_mat, subsurf_levels=1, solidify_thick=0.008, solidify_offset=-0.8))

        # Contoured dark cork/EVA heel cup footbed
        bm_fb = bmesh.new()
        rings_fb = []
        for k, (z, sc) in enumerate([(sole_h - 0.002, 0.96), (sole_h + 0.016, 0.94), (sole_h + 0.022, 0.88)]):
            ring = []
            for j in range(n_v):
                a = 2.0 * math.pi * j / n_v
                u = (math.cos(a) + 1.0) * 0.5
                y = (u - 0.5) * length
                hw = width * 0.47 * foot_width_at(u) * sc
                x = math.copysign(1.0, math.sin(a)) * (abs(math.sin(a)) ** 0.55) * hw
                # Raised rim along heel edge only
                rim_boost = 0.009 * (1.0 - min(1.0, u / 0.45)) if k == 2 else 0.0
                ring.append(Vector((x, y, z + rim_boost)))
            rings_fb.append(ring)
        add_loft_rings(bm_fb, rings_fb, closed_v=True, cap_bottom=True, cap_top=False)
        fb = new_mesh_obj("Mule_Footbed", bm_fb)
        objs.append(finalize_obj(fb, dark_mat, subsurf_levels=1, solidify_thick=0.006, solidify_offset=-0.5))
    else:
        # Closed sneaker/trail shoe with REAL hollow ankle opening!
        bm_up = bmesh.new()
        n_uz = 7
        rings_up = []
        for k in range(n_uz):
            t = k / (n_uz - 1)
            ring = []
            for j in range(n_v):
                a = 2.0 * math.pi * j / n_v
                u = (math.cos(a) + 1.0) * 0.5
                # Smooth collar envelope: higher at heel/instep, dipped slightly at ankle bone
                if u < 0.34:
                    h_u = (collar_h - sole_h) * (0.98 - 0.14 * math.sin((u / 0.34) * math.pi))
                    taper = 1.0 - 0.18 * (t ** 1.2)
                elif u < 0.62:
                    h_u = (collar_h - sole_h) * (0.90 - 0.36 * ((u - 0.34) / 0.28))
                    taper = 1.0 - 0.28 * (t ** 1.2)
                else:
                    h_u = (collar_h - sole_h) * 0.54 * max(0.18, math.cos(((u - 0.62) / 0.38) * math.pi * 0.47))
                    taper = 1.0 - 0.62 * (t ** 1.35)
                # Slightly round upper sidewalls inward
                y = (u - 0.5) * length
                if u > 0.72:
                    y -= 0.015 * t * ((u - 0.72) / 0.28)
                hw = width * 0.48 * foot_width_at(u) * taper
                x = math.copysign(1.0, math.sin(a)) * (abs(math.sin(a)) ** 0.55) * hw
                toe_lift = 0.010 * (max(0.0, (u - 0.70) / 0.30) ** 1.7)
                z = sole_h - 0.002 + math.sin(t * math.pi * 0.5) * h_u + toe_lift
                ring.append(Vector((x, y, z)))
            rings_up.append(ring)
        add_loft_rings(bm_up, rings_up, closed_v=True, cap_bottom=False, cap_top=True)
        upper = new_mesh_obj("Upper_Suede", bm_up)
        objs.append(finalize_obj(upper, upper_mat, subsurf_levels=1))

        # Hollow padded ankle collar rim + dark interior sock cavity
        collar_pts = []
        for j in range(28):
            a = 2.0 * math.pi * j / 28
            # Collar encircles heel (u=0.06..0.46)
            u = 0.26 + 0.19 * math.cos(a)
            y = (u - 0.5) * length
            hw = width * 0.34 * foot_width_at(u)
            x = math.sin(a) * hw
            z = collar_h * (0.94 - 0.08 * math.sin(a) ** 2 + 0.05 * max(0.0, -math.cos(a)))
            collar_pts.append(Vector((x, y, z)))
        # Dark recessed interior cylinder seated strictly BELOW collar rim opening
        objs.append(add_cyl_part("Collar_Interior", (0.0, -0.070, collar_h * 0.46),
                                 width * 0.27, collar_h * 0.42, dark_mat, verts=24, bevel=0.003))

        # Curved contoured low padded tongue hugging the instep smoothly
        t_pts = [
            Vector((0.0, 0.048, sole_h + 0.022)),
            Vector((0.0, 0.022, collar_h * 0.66)),
            Vector((0.0, -0.008, collar_h * 0.84)),
            Vector((0.0, -0.032, collar_h * 0.90)),
        ]
        bm_t = bmesh.new()
        rings_t = []
        for k, pc in enumerate(t_pts):
            tw = 0.027 - 0.003 * k
            ring = [
                pc + Vector((-tw, -0.004, -0.003)),
                pc + Vector((0.0, 0.004, 0.002)),
                pc + Vector((tw, -0.004, -0.003)),
            ]
            rings_t.append(ring)
        add_loft_rings(bm_t, rings_t, closed_v=False)
        tongue = new_mesh_obj("Tongue_Pad", bm_t)
        objs.append(finalize_obj(tongue, upper_mat, subsurf_levels=1, solidify_thick=0.010, bevel_width=0.002))

        # Curved leather heel tab
        objs.append(add_box_part("Heel_Tab", (0.0, -length * 0.445, collar_h * 0.78),
                                 (0.038, 0.012, 0.028), label_mat, bevel=0.004))

        # Eyelets / Brass D-Rings + Draped Crossed Flat Laces following upper slope
        for row in range(5):
            ty = -0.018 + row * 0.019
            tz = collar_h * 0.80 - row * 0.0085
            half_gap = 0.027 - row * 0.002
            for s in (-1, 1):
                if brass_drings:
                    objs.append(add_torus_part(f"DRing_{row}_{s}", (s * (half_gap + 0.005), ty, tz),
                                               0.0055, 0.0022, hardware_mat, major_seg=16, minor_seg=8,
                                               rot=(0, math.pi * 0.5, s * 0.25)))
                else:
                    objs.append(add_cyl_part(f"Eyelet_{row}_{s}", (s * (half_gap + 0.002), ty, tz),
                                             0.0042, 0.004, hardware_mat, verts=14, rot=(0, math.pi * 0.5, 0)))
            if row < 4:
                ny = ty + 0.019
                nz = tz - 0.0085
                objs.append(add_curve_tube(
                    f"Lace_A_{row}",
                    [(-half_gap, ty, tz + 0.002), (0.0, (ty + ny) * 0.5, (tz + nz) * 0.5 + 0.006), (half_gap, ny, nz + 0.002)],
                    0.0032, lace_mat, resolution=8, bevel_res=5
                ))
                objs.append(add_curve_tube(
                    f"Lace_B_{row}",
                    [(half_gap, ty, tz + 0.002), (0.0, (ty + ny) * 0.5, (tz + nz) * 0.5 + 0.008), (-half_gap, ny, nz + 0.002)],
                    0.0032, lace_mat, resolution=8, bevel_res=5
                ))

        # Flush suede toe mudguard cap strip hugging lower toe contour
        if lugged:
            bm_mg = bmesh.new()
            rings_mg = []
            for z, fl in [(sole_h - 0.001, 0.995), (sole_h + 0.015, 0.94)]:
                ring = []
                for j in range(17):
                    ang = -math.pi * 0.44 + (math.pi * 0.88) * (j / 16.0)
                    u = 0.5 + 0.5 * math.cos(ang)
                    y = (u - 0.5) * length
                    hw = width * 0.47 * foot_width_at(u) * fl
                    toe_lift = 0.010 * (max(0.0, (u - 0.70) / 0.30) ** 1.7)
                    ring.append(Vector((math.sin(ang) * hw, y, z + toe_lift)))
                rings_mg.append(ring)
            add_loft_rings(bm_mg, rings_mg, closed_v=False)
            mg = new_mesh_obj("Toe_Mudguard", bm_mg)
            objs.append(finalize_obj(mg, label_mat, subsurf_levels=1, solidify_thick=0.003))

    return objs


def build_kicks_venice():
    reset_scene()
    u = make_pbr_material("Fabric_Primary", "#1F1E1D", roughness=0.90, sheen=0.45, noise_scale=220, bump_strength=0.18)
    s = make_pbr_material("Sole_Vulc", "#141413", roughness=0.72, noise_scale=160, bump_strength=0.10)
    t = make_pbr_material("Sole_Tread", "#201F1E", roughness=0.78, bump_strength=0.14)
    l = make_pbr_material("Lace_Cotton", "#272625", roughness=0.95, bump_strength=0.18)
    h = make_pbr_material("Hardware_Black", "#1C1C1B", roughness=0.36, metallic=0.70, bump_strength=0.03)
    lbl = make_pbr_material("Label_Woven", "#151514", roughness=0.58, bump_strength=0.04)
    dk = make_pbr_material("Interior_Dark", "#0E0E0D", roughness=0.95, bump_strength=0.05)
    objs = build_shoe_core(u, s, t, l, h, lbl, dk, length=0.295, width=0.114, sole_h=0.028, collar_h=0.098, lugged=False)
    normalize_and_ground(objs, target_dims=(0.115, 0.295, 0.105), name_prefix="kicks_venice")
    return objs


def build_kicks_quarry():
    reset_scene()
    u = make_pbr_material("Fabric_Primary", "#222120", roughness=0.88, sheen=0.35, noise_scale=200, bump_strength=0.20)
    s = make_pbr_material("Sole_Vulc", "#141413", roughness=0.74, bump_strength=0.14)
    t = make_pbr_material("Sole_Tread", "#1C1B1A", roughness=0.80, bump_strength=0.18)
    l = make_pbr_material("Lace_Cotton", "#3D3A37", roughness=0.92, bump_strength=0.20)
    brass = make_pbr_material("Hardware_Brass", "#B9975B", roughness=0.28, metallic=0.93, bump_strength=0.04)
    lbl = make_pbr_material("Label_Woven", "#161514", roughness=0.92, bump_strength=0.18)
    dk = make_pbr_material("Interior_Dark", "#0E0E0D", roughness=0.95, bump_strength=0.05)
    objs = build_shoe_core(u, s, t, l, brass, lbl, dk, length=0.300, width=0.118, sole_h=0.042, collar_h=0.125,
                           lugged=True, brass_drings=True)
    # Tight compact rear webbing pull loop matching kk_02_front.webp
    objs.append(add_curve_tube(
        "Heel_Loop",
        [(0.0, -0.130, 0.088), (0.0, -0.150, 0.108), (0.0, -0.148, 0.126), (0.0, -0.128, 0.118)],
        0.005, l, resolution=12, bevel_res=6, smooth_bezier=True
    ))
    normalize_and_ground(objs, target_dims=(0.120, 0.300, 0.130), name_prefix="kicks_quarry")
    return objs


def build_kicks_mule():
    reset_scene()
    u = make_pbr_material("Fabric_Primary", "#9F9382", roughness=0.93, sheen=0.45, noise_scale=240, bump_strength=0.20)
    s = make_pbr_material("Sole_Vulc", "#3A2C22", roughness=0.76, bump_strength=0.12)
    t = make_pbr_material("Sole_Tread", "#4D3B2C", roughness=0.80, bump_strength=0.16)
    l = make_pbr_material("Lace_Cotton", "#2A2826", roughness=0.90, bump_strength=0.12)
    h = make_pbr_material("Hardware_Black", "#1A1A19", roughness=0.40, metallic=0.50, bump_strength=0.04)
    lbl = make_pbr_material("Label_Woven", "#1F1E1D", roughness=0.68, bump_strength=0.06)
    dk = make_pbr_material("Interior_Dark", "#252422", roughness=0.78, bump_strength=0.12)
    objs = build_shoe_core(u, s, t, l, h, lbl, dk, length=0.285, width=0.118, sole_h=0.026, collar_h=0.092,
                           lugged=True, mule=True)
    normalize_and_ground(objs, target_dims=(0.118, 0.285, 0.088), name_prefix="kicks_mule")
    return objs


# ---------------------------------------------------------------------------
# 3. Accessory Builders (1:1 Metric: Upright Canvas Tote, Plush Beanie, Seamless Cap)
# ---------------------------------------------------------------------------
def build_acc_tote():
    reset_scene()
    canvas = make_pbr_material("Fabric_Primary", "#DDD6C8", roughness=0.92, sheen=0.22, noise_scale=190, bump_strength=0.22)
    boot = make_pbr_material("Fabric_Rib", "#CFC7B6", roughness=0.94, sheen=0.20, noise_scale=200, bump_strength=0.24)
    dk = make_pbr_material("Interior_Dark", "#BEB6A6", roughness=0.96, bump_strength=0.16)
    brass = make_pbr_material("Hardware_Brass", "#B9975B", roughness=0.28, metallic=0.93, bump_strength=0.04)
    lbl = make_pbr_material("Label_Woven", "#141413", roughness=0.58, bump_strength=0.04)
    objs = []

    # Tier 1: Slightly tapered, softly rounded upright gusseted canvas body matching ac_01_front.webp
    bm = bmesh.new()
    rings = [
        [(-0.165, -0.065, 0.0),  (0.165, -0.065, 0.0),  (0.165, 0.065, 0.0),  (-0.165, 0.065, 0.0)],
        [(-0.172, -0.068, 0.14), (0.172, -0.068, 0.14), (0.172, 0.068, 0.14), (-0.172, 0.068, 0.14)],
        [(-0.180, -0.066, 0.34), (0.180, -0.066, 0.34), (0.180, 0.066, 0.34), (-0.180, 0.066, 0.34)],
    ]
    add_loft_rings(bm, rings, closed_v=True, cap_bottom=True, cap_top=False)
    body = new_mesh_obj("Tote_Body", bm)
    objs.append(finalize_obj(body, canvas, subsurf_levels=1, bevel_width=0.012, bevel_segs=4,
                             solidify_thick=0.009, solidify_offset=-0.8))

    # Recessed dark interior floor shadow inside tote
    objs.append(add_box_part("Tote_Interior", (0.0, 0.0, 0.08), (0.31, 0.11, 0.01), dk, bevel=0.002))

    # Tier 2: Reinforced double-layer bottom canvas boot
    objs.append(add_box_part("Tote_Boot", (0.0, 0.0, 0.036), (0.352, 0.140, 0.074), boot, bevel=0.010, segs=4))

    # Tier 2: Front slip pocket + woven black HOODOO patch
    objs.append(add_box_part("Tote_Pocket", (0.0, -0.072, 0.162), (0.146, 0.009, 0.178), canvas, bevel=0.003))
    objs.append(add_box_part("Tote_Patch", (0.0, -0.078, 0.212), (0.056, 0.004, 0.028), lbl, bevel=0.001))

    # Tier 2: Vertical webbing straps + smooth NURBS arched folded cotton handles
    for sy in (-1, 1):
        for sx in (-0.080, 0.080):
            objs.append(add_box_part(f"Strap_Vert_{sx:.2f}_{sy}", (sx, sy * 0.070, 0.210),
                                     (0.030, 0.007, 0.270), boot, bevel=0.002))
        pts = [
            Vector((-0.080, sy * 0.068, 0.335)),
            Vector((-0.072, sy * 0.062, 0.425)),
            Vector((-0.042, sy * 0.054, 0.495)),
            Vector((0.0,    sy * 0.050, 0.515)),
            Vector((0.042,  sy * 0.054, 0.495)),
            Vector((0.072,  sy * 0.062, 0.425)),
            Vector((0.080,  sy * 0.068, 0.335)),
        ]
        objs.append(add_curve_tube(f"Handle_{sy}", pts, 0.0115, canvas, resolution=20, bevel_res=10, smooth_bezier=True))

    # Tier 3: 4 Aged Brass Corner Rivets (matching ac_01_front.webp)
    for sy in (-1, 1):
        for sx in (-0.156, 0.156):
            objs.append(add_cyl_part(f"Rivet_{sx:.2f}_{sy}", (sx, sy * 0.074, 0.322),
                                     0.0065, 0.006, brass, verts=18, rot=(math.pi * 0.5, 0, 0)))

    # Height includes arched handles (~0.51m total; body ~0.36m W x 0.14m D x 0.34m H)
    normalize_and_ground(objs, target_dims=(0.38, 0.15, 0.51), name_prefix="acc_tote", preserve_aspect=True)
    return objs


def build_acc_beanie():
    reset_scene()
    knit = make_pbr_material("Fabric_Primary", "#333331", roughness=0.95, sheen=0.55, noise_scale=300, bump_strength=0.22)
    cuff_mat = make_pbr_material("Fabric_Rib", "#2C2C2A", roughness=0.96, sheen=0.55, noise_scale=300, bump_strength=0.24)
    lbl = make_pbr_material("Label_Woven", "#121211", roughness=0.58, bump_strength=0.04)
    objs = []

    # Tier 1: Smooth rounded 144-segment cosine-ribbed crown dome (zero sharp accordion!)
    bm = bmesh.new()
    n_u = 16
    n_v = 144
    rings = []
    for i in range(n_u):
        t = i / (n_u - 1)
        phi = t * (math.pi * 0.49)
        z = 0.068 + math.sin(phi) * 0.132
        base_r = math.cos(phi)
        ring = []
        for j in range(n_v):
            a = 2.0 * math.pi * j / n_v
            # Soft plush cosine rib matching ac_02_front.webp
            rib = 0.0024 * math.cos(a * 36.0) * (1.0 - 0.55 * (t ** 1.4))
            rx = (0.095 * base_r + rib)
            ry = (0.090 * base_r + rib)
            ring.append(Vector((rx * math.cos(a), ry * math.sin(a), z)))
        rings.append(ring)
    add_loft_rings(bm, rings, closed_v=True, cap_bottom=False, cap_top=True)
    crown = new_mesh_obj("Beanie_Crown", bm)
    objs.append(finalize_obj(crown, knit, subsurf_levels=0, solidify_thick=0.009, weighted_normal=False))

    # Tier 2: Thick soft rounded turned-up cuff
    bm_c = bmesh.new()
    rings_c = []
    profile = [(0.0, 1.00), (0.010, 1.06), (0.036, 1.08), (0.066, 1.075), (0.078, 1.045), (0.082, 0.99)]
    for z, rmul in profile:
        ring = []
        for j in range(n_v):
            a = 2.0 * math.pi * j / n_v
            rib = 0.0028 * math.cos(a * 36.0)
            rx = 0.096 * rmul + rib
            ry = 0.091 * rmul + rib
            ring.append(Vector((rx * math.cos(a), ry * math.sin(a), z)))
        rings_c.append(ring)
    add_loft_rings(bm_c, rings_c, closed_v=True, cap_bottom=False, cap_top=False)
    cuff = new_mesh_obj("Beanie_Cuff", bm_c)
    objs.append(finalize_obj(cuff, cuff_mat, subsurf_levels=0, solidify_thick=0.010, solidify_offset=-0.8, weighted_normal=False))

    # Tier 3: Curved woven HOODOO label conformed flush on front-right cuff surface (ac_02_front.webp)
    bm_l = bmesh.new()
    rings_l = []
    ang_c = -math.pi * 0.5 + 0.52  # front-right facing -Y
    for dz in (-0.0085, 0.0085):
        ring = []
        for k in range(7):
            u = (k / 6.0) * 2.0 - 1.0
            a = ang_c + u * 0.17
            rx = 0.096 * 1.08 + 0.0038
            ry = 0.091 * 1.08 + 0.0038
            ring.append(Vector((rx * math.cos(a), ry * math.sin(a), 0.025 + dz)))
        rings_l.append(ring)
    add_loft_rings(bm_l, rings_l, closed_v=False)
    tag = new_mesh_obj("Beanie_Label", bm_l)
    objs.append(finalize_obj(tag, lbl, subsurf_levels=0, solidify_thick=0.0022, bevel_width=0.0008))

    normalize_and_ground(objs, target_dims=(0.21, 0.20, 0.20), name_prefix="acc_beanie", preserve_aspect=True)
    return objs


def build_acc_cap():
    reset_scene()
    twill = make_pbr_material("Fabric_Primary", "#70786B", roughness=0.92, sheen=0.35, noise_scale=240, bump_strength=0.14)
    trim = make_pbr_material("Fabric_Rib", "#5D6558", roughness=0.93, noise_scale=240, bump_strength=0.16)
    brass = make_pbr_material("Hardware_Brass", "#B9975B", roughness=0.28, metallic=0.93, bump_strength=0.04)
    emblem = make_pbr_material("Emblem_Stamp", "#EAE5DC", roughness=0.82, bump_strength=0.08)
    objs = []

    RX, RY, RZ = 0.094, 0.104, 0.118

    def crown_pt(theta, phi, offset=0.0):
        """theta=0 is dead front (-Y); phi=0 is rim (Z=0), phi=pi/2 is apex (Z=RZ)."""
        r = math.cos(phi)
        x = (RX + offset) * r * math.sin(theta)
        y = -(RY + offset) * r * math.cos(theta)
        z = (RZ + offset) * math.sin(phi)
        return Vector((x, y, z))

    # Tier 1: Seamless 6-panel low-profile unstructured crown dome
    bm = bmesh.new()
    n_u = 12
    n_v = 72
    rings = []
    for i in range(n_u):
        t = i / (n_u - 1)
        phi = t * (math.pi * 0.495)
        ring = []
        for j in range(n_v):
            theta = 2.0 * math.pi * j / n_v
            # Crisp subtle 6-panel stitch seam groove every 60 deg
            seam = -0.0012 * (abs(math.sin(theta * 3.0)) < 0.08) * (1.0 - t * 0.6)
            ring.append(crown_pt(theta, phi, seam))
        rings.append(ring)
    add_loft_rings(bm, rings, closed_v=True, cap_bottom=False, cap_top=True)
    crown = new_mesh_obj("Cap_Crown", bm)
    objs.append(finalize_obj(crown, twill, subsurf_levels=1, solidify_thick=0.006, solidify_offset=-0.8))

    # Tier 1: Pre-curved Visor Brim anchored EXACTLY along lower front arc of crown (ZERO gap!)
    bm_b = bmesh.new()
    n_bu = 8
    n_bv = 25
    rings_b = []
    for i in range(n_bu):
        tb = i / (n_bu - 1)
        ring = []
        for j in range(n_bv):
            u = (j / (n_bv - 1)) * 2.0 - 1.0  # -1..+1 across brim width
            # Anchor inner arc directly onto crown rim (theta in [-62deg, +62deg])
            theta = u * math.radians(62.0)
            base = crown_pt(theta, 0.0, -0.002)
            # Extend forward smoothly with subtle side taper & natural pre-curved arch
            proj_len = 0.076 * (1.0 - 0.14 * (u * u))
            fwd_y = -proj_len * tb * (0.94 + 0.06 * math.cos(theta))
            spread_x = 0.008 * u * tb * (1.0 - 0.55 * tb)
            # Arch drops slightly down at outer edges relative to center
            drop_z = -0.015 * tb - 0.014 * (u * u) * tb
            ring.append(Vector((base.x + spread_x, base.y + fwd_y, base.z + 0.005 + drop_z)))
        rings_b.append(ring)
    add_loft_rings(bm_b, rings_b, closed_v=False)
    brim = new_mesh_obj("Cap_Brim", bm_b)
    objs.append(finalize_obj(brim, twill, subsurf_levels=1, solidify_thick=0.0055, bevel_width=0.0014))

    # Tier 3: Top covered squatchee button
    objs.append(add_cyl_part("Cap_Button", (0.0, 0.0, RZ + 0.003), 0.0095, 0.0065, trim, verts=20))

    # Tier 3: 6 Embroidered ventilation eyelets seated flush on crown
    for k in range(6):
        th = math.radians(30 + k * 60)
        ep = crown_pt(th, math.radians(40), 0.001)
        normal = Vector((math.sin(th), -math.cos(th), 0.85)).normalized()
        rot = normal.to_track_quat('Z', 'Y').to_euler()
        objs.append(add_torus_part(f"Eyelet_{k}", ep, 0.0036, 0.0014, trim, major_seg=14, minor_seg=6, rot=rot))

    # Tier 3: Surface-Projected Crosshair Monogram Emblem (exact fit on front crown arc!)
    phi_c = math.radians(29.0)
    ang_r = 0.145
    ring_pts = []
    for j in range(33):
        a = 2.0 * math.pi * j / 32.0
        th = ang_r * math.cos(a)
        ph = phi_c + ang_r * 0.92 * math.sin(a)
        ring_pts.append(crown_pt(th, ph, 0.0022))
    objs.append(add_curve_tube("Emblem_Ring", ring_pts, 0.0014, emblem, resolution=12, bevel_res=5, smooth_bezier=False))

    v_pts = [crown_pt(0.0, phi_c + (k / 8.0 * 2.0 - 1.0) * (ang_r * 1.28), 0.0022) for k in range(9)]
    h_pts = [crown_pt((k / 8.0 * 2.0 - 1.0) * (ang_r * 1.38), phi_c, 0.0022) for k in range(9)]
    objs.append(add_curve_tube("Emblem_V", v_pts, 0.0013, emblem, resolution=10, bevel_res=5, smooth_bezier=False))
    objs.append(add_curve_tube("Emblem_H", h_pts, 0.0013, emblem, resolution=10, bevel_res=5, smooth_bezier=False))

    # Tier 3: Rear fabric strap + brass slide buckle
    objs.append(add_box_part("Back_Strap", (0.0, RY - 0.001, 0.013), (0.070, 0.005, 0.017), trim, bevel=0.0015))
    objs.append(add_box_part("Back_Buckle", (0.0, RY + 0.003, 0.013), (0.020, 0.007, 0.021), brass, bevel=0.002))

    normalize_and_ground(objs, target_dims=(0.195, 0.275, 0.125), name_prefix="acc_cap", preserve_aspect=True)
    return objs


# ---------------------------------------------------------------------------
# Export & Multi-Angle QA Render
# ---------------------------------------------------------------------------
def setup_qa_studio(scene, center, radius):
    for o in list(bpy.data.objects):
        if o.type in ('CAMERA', 'LIGHT') or o.name.startswith("QA_"):
            bpy.data.objects.remove(o, do_unlink=True)

    try:
        scene.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = 16

    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.image_settings.file_format = 'PNG'

    world = bpy.data.worlds.new("QA_World")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = hex_to_rgba("#E8E5DE")
    bg.inputs['Strength'].default_value = 0.9

    bpy.ops.mesh.primitive_plane_add(size=radius * 14, location=(0, 0, -0.001))
    floor = bpy.context.active_object
    floor.name = "QA_Floor"
    floor.data.materials.append(make_pbr_material("QA_Mat_Floor", "#DFDCD3", roughness=0.92, bump_strength=0.02))

    def add_light(name, ltype, loc, target, energy, color, size=1.0):
        ld = bpy.data.lights.new(name=name, type=ltype)
        ld.energy = energy
        ld.color = color
        if hasattr(ld, 'size'):
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

    add_light("QA_Key", 'AREA', (center.x - radius * 2.2, center.y - radius * 2.5, center.z + radius * 2.2),
              center, 36 * (radius ** 2 + 0.5), (1.0, 0.96, 0.90), size=radius * 2.5)
    add_light("QA_Fill", 'AREA', (center.x + radius * 2.8, center.y - radius * 1.5, center.z + radius * 1.2),
              center, 15 * (radius ** 2 + 0.5), (0.86, 0.92, 1.0), size=radius * 3.0)
    add_light("QA_Rim", 'AREA', (center.x + radius * 0.5, center.y + radius * 2.8, center.z + radius * 2.0),
              center, 46 * (radius ** 2 + 0.5), (1.0, 1.0, 1.0), size=radius * 2.0)

    cam_d = bpy.data.cameras.new("QA_Cam")
    cam_d.lens = 58
    cam_o = bpy.data.objects.new("QA_Cam", cam_d)
    bpy.context.collection.objects.link(cam_o)
    scene.camera = cam_o
    return cam_o


def render_angles(scene, objs, slug):
    mins, maxs = world_bbox(objs)
    center = (mins + maxs) * 0.5
    radius = (maxs - mins).length * 0.5
    dist = radius * 3.45
    cam = setup_qa_studio(scene, center, radius)

    angles = [
        ("front", (0.0, -dist, center.z + radius * 0.22)),
        ("iso", (dist * 0.72, -dist * 0.72, center.z + radius * 0.56)),
        ("back", (0.0, dist, center.z + radius * 0.22)),
    ]
    for label, pos in angles:
        cam.location = pos
        cam.rotation_euler = (center - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(OUT_QA, f"{slug}_{label}.png")
        bpy.ops.render.render(write_still=True)


def run_all():
    builders = [
        ("hoodie_slab", build_hoodie_slab),
        ("hoodie_zip", build_hoodie_zip),
        ("hoodie_funnel", build_hoodie_funnel),
        ("tee_vernon", build_tee_vernon),
        ("tee_longsleeve", build_tee_longsleeve),
        ("tee_pocket", build_tee_pocket),
        ("kicks_venice", build_kicks_venice),
        ("kicks_quarry", build_kicks_quarry),
        ("kicks_mule", build_kicks_mule),
        ("acc_tote", build_acc_tote),
        ("acc_beanie", build_acc_beanie),
        ("acc_cap", build_acc_cap),
    ]
    # Render QA contact sheets for updated silhouettes
    qa_slugs = {"hoodie_slab", "hoodie_zip", "hoodie_funnel", "kicks_venice", "kicks_quarry", "kicks_mule"}
    for slug, fn in builders:
        objs = fn()
        scene = bpy.context.scene
        blend_path = os.path.join(OUT_BLEND, f"{slug}.blend")
        glb_path = os.path.join(OUT_GLB, f"{slug}.glb")
        bpy.ops.wm.save_as_mainfile(filepath=blend_path)
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:
            o.select_set(True)
        bpy.ops.export_scene.gltf(
            filepath=glb_path,
            export_format='GLB',
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_materials='EXPORT',
        )
        kb = os.path.getsize(glb_path) / 1024.0
        print(f"[EXPORT] {glb_path} ({kb:.1f} KB)")
        if slug in qa_slugs:
            render_angles(scene, objs, slug)


if __name__ == "__main__":
    run_all()

"""Build and render the first Fly Producer visual-environment milestone.

This scene is deliberately static.  It establishes the studio, lighting,
camera, synth and computer before character animation or neural-data binding.

Run with Blender, not the system Python:
  Blender -b blender/projects/fly_studio_master.blend \
    --python scripts/blender/build_visual_environment.py
"""

from __future__ import annotations

import json
import math
import random
import struct
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector


ROOT = Path(__file__).resolve().parents[2]
MODEL_DIR = ROOT / "ui" / "vendor" / "neuromechfly"
MODEL_PATH = MODEL_DIR / "model.json"
OUTPUT_BLEND = ROOT / "blender" / "projects" / "fly_studio_environment_v05.blend"
OUTPUT_RENDER = ROOT / "blender" / "renders" / "environment_hero_v05.png"

COL_ENV = "10_ENVIRONMENT"
COL_INST = "20_INSTRUMENTS"
COL_FLY = "30_FLY_RIG"
COL_NEURAL = "40_NEURAL_VIS"
COL_LIGHT = "50_LIGHTS"
COL_CAMERA = "60_CAMERAS"


def collection(name: str):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
    if col.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(col)
    return col


def move_to(obj, name: str):
    target = collection(name)
    for owner in tuple(obj.users_collection):
        owner.objects.unlink(obj)
    target.objects.link(obj)
    return obj


def clean_scene():
    for obj in tuple(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials,
                       bpy.data.cameras, bpy.data.lights):
        for datablock in tuple(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def set_input(node, name: str, value):
    socket = node.inputs.get(name)
    if socket is not None:
        socket.default_value = value


def material(name: str, color, *, metallic=0.0, roughness=0.42,
             emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color[:3], alpha)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    set_input(bsdf, "Base Color", (*color[:3], 1.0))
    set_input(bsdf, "Metallic", metallic)
    set_input(bsdf, "Roughness", roughness)
    set_input(bsdf, "Alpha", alpha)
    if emission is not None:
        set_input(bsdf, "Emission Color", (*emission[:3], 1.0))
        set_input(bsdf, "Emission", (*emission[:3], 1.0))
        set_input(bsdf, "Emission Strength", emission_strength)
    if alpha < 1.0:
        try:
            mat.surface_render_method = "DITHERED"
        except (AttributeError, TypeError):
            try:
                mat.blend_method = "BLEND"
            except AttributeError:
                pass
        mat.use_transparency_overlap = False
    return mat


def assign(obj, mat):
    if hasattr(obj.data, "materials"):
        obj.data.materials.append(mat)
    return obj


def cube(name, location, dimensions, mat, *, bevel=0.04, rotation=(0, 0, 0),
         col=COL_ENV):
    bpy.ops.mesh.primitive_cube_add(location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new("Soft industrial edges", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    assign(obj, mat)
    return move_to(obj, col)


def cylinder(name, location, radius, depth, mat, *, vertices=64,
             rotation=(0, 0, 0), col=COL_ENV, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth,
        location=location, rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = name
    if bevel:
        mod = obj.modifiers.new("Edge radius", "BEVEL")
        mod.width = bevel
        mod.segments = 3
    assign(obj, mat)
    return move_to(obj, col)


def sphere(name, location, radius, mat, *, segments=32, rings=16,
           col=COL_NEURAL):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=radius, location=location
    )
    obj = bpy.context.object
    obj.name = name
    for poly in obj.data.polygons:
        poly.use_smooth = True
    assign(obj, mat)
    return move_to(obj, col)


def tube(name, points, radius, mat, *, col=COL_NEURAL, cyclic=False):
    curve_data = bpy.data.curves.new(name, "CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 2
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 3
    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, coordinate in zip(spline.bezier_points, points):
        point.co = coordinate
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve_data)
    collection(col).objects.link(obj)
    assign(obj, mat)
    return obj


def torus(name, location, major_radius, minor_radius, mat, *,
          rotation=(0, 0, 0), col=COL_NEURAL):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_radius, minor_radius=minor_radius,
        major_segments=72, minor_segments=10,
        location=location, rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = name
    assign(obj, mat)
    return move_to(obj, col)


def text_object(name, body, location, size, mat, *, rotation=(0, 0, 0),
                align="CENTER", col=COL_ENV, extrude=0.008):
    data = bpy.data.curves.new(name, "FONT")
    data.body = body
    data.align_x = align
    data.align_y = "CENTER"
    data.size = size
    data.extrude = extrude
    data.bevel_depth = 0.002
    obj = bpy.data.objects.new(name, data)
    obj.location = location
    obj.rotation_euler = rotation
    collection(col).objects.link(obj)
    assign(obj, mat)
    return obj


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def area_light(name, location, target, energy, color, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.color = color
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name, data)
    obj.location = location
    collection(COL_LIGHT).objects.link(obj)
    look_at(obj, target)
    return obj


def point_light(name, location, energy, color, radius=0.25):
    data = bpy.data.lights.new(name, "POINT")
    data.energy = energy
    data.color = color
    data.shadow_soft_size = radius
    obj = bpy.data.objects.new(name, data)
    obj.location = location
    collection(COL_LIGHT).objects.link(obj)
    return obj


def build_materials():
    return {
        "floor": material("Floor / polished graphite", (0.018, 0.027, 0.040), metallic=0.68, roughness=0.25),
        "wall": material("Wall / midnight acoustic", (0.014, 0.024, 0.040), metallic=0.1, roughness=0.58),
        "rug": material("Room / charcoal woven rug", (0.045, 0.054, 0.058), roughness=0.86),
        "wood": material("Room / smoked oak", (0.075, 0.046, 0.028), roughness=0.62),
        "window": material("Room / night window", (0.012, 0.045, 0.075), metallic=0.18, roughness=0.22,
                           emission=(0.02, 0.12, 0.20), emission_strength=0.22),
        "black": material("Instrument / satin black", (0.012, 0.016, 0.022), metallic=0.55, roughness=0.28),
        "metal": material("Structure / gunmetal", (0.075, 0.095, 0.115), metallic=0.88, roughness=0.21),
        "white": material("Keys / warm ivory", (0.82, 0.84, 0.80), roughness=0.31),
        "glass": material("Screens / deep glass", (0.006, 0.025, 0.038), metallic=0.2, roughness=0.13),
        "cyan": material("Signal / cyan", (0.01, 0.28, 0.38), roughness=0.22,
                         emission=(0.00, 0.78, 1.00), emission_strength=7.5),
        "cyan_soft": material("Signal / cyan soft", (0.015, 0.12, 0.17), roughness=0.28,
                              emission=(0.00, 0.42, 0.62), emission_strength=2.2),
        "amber": material("Signal / amber", (0.46, 0.18, 0.025), roughness=0.27,
                          emission=(1.00, 0.24, 0.025), emission_strength=6.0),
        "magenta": material("Signal / magenta", (0.28, 0.015, 0.13), roughness=0.25,
                            emission=(1.0, 0.02, 0.34), emission_strength=5.2),
        "body": material("Fly / amber carapace", (0.28, 0.095, 0.018), metallic=0.18, roughness=0.32),
        "leg": material("Fly / warm limb", (0.38, 0.16, 0.035), metallic=0.1, roughness=0.4),
        "eye": material("Fly / compound eyes", (0.15, 0.003, 0.009), metallic=0.18, roughness=0.17,
                        emission=(0.55, 0.005, 0.01), emission_strength=0.6),
        "wing": material("Fly / wings", (0.42, 0.58, 0.66), metallic=0.05, roughness=0.16,
                         emission=(0.06, 0.22, 0.30), emission_strength=0.3, alpha=0.38),
    }


def build_room(m):
    # Open-front studio shell. The fly faces +X toward the keyboard: the back
    # wall sits behind it at -X, the right wall at -Y, and +X stays open for the
    # main recording camera.
    cube("Studio floor", (0.0, 0.0, -0.16), (13.0, 11.0, 0.28), m["floor"], bevel=0.02)
    cube("Wall behind fly", (-5.0, 0.0, 2.65), (0.24, 10.8, 5.6), m["wall"], bevel=0.05)
    cube("Fly right wall", (0.0, -5.25, 2.65), (10.2, 0.24, 5.6), m["wall"], bevel=0.05)

    # A few broad architectural cues make the stage read as a real studio room
    # without competing with the fly. No small props or decorative UI motifs.
    cube("Studio rug", (0.38, 0.10, -0.002), (4.9, 5.25, 0.026), m["rug"], bevel=0.055)
    cube("Rear baseboard", (-4.82, 0.0, 0.16), (0.10, 10.2, 0.28), m["wood"], bevel=0.025)
    cube("Right baseboard", (0.0, -5.08, 0.16), (9.6, 0.10, 0.28), m["wood"], bevel=0.025)

    # One dark window on the side wall gives the background depth and location.
    cube("Studio window glass", (-1.25, -5.10, 2.92), (2.75, 0.035, 1.52), m["window"], bevel=0.025)
    for x in (-2.70, 0.20):
        cube(f"Studio window vertical frame {x:+.2f}", (x, -5.06, 2.92),
             (0.14, 0.08, 1.76), m["wood"], bevel=0.018)
    for z in (2.08, 3.76):
        cube(f"Studio window horizontal frame {z:.2f}", (-1.25, -5.06, z),
             (3.04, 0.08, 0.14), m["wood"], bevel=0.018)
    cube("Studio window divider", (-1.25, -5.04, 2.92), (0.08, 0.09, 1.58),
         m["wood"], bevel=0.015)

    # Five broad panels give depth but keep attention on fly + keyboard.
    for i in range(5):
        y = -3.75 + i * 1.55
        panel_mat = m["metal"] if i in (1, 3) else m["wall"]
        cube(f"Rear acoustic panel {i:02d}", (-4.84, y, 2.65),
             (0.14, 1.06, 4.35), panel_mat, bevel=0.055)


def build_keyboard(m):
    # A readable hero synth: physical keys plus a luminous control surface.
    cube("Synth chassis", (1.20, 0.0, 0.235), (1.18, 3.72, 0.28), m["black"],
         bevel=0.10, col=COL_INST)
    cube("Synth rear control deck", (1.56, 0.0, 0.405), (0.40, 3.50, 0.10), m["metal"],
         bevel=0.04, col=COL_INST)

    white_count = 25
    spacing = 3.34 / white_count
    for i in range(white_count):
        y = -1.60 + (i + 0.5) * spacing
        cube(f"White key {i + 1:02d}", (1.03, y, 0.405), (0.72, spacing - 0.012, 0.065),
             m["white"], bevel=0.012, col=COL_INST)

    # Black-key grouping follows the familiar 2/3 pattern; visual accuracy is
    # enough here because MIDI mapping is a later, independent layer.
    pattern = {0, 1, 3, 4, 5}
    for i in range(white_count - 1):
        if i % 7 in pattern:
            y = -1.60 + (i + 1) * spacing
            cube(f"Black key {i + 1:02d}", (1.18, y, 0.465), (0.43, spacing * 0.54, 0.11),
                 m["black"], bevel=0.013, col=COL_INST)

    # Controls and a small waveform strip make the object read as a synth, not
    # a generic piano prop.
    cube("Synth display", (1.765, -0.72, 0.472), (0.025, 0.82, 0.18), m["glass"],
         bevel=0.018, rotation=(0, 0, 0), col=COL_INST)
    for i, height in enumerate((0.05, 0.10, 0.15, 0.09, 0.18, 0.12, 0.07, 0.14)):
        cube(f"Synth waveform {i:02d}", (1.781, -1.02 + i * 0.085, 0.45),
             (0.012, 0.045, height), m["cyan"], bevel=0.008, col=COL_INST)
    for i in range(9):
        cylinder(f"Synth control {i:02d}", (1.68, 0.08 + i * 0.18, 0.50),
                 0.052, 0.07, m["amber"] if i in (2, 6) else m["metal"],
                 rotation=(0, math.pi / 2, 0), col=COL_INST, bevel=0.008)

    # Low stand: the neutral fly forelegs can visibly meet the key bed.
    for y in (-1.42, 1.42):
        cube(f"Synth stand upright {y:+.2f}", (1.28, y, 0.04), (0.09, 0.09, 0.40),
             m["metal"], bevel=0.025, rotation=(0, 0.12, 0), col=COL_INST)


def transformed(center, rotation_z, local):
    rotation = Matrix.Rotation(rotation_z, 4, "Z")
    return Vector(center) + rotation @ Vector(local)


def build_computer(m):
    angle = math.radians(43)
    desk_center = (1.95, -2.45, 0.72)
    cube("Computer desk", desk_center, (1.25, 1.75, 0.10), m["metal"],
         bevel=0.055, rotation=(0, 0, angle), col=COL_INST)
    for local_y in (-0.65, 0.65):
        p = transformed(desk_center, angle, (0, local_y, -0.40))
        cylinder(f"Desk leg {local_y:+.2f}", p, 0.055, 0.78, m["metal"],
                 col=COL_INST, bevel=0.015)

    center = Vector((2.03, -2.39, 1.47))
    cube("Neural workstation monitor", center, (0.15, 1.55, 0.94), m["black"],
         bevel=0.075, rotation=(0, 0, angle), col=COL_INST)
    screen_center = transformed(center, angle, (-0.085, 0, 0))
    cube("Neural workstation screen", screen_center, (0.025, 1.38, 0.77), m["glass"],
         bevel=0.035, rotation=(0, 0, angle), col=COL_INST)

    # Screen content sits just above the glass and faces the camera.  Bars and
    # nodes communicate live analysis without pretending to be real data yet.
    front_offset = -0.103
    for i, h in enumerate((0.14, 0.26, 0.36, 0.19, 0.43, 0.30, 0.50, 0.22, 0.35)):
        local_y = -0.54 + i * 0.135
        p = transformed(center, angle, (front_offset, local_y, -0.24 + h / 2))
        cube(f"Monitor activity bar {i:02d}", p, (0.012, 0.055, h),
             m["cyan"] if i < 6 else m["magenta"], bevel=0.009,
             rotation=(0, 0, angle), col=COL_NEURAL)
    for i in range(4):
        p = transformed(center, angle, (front_offset - 0.002, -0.48 + i * 0.31, 0.29))
        cube(f"Monitor status line {i:02d}", p, (0.012, 0.22, 0.025),
             m["amber"] if i == 3 else m["cyan_soft"], bevel=0.007,
             rotation=(0, 0, angle), col=COL_NEURAL)

    # Minimal tower with a visible signal core.
    tower_center = transformed(desk_center, angle, (0.15, 0.60, 0.30))
    cube("Workstation tower", tower_center, (0.42, 0.55, 0.72), m["black"],
         bevel=0.065, rotation=(0, 0, angle), col=COL_INST)
    ring_center = transformed(tower_center, angle, (-0.23, 0, 0.08))
    torus("Workstation signal ring", ring_center, 0.13, 0.018, m["cyan"],
          rotation=(math.pi / 2, angle, 0), col=COL_INST)


def build_speakers(m):
    for side in (-1, 1):
        y = side * 2.58
        cube(f"Studio monitor {side:+d}", (0.15, y, 1.02), (0.68, 0.58, 1.28),
             m["black"], bevel=0.09, rotation=(0, 0, -side * 0.14), col=COL_INST)
        for z, radius in ((0.86, 0.17), (1.25, 0.105)):
            cylinder(f"Speaker cone {side:+d} {z:.2f}", (0.523, y - side * 0.08, z),
                     radius, 0.045, m["metal"], vertices=48,
                     rotation=(0, math.pi / 2, 0), col=COL_INST, bevel=0.012)
            cylinder(f"Speaker glow {side:+d} {z:.2f}", (0.551, y - side * 0.08, z),
                     radius * 0.36, 0.026, m["amber"], vertices=40,
                     rotation=(0, math.pi / 2, 0), col=COL_INST)


def build_neural_wall(m):
    # This is explicitly a visual motif for the environment milestone.  Live
    # neurons will replace its values only in the later data-binding milestone.
    screen_x = 4.77
    cube("Neural wall glass", (screen_x, 0.42, 2.78), (0.10, 5.45, 2.78), m["glass"],
         bevel=0.08, col=COL_NEURAL)
    torus("Neural wall outer ring", (screen_x - 0.07, 0.46, 2.85), 0.96, 0.025,
          m["cyan_soft"], rotation=(0, math.pi / 2, 0))
    torus("Neural wall focus ring", (screen_x - 0.09, 0.46, 2.85), 0.61, 0.018,
          m["amber"], rotation=(0, math.pi / 2, 0))

    random.seed(8042)
    nodes = []
    for i in range(22):
        angle = random.uniform(0, math.tau)
        radius = random.uniform(0.18, 0.86)
        y = 0.46 + math.cos(angle) * radius
        z = 2.85 + math.sin(angle) * radius
        p = (screen_x - 0.14, y, z)
        nodes.append(p)
        node_mat = m["amber"] if i in (0, 7, 15) else m["cyan"]
        sphere(f"Neural wall node {i:02d}", p, 0.038 if i % 4 else 0.06,
               node_mat, segments=20, rings=10)

    edges = set()
    for i, p in enumerate(nodes):
        distances = sorted(
            ((Vector(p) - Vector(q)).length, j) for j, q in enumerate(nodes) if j != i
        )
        for _, j in distances[:2]:
            edge = tuple(sorted((i, j)))
            if edge in edges:
                continue
            edges.add(edge)
            tube(f"Neural wall edge {edge[0]:02d}-{edge[1]:02d}",
                 [nodes[edge[0]], nodes[edge[1]]], 0.008,
                 m["cyan_soft"] if len(edges) % 5 else m["magenta"])

    # Audio meter makes the science/music relationship obvious in one frame.
    heights = (0.30, 0.68, 1.02, 0.56, 1.36, 0.88, 1.62, 1.18, 0.72, 1.29, 0.46)
    for i, h in enumerate(heights):
        y = -1.95 + i * 0.23
        cube(f"Wall spectrum {i:02d}", (screen_x - 0.12, y, 1.75 + h / 2),
             (0.025, 0.105, h), m["cyan"] if i < 7 else m["magenta"],
             bevel=0.025, col=COL_NEURAL)

    text_object("Lab title", "NEURAL PERFORMANCE LAB", (4.68, -2.20, 4.46), 0.29,
                m["cyan"], rotation=(math.pi / 2, 0, math.pi / 2), align="LEFT",
                col=COL_NEURAL, extrude=0.012)
    text_object("Lab subtitle", "BIO-SIGNAL  /  SYNTHESIS", (4.66, -2.18, 4.10), 0.13,
                m["amber"], rotation=(math.pi / 2, 0, math.pi / 2), align="LEFT",
                col=COL_NEURAL, extrude=0.006)


def axis_angle(axis, angle):
    return Matrix.Rotation(angle, 4, Vector(axis))


def rest_matrix(config):
    pos = Vector(config["pos"])
    quat = Quaternion(config["quat"])
    return Matrix.Translation(pos) @ quat.to_matrix().to_4x4()


def segment_matrices(model):
    dofs = {}
    for item in model["dofs"]:
        key = (item["parent"], item["child"])
        dofs.setdefault(key, []).append(item)

    transforms = {model["root"]: rest_matrix(model["rest"][model["root"]])}
    for parent, child in model["joints"]:
        joint = Matrix.Identity(4)
        for item in dofs.get((parent, child), []):
            degrees = model["neutralDeg"].get(item["name"], 0.0)
            axis = item["axis"] if isinstance(item["axis"], list) else model["axisVector"][item["axis"]]
            joint = joint @ axis_angle(axis, math.radians(degrees))
        transforms[child] = transforms[parent] @ rest_matrix(model["rest"][child]) @ joint
    return transforms


def read_binary_stl(path: Path, scale: float, mirror: bool):
    data = path.read_bytes()
    if len(data) < 84:
        raise ValueError(f"Invalid STL: {path}")
    triangle_count = struct.unpack_from("<I", data, 80)[0]
    expected = 84 + triangle_count * 50
    if expected > len(data):
        raise ValueError(f"Only binary STL is supported: {path}")
    vertices = []
    vertex_index = {}
    faces = []
    for i in range(triangle_count):
        values = struct.unpack_from("<12fH", data, 84 + i * 50)
        triangle = []
        for j in range(3):
            x, y, z = values[3 + j * 3: 6 + j * 3]
            vertex = (x * scale, (-y if mirror else y) * scale, z * scale)
            # Binary STL repeats vertices per triangle.  Welding identical
            # coordinates lets Blender calculate continuous, smooth normals
            # instead of exposing the source triangulation in the render.
            key = tuple(round(value, 7) for value in vertex)
            index = vertex_index.get(key)
            if index is None:
                index = len(vertices)
                vertex_index[key] = index
                vertices.append(vertex)
            triangle.append(index)
        faces.append(tuple(reversed(triangle)) if mirror else tuple(triangle))
    return vertices, faces


def fly_material(segment, m):
    if "eye" in segment:
        return m["eye"]
    if "wing" in segment:
        return m["wing"]
    if any(token in segment for token in ("coxa", "femur", "tibia", "tarsus")):
        return m["leg"]
    return m["body"]


def import_fly(m):
    model = json.loads(MODEL_PATH.read_text())
    transforms = segment_matrices(model)
    master = bpy.data.objects.new("FLY_MASTER / static composition pose", None)
    collection(COL_FLY).objects.link(master)
    master.matrix_world = Matrix.Translation(Vector((-0.36, 0.0, 0.07))) @ Matrix.Scale(0.90, 4)
    master["stage"] = "environment-reference-only"
    master["animation_status"] = "not-yet-rigged"

    objects = {}
    for segment in model["segments"]:
        spec = model["meshes"][segment]
        vertices, faces = read_binary_stl(
            MODEL_DIR / "meshes" / spec["file"], model["meshScale"], spec["mirror"]
        )
        mesh = bpy.data.meshes.new(f"{segment} mesh")
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(f"fly.{segment}", mesh)
        collection(COL_FLY).objects.link(obj)
        objects[segment] = obj
        assign(obj, fly_material(segment, m))
        for poly in mesh.polygons:
            poly.use_smooth = True

    # Preserve the real kinematic tree instead of flattening every mesh under
    # the master.  Local matrices already contain the neutral joint angles;
    # animation can now rotate any segment and its descendants follow.
    parent_by_child = {child: parent for parent, child in model["joints"]}
    for segment in model["segments"]:
        obj = objects[segment]
        if segment == model["root"]:
            obj.parent = master
            obj.matrix_parent_inverse = Matrix.Identity(4)
            obj.matrix_basis = transforms[segment]
        else:
            parent = parent_by_child[segment]
            obj.parent = objects[parent]
            obj.matrix_parent_inverse = Matrix.Identity(4)
            obj.matrix_basis = transforms[parent].inverted() @ transforms[segment]

    return master


def build_lighting(m):
    area_light("Warm character key", (-2.9, -3.8, 4.6), (0.0, 0.0, 1.05),
               1180, (1.0, 0.32, 0.12), 3.2)
    area_light("Cool laboratory fill", (2.8, 3.4, 3.8), (0.2, 0.0, 1.1),
               980, (0.03, 0.48, 1.0), 3.0)
    area_light("Top silhouette", (-0.2, 0.5, 5.0), (-0.1, 0.0, 0.9),
               1300, (0.38, 0.66, 1.0), 2.4)
    area_light("Keyboard softbox", (0.8, -2.2, 2.8), (1.05, 0.0, 0.32),
               650, (1.0, 0.66, 0.33), 2.0)
    point_light("Monitor cyan spill", (0.35, -2.68, 1.55), 180, (0.00, 0.62, 1.0), 0.35)
    point_light("Rear magenta accent", (-4.0, 1.55, 2.4), 260, (1.0, 0.01, 0.22), 0.55)


def configure_camera():
    def make(name, location, target, lens, fstop=5.0):
        data = bpy.data.cameras.new(name)
        data.lens = lens
        data.sensor_width = 36
        data.dof.use_dof = True
        data.dof.focus_distance = (Vector(target) - Vector(location)).length
        data.dof.aperture_fstop = fstop
        obj = bpy.data.objects.new(name, data)
        obj.location = location
        collection(COL_CAMERA).objects.link(obj)
        look_at(obj, target)
        return obj

    hero = make("CAM_HERO_WIDE", (6.60, 4.70, 3.40), (0.35, 0.0, 0.95), 50)
    # Keep close cameras inside the monitor line so neither speaker becomes a
    # foreground wall. These angles frame the playing legs and keys directly.
    make("CAM_KEYS_CLOSE", (3.55, -0.82, 1.34), (0.83, -0.02, 0.49), 62, 4.8)
    make("CAM_FLY_FRONT", (4.55, 0.02, 2.18), (0.18, 0.0, 0.84), 58, 5.6)
    make("CAM_TOP_SCIENCE", (-0.35, -0.55, 7.4), (0.55, 0.0, 0.30), 56, 6.3)
    bpy.context.scene.camera = hero
    return hero


def configure_render():
    scene = bpy.context.scene
    scene.name = "Fly Studio / Environment v01"
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    try:
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.image_settings.color_depth = "8"
    except TypeError:
        pass
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.filepath = str(OUTPUT_RENDER)
    scene.render.image_settings.compression = 15
    scene.render.use_file_extension = True

    try:
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.use_high_quality_normals = True
    except (AttributeError, TypeError):
        pass
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except (TypeError, ValueError):
        pass

    world = scene.world or bpy.data.worlds.new("Fly Studio World")
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.0015, 0.004, 0.012, 1.0)
    background.inputs["Strength"].default_value = 0.07

    # Blender 5.2 moved compositor trees away from ``Scene.node_tree``.  Keep
    # this file forward/backward compatible; emission plus practical lights
    # already provide the intended screen glow in the 5.2 render.
    if hasattr(scene, "node_tree"):
        scene.use_nodes = True
        nodes = scene.node_tree.nodes
        links = scene.node_tree.links
        nodes.clear()
        render_layers = nodes.new("CompositorNodeRLayers")
        glare = nodes.new("CompositorNodeGlare")
        glare.glare_type = "FOG_GLOW"
        glare.quality = "HIGH"
        glare.threshold = 1.0
        glare.size = 6
        glare.mix = -0.82
        composite = nodes.new("CompositorNodeComposite")
        links.new(render_layers.outputs["Image"], glare.inputs["Image"])
        links.new(glare.outputs["Image"], composite.inputs["Image"])

    scene["visual_milestone"] = "environment-v05-open-front-room"
    scene["animation_bound"] = False
    scene["neural_data_bound"] = False
    scene["hero_render"] = str(OUTPUT_RENDER)


def main():
    OUTPUT_RENDER.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
    clean_scene()
    m = build_materials()
    build_room(m)
    build_keyboard(m)
    build_speakers(m)
    import_fly(m)
    build_lighting(m)
    configure_camera()
    configure_render()
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND), compress=True)
    bpy.ops.render.render(write_still=True)
    print(f"VISUAL_ENVIRONMENT_BLEND={OUTPUT_BLEND}")
    print(f"VISUAL_ENVIRONMENT_RENDER={OUTPUT_RENDER}")


if __name__ == "__main__":
    main()

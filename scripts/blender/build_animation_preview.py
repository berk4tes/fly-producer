"""Bind the IK pose cache to the Blender fly hierarchy.

The default run saves the animated .blend and one poster frame. Add
``-- --video`` to render the 12.5 second silent PNG sequence.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector


ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = ROOT / "ui" / "vendor" / "neuromechfly" / "model.json"
POSE_PATH = ROOT / "blender" / "cache" / "piano_animation_v02.json"
OUTPUT_BLEND = ROOT / "blender" / "projects" / "fly_studio_animation_v02.blend"
OUTPUT_POSTER = ROOT / "blender" / "renders" / "piano_animation_v02_poster.png"
OUTPUT_VIDEO = ROOT / "blender" / "renders" / "piano_animation_v02.mp4"
FRAME_DIR = ROOT / "blender" / "cache" / "piano_animation_v02_frames"


def axis_rotation(axis, angle):
    return Matrix.Rotation(angle, 4, Vector(axis))


def dofs_by_child(model):
    result = {}
    for dof in model["dofs"]:
        axis = dof["axis"] if isinstance(dof["axis"], list) else model["axisVector"][dof["axis"]]
        result.setdefault(dof["child"], []).append((dof["name"], axis))
    return result


def key_name(index):
    return f"White key {index:02d}"


def event_key_name(value):
    """v01/v02 caches used numeric white-key ids; neural caches name the real object."""
    return value if isinstance(value, str) else key_name(value)


def set_constant_keyframes(obj, data_path):
    # Every frame is sampled by the tested IK driver. Linear interpolation keeps
    # Blender from adding a second easing curve between already-eased samples.
    action = getattr(getattr(obj, "animation_data", None), "action", None)
    if action is None or not hasattr(action, "fcurves"):
        return
    for curve in action.fcurves:
        if curve.data_path == data_path:
            for point in curve.keyframe_points:
                point.interpolation = "LINEAR"


def set_linear_animation(data):
    action = getattr(getattr(data, "animation_data", None), "action", None)
    if action is None or not hasattr(action, "fcurves"):
        return
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            point.interpolation = "LINEAR"


def mix_color(base, accent, amount):
    return tuple(base[i] + (accent[i] - base[i]) * amount for i in range(3))


def configure_preview(scene, pose_data):
    FRAME_DIR.mkdir(parents=True, exist_ok=True)
    scene.frame_start = 1
    scene.frame_end = len(pose_data["frames"])
    scene.render.fps = pose_data["fps"]
    scene.render.fps_base = 1.0
    scene.render.resolution_x = 480
    scene.render.resolution_y = 270
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.filepath = str(FRAME_DIR / "frame_")
    if hasattr(scene, "eevee"):
        scene.eevee.taa_render_samples = 16
    neural_bound = bool(pose_data.get("sourceTake"))
    scene["animation_milestone"] = "neural-take-piano-motion-v01" if neural_bound else "human-authored-piano-motion-v02"
    scene["animation_method"] = pose_data["method"]
    scene["animation_maximum_ik_error_mm"] = pose_data["maximumIkError"]
    scene["neural_data_bound"] = neural_bound
    if neural_bound:
        scene["neural_source_take"] = pose_data["sourceTake"]
        scene["neural_condition"] = pose_data["condition"]
        scene["neural_style"] = pose_data["style"]
        scene["neural_seed"] = pose_data["seed"]

    # The bootstrap source file was authored from a scripting console. Generated
    # review files should open as a normal scene for a first-time Blender user.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "CONSOLE":
                area.type = "VIEW_3D"


def configure_camera_cuts(scene):
    """Keep one stable recording view; alternate cameras remain manual options."""
    cameras = {
        "hero": bpy.data.objects.get("CAM_HERO_WIDE"),
        "keys": bpy.data.objects.get("CAM_KEYS_CLOSE"),
        "front": bpy.data.objects.get("CAM_FLY_FRONT"),
        "top": bpy.data.objects.get("CAM_TOP_SCIENCE"),
    }
    missing = [name for name, camera in cameras.items() if camera is None]
    if missing:
        raise RuntimeError(f"Missing recording cameras: {', '.join(missing)}")

    for marker in list(scene.timeline_markers):
        scene.timeline_markers.remove(marker)

    cuts = ((1, "SHOT 01 / stable hero", "hero"),)
    for frame, label, camera_name in cuts:
        marker = scene.timeline_markers.new(label, frame=frame)
        marker.camera = cameras[camera_name]

    scene.camera = cameras["hero"]
    scene["camera_cut_plan"] = "stable hero; alternate cameras are manual"


def apply_animation(model, pose_data):
    master = bpy.data.objects.get("FLY_MASTER / static composition pose")
    if master is None:
        raise RuntimeError("Fly master is missing; rebuild the v03 environment first")
    head = bpy.data.objects.get("fly.c_head")
    if head is None or head.parent is None or head.parent.name != "fly.c_thorax":
        raise RuntimeError("The scene does not contain the hierarchical fly rig; rebuild v03")

    master.name = "FLY_MASTER / neural take" if pose_data.get("sourceTake") else "FLY_MASTER / animated piano proof"
    master.rotation_mode = "XYZ"
    neutral = {name: math.radians(value) for name, value in model["neutralDeg"].items()}
    children = dofs_by_child(model)
    animated_segments = [segment for segment in model["segments"] if segment in children]

    event_keys = sorted({event_key_name(entry["key"]) for entry in pose_data["events"]})
    missing_keys = [name for name in event_keys if name not in bpy.data.objects]
    if missing_keys:
        raise RuntimeError(f"Animation references missing key objects: {', '.join(missing_keys)}")
    key_objects = {name: bpy.data.objects[name] for name in event_keys}
    key_z = {name: obj.location.z for name, obj in key_objects.items()}
    key_accent = (0.60, 0.80, 0.86)  # one restrained ice-blue contact signal
    key_materials = {}
    for name, obj in key_objects.items():
        source = obj.data.materials[0]
        reactive = source.copy()
        reactive.name = f"Key reaction / {name}"
        obj.data.materials[0] = reactive
        bsdf = reactive.node_tree.nodes.get("Principled BSDF")
        key_materials[name] = {
            "material": reactive,
            "base": tuple(bsdf.inputs["Base Color"].default_value[:3]),
            "accent": key_accent,
            "base_socket": bsdf.inputs["Base Color"],
            "emission_socket": bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission"),
            "strength_socket": bsdf.inputs.get("Emission Strength"),
        }
    speaker_parts = [obj for obj in bpy.data.objects if obj.name.startswith(("Speaker cone", "Speaker glow"))]
    speaker_scale = {obj.name: obj.scale.copy() for obj in speaker_parts}

    for sample in pose_data["frames"]:
        frame = sample["frame"]
        master.location = sample["master"]["location"]
        master.rotation_euler = sample["master"]["euler"]
        master.keyframe_insert("location", frame=frame)
        master.keyframe_insert("rotation_euler", frame=frame)

        pose = sample["pose"]
        for segment in animated_segments:
            obj = bpy.data.objects[f"fly.{segment}"]
            rest_quat = Quaternion(model["rest"][segment]["quat"])
            rotation = rest_quat.to_matrix().to_4x4()
            for name, axis in children[segment]:
                rotation = rotation @ axis_rotation(axis, pose.get(name, neutral.get(name, 0.0)))
            obj.rotation_mode = "QUATERNION"
            obj.rotation_quaternion = rotation.to_quaternion()
            obj.keyframe_insert("rotation_quaternion", frame=frame)

        total_pressure = 0.0
        for name, obj in key_objects.items():
            pressure = sample["keyPress"].get(name, 0.0)
            total_pressure = max(total_pressure, pressure)
            obj.location.z = key_z[name] - 0.045 * pressure
            obj.keyframe_insert("location", frame=frame)

            # One light pastel tint identifies contact without inventing a
            # separate meaning for every key. Pressure controls both the blend
            # and a very soft emission.
            channels = key_materials[name]
            tint = mix_color(channels["base"], channels["accent"], 0.30 * pressure)
            channels["base_socket"].default_value = (*tint, 1.0)
            channels["base_socket"].keyframe_insert("default_value", frame=frame)
            if channels["emission_socket"] is not None:
                channels["emission_socket"].default_value = (*channels["accent"], 1.0)
                channels["emission_socket"].keyframe_insert("default_value", frame=frame)
            if channels["strength_socket"] is not None:
                channels["strength_socket"].default_value = 0.28 * pressure
                channels["strength_socket"].keyframe_insert("default_value", frame=frame)

        # A restrained 3% driver movement makes the monitors feel connected to
        # the performance without adding another UI or decorative effect.
        speaker_pulse = 1.0 + 0.03 * total_pressure
        for obj in speaker_parts:
            obj.scale = speaker_scale[obj.name]
            obj.scale.z *= speaker_pulse
            obj.keyframe_insert("scale", frame=frame)

    set_constant_keyframes(master, "location")
    set_constant_keyframes(master, "rotation_euler")
    for segment in animated_segments:
        set_constant_keyframes(bpy.data.objects[f"fly.{segment}"], "rotation_quaternion")
    for obj in key_objects.values():
        set_constant_keyframes(obj, "location")
    for channels in key_materials.values():
        set_linear_animation(channels["material"].node_tree)
    for obj in speaker_parts:
        set_constant_keyframes(obj, "scale")


def render_poster(scene, pose_data):
    if pose_data.get("sourceTake"):
        sample = max(pose_data["frames"], key=lambda item: (
            len(item.get("keyPress", {})),
            sum(item.get("keyPress", {}).values()),
            item.get("features", {}).get("energy", 0.0),
        ))
        scene.frame_set(sample["frame"])
    else:
        scene.frame_set(min(335, max(scene.frame_start, scene.frame_end // 2)))
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(OUTPUT_POSTER)
    bpy.ops.render.render(write_still=True)


def render_sequence(scene):
    FRAME_DIR.mkdir(parents=True, exist_ok=True)
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.compression = 30
    scene.render.filepath = str(FRAME_DIR / "frame_")
    bpy.ops.render.render(animation=True)


def main():
    model = json.loads(MODEL_PATH.read_text())
    pose_data = json.loads(POSE_PATH.read_text())
    scene = bpy.context.scene
    configure_preview(scene, pose_data)
    apply_animation(model, pose_data)
    configure_camera_cuts(scene)
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT_BLEND), compress=True)
    render_poster(scene, pose_data)
    if "--video" in sys.argv:
        render_sequence(scene)
    print(f"ANIMATION_BLEND={OUTPUT_BLEND}")
    print(f"ANIMATION_POSTER={OUTPUT_POSTER}")
    if "--video" in sys.argv:
        print(f"ANIMATION_FRAMES={FRAME_DIR}")


if __name__ == "__main__":
    main()

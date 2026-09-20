"""Import the exported web scene in a clean Blender session and validate it."""

from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[2]
GLB = ROOT / "ui" / "vendor" / "fly-studio" / "fly-studio-neural-take-v01.glb"
REQUIRED_OBJECTS = {"CAM_HERO_WIDE"}


def main():
    if not GLB.is_file():
        raise FileNotFoundError(GLB)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    result = bpy.ops.import_scene.gltf(filepath=str(GLB), import_pack_images=True)
    if "FINISHED" not in result:
        raise RuntimeError(f"GLB import failed: {result}")

    names = set(bpy.data.objects.keys())
    missing = sorted(REQUIRED_OBJECTS - names)
    actions = list(bpy.data.actions)
    animated_objects = [obj for obj in bpy.data.objects if obj.animation_data]
    cameras = [obj for obj in bpy.data.objects if obj.type == "CAMERA"]
    meshes = [obj for obj in bpy.data.objects if obj.type == "MESH"]

    print("FLY_STUDIO_WEB_VALIDATION")
    print(f"objects={len(bpy.data.objects)} meshes={len(meshes)} cameras={len(cameras)}")
    print(f"actions={len(actions)} animated_objects={len(animated_objects)}")
    print(f"frame_range={bpy.context.scene.frame_start}-{bpy.context.scene.frame_end}")
    print(f"camera_names={','.join(sorted(obj.name for obj in cameras))}")
    print(f"action_end={max((action.frame_range[1] for action in actions), default=0):.3f}")
    print(f"missing_required={','.join(missing) if missing else 'none'}")

    if missing:
        raise RuntimeError(f"Missing required objects: {missing}")
    if not actions or not animated_objects:
        raise RuntimeError("The GLB imported without animation data")
    if len(meshes) < 50:
        raise RuntimeError(f"Unexpectedly low mesh count: {len(meshes)}")


if __name__ == "__main__":
    main()

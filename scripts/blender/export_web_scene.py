"""Export the authoritative Blender neural take as one browser-ready GLB.

Run this script by opening the source .blend in Blender's background mode.  The
export keeps the scene cameras, object hierarchy, materials and the single
721-frame scene animation.  Blender lights are intentionally omitted because
the web renderer supplies a small, predictable light rig on every browser.
"""

from __future__ import annotations

import os
from pathlib import Path

import bpy


REQUIRED_COLLECTIONS = {
    "10_ENVIRONMENT",
    "20_INSTRUMENTS",
    "30_FLY_RIG",
    "60_CAMERAS",
}
REQUIRED_OBJECTS = {
    "FLY_MASTER / neural take",
    "Synth chassis",
    "Studio monitor -1",
    "Studio monitor +1",
    "CAM_HERO_WIDE",
}


def project_root() -> Path:
    return Path(__file__).resolve().parents[2]


def validate_scene() -> None:
    missing_collections = sorted(REQUIRED_COLLECTIONS - set(bpy.data.collections.keys()))
    missing_objects = sorted(REQUIRED_OBJECTS - set(bpy.data.objects.keys()))
    if missing_collections or missing_objects:
        details = []
        if missing_collections:
            details.append(f"collections: {', '.join(missing_collections)}")
        if missing_objects:
            details.append(f"objects: {', '.join(missing_objects)}")
        raise RuntimeError("Web export source is incomplete; missing " + "; ".join(details))

    scene = bpy.context.scene
    if scene.frame_start != 1 or scene.frame_end < 2:
        raise RuntimeError(
            f"Expected an animated scene starting at frame 1, got {scene.frame_start}..{scene.frame_end}"
        )
    if scene.render.fps != 30:
        raise RuntimeError(f"Expected 30 FPS, got {scene.render.fps}")


def main() -> None:
    validate_scene()
    root = project_root()
    output_dir = root / "ui" / "vendor" / "fly-studio"
    output_dir.mkdir(parents=True, exist_ok=True)
    output_file = output_dir / "fly-studio-neural-take-v01.glb"

    scene = bpy.context.scene
    scene.frame_set(scene.frame_start)

    result = bpy.ops.export_scene.gltf(
        filepath=str(output_file),
        check_existing=False,
        export_format="GLB",
        export_cameras=True,
        export_lights=False,
        export_materials="EXPORT",
        export_animations=True,
        export_frame_range=True,
        export_frame_step=1,
        export_force_sampling=True,
        export_animation_mode="SCENE",
        export_nla_strips_merged_animation_name="NeuralTake",
        export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_object=True,
        export_yup=True,
        export_extras=True,
        export_apply=False,
        use_visible=True,
        use_renderable=True,
        will_save_settings=False,
    )
    if "FINISHED" not in result:
        raise RuntimeError(f"GLB export failed: {result}")

    size_mb = output_file.stat().st_size / (1024 * 1024)
    print(
        "FLY_WEB_EXPORT="
        f"{output_file} size={size_mb:.2f}MB "
        f"frames={scene.frame_start}-{scene.frame_end} fps={scene.render.fps}"
    )


if __name__ == "__main__":
    main()

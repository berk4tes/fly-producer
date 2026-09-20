"""Render one review frame from every recording camera in the open scene."""

from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "blender" / "renders"
CAMERAS = (
    "CAM_HERO_WIDE",
    "CAM_KEYS_CLOSE",
    "CAM_FLY_FRONT",
    "CAM_TOP_SCIENCE",
)


def main():
    scene = bpy.context.scene
    OUTPUT.mkdir(parents=True, exist_ok=True)
    scene.frame_set(105)
    # Camera-bound timeline markers intentionally override scene.camera while
    # rendering the edited sequence. Remove them in this disposable review run
    # so every named camera can be inspected independently at the same frame.
    for marker in list(scene.timeline_markers):
        scene.timeline_markers.remove(marker)
    scene.render.resolution_x = 640
    scene.render.resolution_y = 360
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    if hasattr(scene, "eevee"):
        scene.eevee.taa_render_samples = 24
    for name in CAMERAS:
        camera = bpy.data.objects.get(name)
        if camera is None:
            raise RuntimeError(f"Missing camera: {name}")
        scene.camera = camera
        scene.render.filepath = str(OUTPUT / f"camera_review_{name.lower()}.png")
        bpy.ops.render.render(write_still=True)
        print(f"CAMERA_REVIEW={name}:{scene.render.filepath}")


if __name__ == "__main__":
    main()

"""Create the reproducible Fly Producer Blender starter scene.

Run explicitly from Blender's Python Console or command line. Auto Run Python
Scripts stays disabled globally so downloaded .blend files cannot execute code.
"""

from pathlib import Path

import bpy


PROJECT_ROOT = Path(__file__).resolve().parents[2]
BLEND_PATH = PROJECT_ROOT / "blender" / "projects" / "fly_studio_master.blend"
RENDER_DIR = PROJECT_ROOT / "blender" / "renders"
CACHE_DIR = PROJECT_ROOT / "blender" / "cache"

COLLECTIONS = (
    "00_GUIDES",
    "10_ENVIRONMENT",
    "20_INSTRUMENTS",
    "30_FLY_RIG",
    "40_NEURAL_VIS",
    "50_LIGHTS",
    "60_CAMERAS",
    "90_EXPORT",
)


def ensure_collection(name):
    collection = bpy.data.collections.get(name)
    if collection is None:
        collection = bpy.data.collections.new(name)
    if collection.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(collection)
    return collection


def move_to_collection(obj, target):
    for collection in tuple(obj.users_collection):
        collection.objects.unlink(obj)
    target.objects.link(obj)


def configure_scene():
    RENDER_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    BLEND_PATH.parent.mkdir(parents=True, exist_ok=True)

    scene = bpy.context.scene
    scene.name = "Fly Studio"

    for engine in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue

    # Wide master; portrait/square crops are chosen during editing.
    scene.render.resolution_x = 2560
    scene.render.resolution_y = 1440
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.render.fps_base = 1.0
    scene.frame_start = 1
    scene.frame_end = 900

    # PNG sequences survive interrupted renders and are safer than rendering a
    # long animation straight into a movie file.
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.render.filepath = "//../renders/fly_studio_"
    scene.render.use_file_extension = True
    scene.render.film_transparent = False

    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.world.color = (0.004, 0.007, 0.015)

    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass

    # Cycles remains an optional final-shot renderer; Metal GPU is selected in
    # Preferences, while these conservative samples suit an 8 GB M1 MacBook Air.
    scene.cycles.device = "GPU"
    scene.cycles.preview_samples = 32
    scene.cycles.samples = 128
    scene.cycles.use_preview_denoising = True
    scene.cycles.use_denoising = True

    scene.render.use_simplify = True
    scene.render.simplify_subdivision = 2

    collections = {name: ensure_collection(name) for name in COLLECTIONS}

    cube = bpy.data.objects.get("Cube")
    if cube is not None:
        bpy.data.objects.remove(cube, do_unlink=True)

    camera = bpy.data.objects.get("Camera")
    if camera is not None:
        camera.data.lens = 50
        move_to_collection(camera, collections["60_CAMERAS"])
        scene.camera = camera

    light = bpy.data.objects.get("Light")
    if light is not None:
        move_to_collection(light, collections["50_LIGHTS"])

    scene["fly_producer_scene_schema"] = "1"
    scene["render_role"] = "activity-replay"
    scene["master_aspect"] = "wide-croppable"

    setup_note = bpy.data.texts.get("FLY_PRODUCER_SETUP") or bpy.data.texts.new(
        "FLY_PRODUCER_SETUP"
    )
    setup_note.clear()
    setup_note.write(
        "Fly Producer master scene\n"
        "Primary renderer: EEVEE\n"
        "Optional final renderer: Cycles / Metal GPU\n"
        "Master: 2560x1440, 30 fps, 900 frames\n"
        "Output: PNG sequence in ../renders\n"
        "Auto Run Python Scripts must remain disabled.\n"
    )

    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH), compress=True)
    print(f"Fly Producer starter saved: {BLEND_PATH}")


if __name__ == "__main__":
    configure_scene()

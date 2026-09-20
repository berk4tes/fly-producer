"""Build a Blender scene driven by the latest exported Neural Free Run cache."""

import importlib.util
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(__file__).with_name("build_animation_preview.py")
SPEC = importlib.util.spec_from_file_location("fly_animation_preview", SOURCE)
preview = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(preview)
preview.POSE_PATH = ROOT / "blender" / "cache" / "neural_take_animation.json"
preview.OUTPUT_BLEND = ROOT / "blender" / "projects" / "fly_studio_neural_take_v01.blend"
preview.OUTPUT_POSTER = ROOT / "blender" / "renders" / "neural_take_v01_poster.png"
preview.OUTPUT_VIDEO = ROOT / "blender" / "renders" / "neural_take_v01.mp4"
preview.FRAME_DIR = ROOT / "blender" / "cache" / "neural_take_v01_frames"


if __name__ == "__main__":
    preview.main()

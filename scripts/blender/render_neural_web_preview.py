"""Render the bound neural take as a lightweight browser preview MP4.

The editable .blend remains 30 FPS. For fast interface review this samples
every second frame and writes 15 FPS H.264, preserving the original duration.
Final Reel output will use the full frame rate and higher render quality.
"""

from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / "blender" / "renders" / "neural_take_v01_preview.mp4"

scene = bpy.context.scene
scene.frame_step = 2
scene.render.fps = 15
scene.render.fps_base = 1.0
scene.render.resolution_x = 640
scene.render.resolution_y = 360
scene.render.resolution_percentage = 100
scene.render.film_transparent = False

if hasattr(scene, "eevee"):
    scene.eevee.taa_render_samples = 4
    scene.eevee.volumetric_samples = 8

scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.ffmpeg.codec = "H264"
scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
scene.render.ffmpeg.ffmpeg_preset = "GOOD"
scene.render.ffmpeg.audio_codec = "NONE"
scene.render.filepath = str(OUTPUT)

bpy.ops.render.render(animation=True)
print(f"NEURAL_WEB_PREVIEW={OUTPUT}")

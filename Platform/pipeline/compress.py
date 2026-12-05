"""
Make a compact video with the encoder built into Blender, so no extra program is needed.
The input is either a video file or a folder of numbered pictures (30 per second).
Runs inside Blender:  blender -b --factory-startup --python compress.py -- INPUT OUTPUT.mp4 [MEDIUM or LOW]
"""
import sys
from pathlib import Path

import bpy

src, dst, *quality = sys.argv[sys.argv.index("--") + 1:]
sc = bpy.context.scene
sc.sequence_editor_create()
strips = sc.sequence_editor.strips
if Path(src).is_dir():
    files = sorted(Path(src).glob("*.jpg"))
    strip = strips.new_image(name="in", filepath=str(files[0]), channel=1, frame_start=1)
    for f in files[1:]:
        strip.elements.append(f.name)
    strip.frame_final_duration = len(files)
    first = bpy.data.images.load(str(files[0]))
    width, height = first.size
else:
    strip = strips.new_movie(name="in", filepath=src, channel=1, frame_start=1)
    width, height = strip.elements[0].orig_width, strip.elements[0].orig_height
sc.frame_start, sc.frame_end = 1, strip.frame_final_duration
r = sc.render
r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
r.fps = 30
r.use_sequencer = True
sc.view_settings.view_transform = "Standard"          # keep the colours as they are
r.image_settings.media_type = "VIDEO"
r.image_settings.file_format = "FFMPEG"
r.ffmpeg.format = "MPEG4"
r.ffmpeg.codec = "H264"
r.ffmpeg.constant_rate_factor = quality[0] if quality else "MEDIUM"
r.ffmpeg.ffmpeg_preset = "GOOD"
r.ffmpeg.audio_codec = "NONE"
r.filepath = dst
bpy.ops.render.render(animation=True)

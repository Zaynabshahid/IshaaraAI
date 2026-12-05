"""
Where everything lives. The pipeline scripts take their folders from this file.

  Platform/pipeline   these scripts
  Platform/library    signs, motion, avatars and models shared by all videos
  Platform/videos     one folder for each lesson video
"""
import glob
import os
import shutil
import string
from pathlib import Path

PIPELINE = Path(__file__).resolve().parent
PLATFORM = PIPELINE.parent

LIBRARY = PLATFORM / "library"
SIGNS = LIBRARY / "signs"
SIGN_VIDEOS = SIGNS / "videos"
MOTION = LIBRARY / "motion"
AVATAR = LIBRARY / "avatars" / "AJ" / "AJ.blend"
MODELS = LIBRARY / "models"

VIDEOS = PLATFORM / "videos"
FIRST_VIDEO = "01_earth_in_the_solar_system"


class Video:
    """The folders of one lesson video."""

    def __init__(self, name: str = FIRST_VIDEO):
        self.name = name
        self.root = VIDEOS / name
        if not self.root.is_dir():
            raise SystemExit(f"no video folder: {self.root}")
        self.source = self.root / "source"
        self.script = self.root / "script"
        self.tests = self.root / "tests"
        self.output = self.root / "output"


def add_video_option(parser) -> None:
    parser.add_argument("--video", default=FIRST_VIDEO, help="folder name inside Platform/videos")


def blender_program() -> str:
    """The Blender program: the BLENDER environment variable, the system path or the usual folders."""
    given = os.environ.get("BLENDER") or shutil.which("blender")
    if given:
        return given
    usual = sorted(glob.glob(r"C:\Program Files\Blender Foundation\Blender*\blender.exe"), reverse=True)
    usual += [rf"{drive}:\Blender\blender.exe" for drive in string.ascii_uppercase]
    for program in usual:
        if os.path.isfile(program):
            return program
    raise SystemExit("Blender was not found: set the BLENDER environment variable to the full path of blender.exe")

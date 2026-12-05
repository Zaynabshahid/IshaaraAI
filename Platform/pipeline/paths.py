"""
Where everything lives. The pipeline scripts take their folders from this file.

  Platform/pipeline   these scripts
  Platform/library    signs, motion, avatars and models shared by all videos
  Platform/videos     one folder for each lesson video
"""
from __future__ import annotations

import glob
import os
import shutil
import string
import sys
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


WINDOWS = sys.platform == "win32"
MAC = sys.platform == "darwin"


def _first_file(candidates) -> str | None:
    for program in candidates:
        if program and os.path.isfile(program):
            return program
    return None


def blender_program() -> str:
    """The Blender program: the BLENDER environment variable, the system path or the usual folders
    of Windows, macOS and Linux."""
    given = os.environ.get("BLENDER") or shutil.which("blender")
    if given:
        return given
    if WINDOWS:
        usual = sorted(glob.glob(r"C:\Program Files\Blender Foundation\Blender*\blender.exe"), reverse=True)
        usual += [rf"{drive}:\Blender\blender.exe" for drive in string.ascii_uppercase]
    elif MAC:
        usual = ["/Applications/Blender.app/Contents/MacOS/Blender",
                 str(Path.home() / "Applications/Blender.app/Contents/MacOS/Blender")]
        usual += sorted(glob.glob("/Applications/Blender*.app/Contents/MacOS/Blender"), reverse=True)
    else:
        usual = ["/usr/bin/blender", "/snap/bin/blender"]
    program = _first_file(usual)
    if program:
        return program
    raise SystemExit("Blender was not found: set the BLENDER environment variable to the full path of the "
                     "Blender program (blender.exe on Windows, Blender.app/Contents/MacOS/Blender on a Mac)")


def browser_program() -> str:
    """Chrome or Edge, used headless to draw the caption pages (it shapes Urdu correctly).
    The BROWSER environment variable can name another Chromium based browser."""
    if WINDOWS:
        usual = [r"C:\Program Files\Google\Chrome\Application\chrome.exe",
                 r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                 os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
                 r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                 r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"]
    elif MAC:
        usual = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                 str(Path.home() / "Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
                 "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
                 "/Applications/Chromium.app/Contents/MacOS/Chromium"]
    else:
        usual = [shutil.which(n) for n in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge")]
    program = _first_file([os.environ.get("BROWSER")] + usual)
    if program:
        return program
    raise SystemExit("Chrome or Edge was not found: install Chrome, or set the BROWSER environment variable "
                     "to the full path of the browser program")


def font_file(bold: bool = False) -> str:
    """A font for the sign strip: Segoe UI on Windows (used for video 1), Arial on a Mac."""
    if WINDOWS:
        usual = [r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf"]
    elif MAC:
        usual = ["/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else
                 "/System/Library/Fonts/Supplemental/Arial.ttf",
                 "/Library/Fonts/Arial Bold.ttf" if bold else "/Library/Fonts/Arial.ttf"]
    else:
        usual = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else
                 "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    font = _first_file(usual)
    if font:
        return font
    raise SystemExit(f"no font found for the sign strip, looked for: {', '.join(usual)}")

"""Compatibility entry point for the complete lossless image audit."""
import runpy
from pathlib import Path
runpy.run_path(str(Path(__file__).with_name("optimize-images.py")),run_name="__main__")

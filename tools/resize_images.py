#!/usr/bin/env python3
"""Make the smaller copies of each photo that the pages load.

Run from the repo root after adding or replacing a photo:

    python3 tools/resize_images.py

Every JPEG in assets/img gets copies named like photo-480w.jpg next to it.
Pages point at them with srcset, so a phone downloads a 480 or 800 pixel
copy instead of the full 1600 pixel file. The full size file stays as it is
(it's what the lightbox opens). Headshots in assets/img/leads get smaller
sizes because they never show up big. Needs Pillow (pip install pillow).
"""
import os
import re
import sys

from PIL import Image, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "img")
SKIP_DIRS = {"sponsors"}
SKIP_FILES = {"og-image.jpg"}
WIDTHS = [480, 800, 1200]
LEAD_WIDTHS = [160, 400]
SIZED = re.compile(r"-\d+w\.jpg$")


def widths_for(path):
    return LEAD_WIDTHS if os.sep + "leads" + os.sep in path else WIDTHS


def main():
    made = 0
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in sorted(files):
            if not name.lower().endswith(".jpg") or SIZED.search(name) or name in SKIP_FILES:
                continue
            src = os.path.join(folder, name)
            im = None
            for w in widths_for(src):
                out = src[:-4] + "-%dw.jpg" % w
                if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
                    continue
                if im is None:
                    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
                if im.width <= w:
                    continue
                h = round(im.height * w / im.width)
                im.resize((w, h), Image.LANCZOS).save(out, "JPEG", quality=80, optimize=True, progressive=True)
                made += 1
                print("made", os.path.relpath(out, os.path.join(ROOT, "..", "..")))
    print("%d new copies" % made)


if __name__ == "__main__":
    sys.exit(main())

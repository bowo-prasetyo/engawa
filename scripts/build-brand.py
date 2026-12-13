#!/usr/bin/env python3
"""Build Engawa's logo, favicon and app icons from one drawing (docs/BRAND.md).

The mark is drawn once, below, on a 64-unit grid. This script writes:

    public/icon.svg               favicon (rounded tile; turns to paper on dark browser chrome)
    public/favicon.ico            16, 32 and 48 px, for browsers that ask for .ico
    public/apple-touch-icon.png   180 px, full bleed (iOS rounds the corners)
    public/icon-192.png           Android / install icon
    public/icon-512.png           Android / install icon
    public/icon-maskable-512.png  full bleed, mark inside the 80% safe zone
    docs/brand/mark.svg           the mark for light backgrounds
    docs/brand/mark-reversed.svg  the mark for dark backgrounds
    docs/brand/lockup.svg         mark with the 縁側 Engawa wordmark, outlined
    docs/brand/lockup-reversed.svg
    docs/brand/palette.svg        the palette, for the brand guide

Run after changing the mark or the palette:

    pip install fonttools brotli cairosvg
    npm run brand

The wordmark is set in the bundled Shippori Mincho subset and converted to
outlines, so the lockup needs no font wherever it is used.
"""
import io
import pathlib
import struct

import cairosvg
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
BRAND = ROOT / "docs" / "brand"
FONTS = ROOT / "src" / "assets" / "fonts"

# The palette (keep in step with src/styles/sanctuary.css).
SUMI = "#1A1B1E"  # ink: night ground, day text
KINARI = "#ECE6D6"  # unbleached cloth: the mark on dark grounds
WASHI = "#F7F4EB"  # paper: day ground
ANDON = "#E09F5A"  # lantern amber


def mark(ink, light=ANDON):
    """The eave, the lit shoji of the inner room, the veranda's post and its
    floor, on a 64-unit grid. No circles: nothing that reads as a sun or flag."""
    shoji = "".join(
        f'<rect x="{x}" y="23" width="6" height="20" rx="0.75" fill="{light}"/>' for x in (10, 18, 26)
    )
    return (
        f'<path d="M4 14H60L55 20H9Z" fill="{ink}" stroke="{ink}" '
        f'stroke-width="2" stroke-linejoin="round"/>'
        + shoji
        + f'<rect x="46" y="20" width="4" height="26" fill="{ink}"/>'
        f'<rect x="6" y="46" width="52" height="6" rx="2" fill="{ink}"/>'
    )


def scaled(body, scale):
    return f'<g transform="translate(32 32) scale({scale}) translate(-32 -32)">{body}</g>'


def svg(body, width=64, height=64, title=None):
    label = f"<title>{title}</title>" if title else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" role="img">{label}{body}</svg>\n'
    )


def tile():
    """Rounded sumi tile: the 'any' app icons."""
    return svg(f'<rect width="64" height="64" rx="14" fill="{SUMI}"/>' + scaled(mark(KINARI), 0.8), title="Engawa")


def favicon():
    """The tile for browser tabs. On dark browser chrome a sumi tile would
    disappear, so there the tile turns to washi paper and the mark to ink."""
    style = (
        "<style>.g{fill:%s}.i{fill:%s}.s{stroke:%s}"
        "@media (prefers-color-scheme:dark){.g{fill:%s}.i{fill:%s}.s{stroke:%s}}</style>"
        % (SUMI, KINARI, KINARI, WASHI, SUMI, SUMI)
    )
    body = mark("X").replace('fill="X" stroke="X"', 'class="i s"').replace('fill="X"', 'class="i"')
    return svg(style + '<rect class="g" width="64" height="64" rx="14"/>' + scaled(body, 0.8), title="Engawa")


def full_bleed(scale):
    """Square sumi ground for platforms that apply their own mask."""
    return svg(f'<rect width="64" height="64" fill="{SUMI}"/>' + scaled(mark(KINARI), scale), title="Engawa")


def png(svg_text, size):
    return cairosvg.svg2png(bytestring=svg_text.encode(), output_width=size, output_height=size)


def ico(images):
    """An .ico file holding PNG images (supported by every current browser)."""
    header = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    entries, data = b"", b""
    for size, blob in images:
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(blob), offset + len(data))
        data += blob
    return header + entries + data


def outline(font_file, text, size, x, baseline, tracking=0.0):
    """Turn text into one SVG path; returns (path data, advance width)."""
    font = TTFont(font_file)
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    scale = size / font["head"].unitsPerEm
    pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    cursor = x
    for char in text:
        name = cmap[ord(char)]
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, cursor, baseline)))
        cursor += glyphs[name].width * scale + tracking * size
    return pen.getCommands(), cursor - x - tracking * size


def lockup(ink, muted):
    """Mark, then 縁側 and Engawa side by side, as in the app header."""
    ja, ja_width = outline(FONTS / "shippori-mincho-600.woff2", "縁側", 40, 80, 46, tracking=0.08)
    en_x = 80 + ja_width + 18
    en, en_width = outline(FONTS / "shippori-mincho-400.woff2", "Engawa", 26, en_x, 46, tracking=0.06)
    width = round(en_x + en_width + 8)
    body = (
        mark(ink)
        + f'<path d="{ja}" fill="{ink}"/>'
        + f'<path d="{en}" fill="{muted}"/>'
    )
    return svg(body, width=width, height=64, title="Engawa 縁側")


# Swatches for docs/brand/palette.svg: name, hex, ink for the label.
SWATCHES = [
    ("Washi", WASHI, SUMI),
    ("Kinari", KINARI, SUMI),
    ("Sumi", SUMI, KINARI),
    ("Andon", ANDON, SUMI),
    ("Soga", "#8C5320", WASHI),
    ("Koke", "#56683A", WASHI),
    ("Bengara", "#8A3324", WASHI),
]


def palette():
    """A strip of swatches; labels use system fonts, which is fine for a docs image."""
    width = 112
    body = ""
    for i, (name, hex_, ink) in enumerate(SWATCHES):
        x = i * width
        body += (
            f'<rect x="{x}" width="{width}" height="96" fill="{hex_}"/>'
            f'<text x="{x + 12}" y="68" fill="{ink}" font-size="15">{name}</text>'
            f'<text x="{x + 12}" y="86" fill="{ink}" font-size="12" opacity=".8">{hex_}</text>'
        )
    frame = f'<rect x=".5" y=".5" width="{width * len(SWATCHES) - 1}" height="95" fill="none" stroke="#D8D0BD"/>'
    return svg(
        f'<g font-family="system-ui, sans-serif">{body}</g>{frame}',
        width=width * len(SWATCHES),
        height=96,
        title="Engawa palette",
    )


def main():
    BRAND.mkdir(parents=True, exist_ok=True)

    (PUBLIC / "icon.svg").write_text(favicon())
    (BRAND / "mark.svg").write_text(svg(mark(SUMI), title="Engawa"))
    (BRAND / "mark-reversed.svg").write_text(svg(mark(KINARI), title="Engawa"))
    (BRAND / "lockup.svg").write_text(lockup(SUMI, "#5F5B52"))
    (BRAND / "lockup-reversed.svg").write_text(lockup(KINARI, "#B5AD9C"))
    (BRAND / "palette.svg").write_text(palette())

    (PUBLIC / "favicon.ico").write_bytes(ico([(s, png(tile(), s)) for s in (16, 32, 48)]))
    (PUBLIC / "icon-192.png").write_bytes(png(tile(), 192))
    (PUBLIC / "icon-512.png").write_bytes(png(tile(), 512))
    (PUBLIC / "apple-touch-icon.png").write_bytes(png(full_bleed(0.72), 180))
    (PUBLIC / "icon-maskable-512.png").write_bytes(png(full_bleed(0.62), 512))

    for path in sorted([*PUBLIC.glob("icon*"), *PUBLIC.glob("*.ico"), *PUBLIC.glob("apple*"), *BRAND.glob("*.svg")]):
        print(f"{path.relative_to(ROOT)}  {path.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()

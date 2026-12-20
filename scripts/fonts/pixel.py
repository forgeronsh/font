"""Writes the Forgeron Pixel font files from the outlines that `build.ts` traces on the glyph table.

Usage: python pixel.py <spec.json> <out-dir>

The spec is a list of faces; each face carries its names, weight and glyphs (code point, advance,
closed straight-line contours in font units, counter-clockwise outside). Nothing here draws: the
drawings are `packages/font/src/index.ts`. The head dates are fixed so that the same table gives
the same bytes on every run.
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.t2CharStringPen import T2CharStringPen

VERSION = "0.3"
COPYRIGHT = "Copyright 2026 forgeron.sh"
LICENSE_DESCRIPTION = (
    "This Font Software is licensed under the SIL Open Font License, Version 1.1. "
    "This license is available with a FAQ at: https://openfontlicense.org"
)
LICENSE_URL = "https://openfontlicense.org"
HOMEPAGE = "https://font.forgeron.sh"
# 2026-12-20 00:00 UTC, in seconds since 1904-01-01 (the OpenType epoch).
STAMP = int(datetime(2026, 12, 20, tzinfo=timezone.utc).timestamp()) + 2082844800

UPM = 1000
ASCENDER = 900
DESCENDER = -200
X_HEIGHT = 500
CAP_HEIGHT = 700


def build(face: dict, out: Path) -> None:
    family, style = face["family"], face["style"]
    weight = face["weight"]
    # Regular, Bold (and Italic) share the family name of the style-linking group; any other
    # style (Medium, Black) is its own family in names 1 and 2 and the real one in names 16 and 17.
    linked = style in ("Regular", "Bold")
    ps_name = f"{family.replace(' ', '')}-{style}"
    full_name = f"{family} {style}"

    glyph_names = [".notdef"] + [g["name"] for g in face["glyphs"]]
    cmap = {}
    for g in face["glyphs"]:
        for cp in g["unicode"]:
            cmap[cp] = g["name"]

    fb = FontBuilder(UPM, isTTF=False)
    fb.setupGlyphOrder(glyph_names)
    fb.setupCharacterMap(cmap)

    charstrings = {}
    advances = {".notdef": (face["notdefAdvance"], 0)}
    notdef = T2CharStringPen(face["notdefAdvance"], None)
    charstrings[".notdef"] = notdef.getCharString()
    for g in face["glyphs"]:
        pen = T2CharStringPen(g["advance"], None)
        for contour in g["contours"]:
            pen.moveTo(tuple(contour[0]))
            for point in contour[1:]:
                pen.lineTo(tuple(point))
            pen.closePath()
        charstrings[g["name"]] = pen.getCharString()
        advances[g["name"]] = (g["advance"], min((p[0] for c in g["contours"] for p in c), default=0))
    fb.setupCFF(
        ps_name,
        {"FullName": full_name, "FamilyName": family, "Weight": style},
        charstrings,
        {},
    )
    fb.setupHorizontalMetrics(advances)
    fb.setupHorizontalHeader(ascent=ASCENDER, descent=DESCENDER, lineGap=0)

    bold = style in ("Bold", "Black")
    fixed = face["fixedPitch"]
    fb.setupNameTable(
        {
            "copyright": COPYRIGHT,
            "familyName": family if linked else full_name,
            "styleName": style if linked else "Regular",
            "uniqueFontIdentifier": f"{VERSION};forgeron.sh;{ps_name}",
            "fullName": full_name,
            "version": f"Version {VERSION}",
            "psName": ps_name,
            "manufacturer": "forgeron.sh",
            "designer": "forgeron.sh",
            "vendorURL": HOMEPAGE,
            "licenseDescription": LICENSE_DESCRIPTION,
            "licenseInfoURL": LICENSE_URL,
            "typographicFamily": family,
            "typographicSubfamily": style,
        }
    )
    fb.setupOS2(
        version=4,
        usWeightClass=weight,
        usWidthClass=5,
        fsType=0,
        achVendID="FRGN",
        # USE_TYPO_METRICS (bit 7), with REGULAR (bit 6) or BOLD (bit 5).
        fsSelection=0x80 | (0x20 if style == "Bold" else 0x40),
        sTypoAscender=ASCENDER,
        sTypoDescender=DESCENDER,
        sTypoLineGap=0,
        usWinAscent=ASCENDER,
        usWinDescent=-DESCENDER,
        sxHeight=X_HEIGHT,
        sCapHeight=CAP_HEIGHT,
        xAvgCharWidth=face["avgWidth"],
        panose={
            "bFamilyType": 0,
            "bSerifStyle": 0,
            "bWeight": 0,
            "bProportion": 9 if fixed else 0,
            "bContrast": 0,
            "bStrokeVariation": 0,
            "bArmStyle": 0,
            "bLetterForm": 0,
            "bMidline": 0,
            "bXHeight": 0,
        },
    )
    fb.setupPost(
        keepGlyphNames=False,
        isFixedPitch=1 if fixed else 0,
        underlinePosition=-150,
        underlineThickness=100,
    )
    head = fb.font["head"]
    head.created = STAMP
    head.modified = STAMP
    head.fontRevision = float(VERSION)
    head.macStyle = 1 if bold else 0
    head.lowestRecPPEM = 8
    fb.font["OS/2"].recalcUnicodeRanges(fb.font)
    out.mkdir(parents=True, exist_ok=True)
    fb.save(out / face["file"])


def main() -> None:
    spec = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2])
    for face in spec["faces"]:
        build(face, out)
        print(f"wrote {out / face['file']}")


if __name__ == "__main__":
    main()

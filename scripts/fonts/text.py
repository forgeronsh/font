"""Builds Forgeron Text from Geist: the same outlines under a name of our own.

Usage: python text.py <out-dir> [--tarball <geist-1.10.0.tgz>]

Geist (Vercel, with basement.studio) is licensed under the SIL Open Font License 1.1 and declares no
Reserved Font Name, so a modified version may keep its drawings and must not keep its name. This
script downloads the npm package `geist@1.10.0` (Geist 1.900), checks its SHA-256, takes the
variable upright font (wght 100 to 900), renames every name record that says Geist, keeps the
original copyright notice and adds ours, and writes `ForgeronText[wght].ttf` and `.woff2`. It then
checks that no name record other than the copyright and the description says Geist, that no other
table mentions it, and that every table but `name`, `head` and `OS/2` is byte for byte Geist's.
Forgeron Text is meant to be redrawn later: for now only the name changes.
"""

import hashlib
import io
import sys
import tarfile
import urllib.request
from pathlib import Path

from fontTools.ttLib import TTFont

GEIST_URL = "https://registry.npmjs.org/geist/-/geist-1.10.0.tgz"
# The npm tarball of geist@1.10.0 (registry integrity: sha512-se//HRh8eqvCv5jtWppNgmtAegg9tDHEfLJJcd7uJTDD0PLNwD3HcLQISGXzksmKGEEqSOK2mAxU3foHLI1fjQ==).
GEIST_SHA256 = "99d857a86c158a2b509beabc19cf3a2fc06526baf915a39d760a2a7f8c450d56"
GEIST_MEMBER = "package/dist/fonts/geist-sans/Geist-Variable.ttf"

FAMILY = "Forgeron Text"
PS_FAMILY = "ForgeronText"
VERSION = "0.1.0"
VENDOR = "FRGN"
MODIFIED_NOTICE = "Forgeron Text is a modified version of Geist, renamed by Forgeron."
# 2026-12-20 00:00 UTC in seconds since 1904-01-01, so that the same input gives the same bytes.
MODIFIED = 3880569600

COPYRIGHT_ID = 0
DESCRIPTION_ID = 10


def fetch(tarball: Path | None) -> bytes:
    if tarball:
        data = tarball.read_bytes()
    else:
        with urllib.request.urlopen(GEIST_URL, timeout=120) as response:
            data = response.read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != GEIST_SHA256:
        raise SystemExit(f"the geist tarball is not the pinned one: sha256 {digest}")
    return data


def geist_font(data: bytes) -> bytes:
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        member = tar.extractfile(GEIST_MEMBER)
        if member is None:
            raise SystemExit(f"{GEIST_MEMBER} is not in the tarball")
        return member.read()


def renamed(name_id: int, text: str) -> str:
    """The text of a name record with Geist replaced: spaced in names, joined in PostScript ones."""
    if name_id == 1:
        return FAMILY
    if name_id == 3:
        return f"{VERSION};{VENDOR};{PS_FAMILY}-Regular"
    if name_id == 4:
        return f"{FAMILY} Regular"
    if name_id == 5:
        return f"Version {VERSION}"
    if name_id == 25 or name_id == 6 or text.startswith("Geist-"):
        # The variations PostScript prefix (25), the PostScript name (6) and the PostScript names
        # of the named instances: `Geist-Bold` becomes `ForgeronText-Bold`.
        return text.replace("Geist", PS_FAMILY)
    return text.replace("Geist", FAMILY)


def rename(font: TTFont) -> None:
    names = font["name"]
    for record in names.names:
        text = record.toUnicode()
        if record.nameID in (COPYRIGHT_ID, DESCRIPTION_ID):
            continue
        if "Geist" in text or record.nameID == 5:
            record.string = renamed(record.nameID, text)
    for record in list(names.names):
        if record.nameID == COPYRIGHT_ID and MODIFIED_NOTICE not in record.toUnicode():
            record.string = f"{record.toUnicode()} {MODIFIED_NOTICE}"
    for platform, encoding, language in {
        (r.platformID, r.platEncID, r.langID) for r in names.names if r.nameID == COPYRIGHT_ID
    }:
        names.setName(MODIFIED_NOTICE, DESCRIPTION_ID, platform, encoding, language)
    font["head"].fontRevision = 0.1
    font["head"].modified = MODIFIED
    font["OS/2"].achVendID = VENDOR


def check(original: bytes, out: Path) -> None:
    before = TTFont(io.BytesIO(original), recalcTimestamp=False, lazy=True)
    after = TTFont(out, recalcTimestamp=False, lazy=True)
    for record in after["name"].names:
        text = record.toUnicode()
        if "Geist" in text and record.nameID not in (COPYRIGHT_ID, DESCRIPTION_ID):
            raise SystemExit(f"name {record.nameID} still says Geist: {text}")
    for tag in after.keys():
        if tag in ("name", "head", "OS/2", "GlyphOrder"):
            continue
        if before.reader[tag] != after.reader[tag]:
            raise SystemExit(f"table {tag} differs from Geist's")
        if b"Geist" in after.reader[tag] or "Geist".encode("utf-16-be") in after.reader[tag]:
            raise SystemExit(f"table {tag} mentions Geist")
    if set(before.keys()) != set(after.keys()):
        raise SystemExit("the tables of the font changed")


def main() -> None:
    args = sys.argv[1:]
    out = Path(args[0])
    tarball = Path(args[args.index("--tarball") + 1]) if "--tarball" in args else None
    original = geist_font(fetch(tarball))
    font = TTFont(io.BytesIO(original), recalcTimestamp=False)
    rename(font)
    out.mkdir(parents=True, exist_ok=True)
    ttf = out / "ForgeronText[wght].ttf"
    font.save(ttf)
    font = TTFont(ttf, recalcTimestamp=False)
    font.flavor = "woff2"
    font.save(out / "ForgeronText[wght].woff2")
    check(original, ttf)
    print(f"wrote {ttf} and its woff2")


if __name__ == "__main__":
    main()

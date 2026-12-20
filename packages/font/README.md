# @forgeron/font

The typefaces of Forgeron, as font files and as a glyph table.

- **Forgeron Pixel**: the character face (titles, figures, labels), drawn on a 5-pixel grid. Regular 400, Medium 500, Bold 700, Black 900 (`ForgeronPixel-*.otf`). Sharp at sizes that are a multiple of 10 CSS px (20 for Medium).
- **Forgeron Pixel Mono**: the same drawings with a fixed advance of six columns, for code and data. Regular and Bold (`ForgeronPixelMono-*.otf`).
- **Forgeron Text**: the readable face, one variable font from 100 to 900 (`ForgeronText[wght].ttf` and `.woff2`). For now it is Geist 1.900 under a name of our own, to be redrawn later; its outlines are Geist's.

All of them are under the SIL Open Font License 1.1 (`fonts/OFL.txt`, with the copyrights of Forgeron and of Geist). The code is Apache-2.0.

```css
@import "@forgeron/font/fonts.css";

h1 { font: 700 40px/1 "Forgeron Pixel"; }
body { font: 400 16px/1.5 "Forgeron Text"; }
code { font: 400 20px/1 "Forgeron Pixel Mono"; }
```

`fonts.css` declares the `@font-face` rules with relative URLs and `font-display: swap`; the files are also exported as `@forgeron/font/fonts/<file>`.

## The glyph table

`FORGERON_PIXEL` (the squared letters of the font; `FORGERON_SANS` is a deprecated alias of the name the face had before), `GLYPHS` (the cut-corner index face), measuring (`glyph`, `glyphWidth`, `textWidth`), pixel bold (`embolden`, one column by default, two for Black) and `textSvg`, which sets a text as a static SVG that follows `currentColor`.

The one copy of the pixel face in the repository. `@forgeron/blueprint` (labels of a scene, and the Rust core generated from the table) and `@forgeron/ui` (pixel text, logo, shaders) both read it. The code imports no other package and no Node module. The site is `apps/font` (`@forgeron/font-site`).

```ts
import { textSvg } from "@forgeron/font";

textSvg("Forgeron"); // <svg viewBox="0 0 … 7" fill="currentColor" …>
```

## Building the font files

The files in `fonts/` are committed and come from `scripts/fonts` (the same input gives the same bytes). The pixel faces are traced from the glyph table by `scripts/fonts/pixel.ts` and written by fontTools; Forgeron Text is Geist renamed by `scripts/fonts/text.py` (source: the npm package `geist@1.10.0`, SHA-256 pinned in the script, which also checks that no name record but the copyright and the description still says Geist and that every other table is Geist's).

```sh
python3 -m venv "$TMPDIR/fonts-venv" && "$TMPDIR/fonts-venv/bin/pip" install -r scripts/fonts/requirements.txt
FONTS_PYTHON="$TMPDIR/fonts-venv/bin/python" bun scripts/fonts/build.ts          # all
FONTS_PYTHON="$TMPDIR/fonts-venv/bin/python" bun scripts/fonts/build.ts pixel    # Forgeron Pixel and Pixel Mono
FONTS_PYTHON="$TMPDIR/fonts-venv/bin/python" bun scripts/fonts/build.ts text     # Forgeron Text
```

After a change to the glyph table, rebuild `pixel`: the tests compare the files with the table.

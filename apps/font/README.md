# @forgeron/font-site

The specimen and download site of **Forgeron Pixel**, **Forgeron Pixel Mono** and **Forgeron Text**, the typefaces of the brand, served on `font.forgeron.sh`.

```sh
bun run --cwd apps/font dev     # http://localhost:5180
bun run --cwd apps/font build   # static output in dist/
```

## Pages

Everything is built from the font files of `@forgeron/font` (`packages/font/fonts`): the site keeps no copy.

- `/`: the hero (a dithered reveal of the name), `/0.1` the construction plate and metrics, `/0.2` the glyph set (each glyph opens its grid, name and code point), `/0.3` the sharp sizes, `/0.4` the face in use, `/0.5` the licence.
- `/playground`: the type tester: text, presets, weight, sharp sizes only, colours, pixel grid.
- Modals: download options (each OTF, `OFL.txt`, the archive, sizes, SHA-256) from the navbar; licence details from `/0.5`.
- `/OFL.txt` and `/downloads/ForgeronFonts-<version>.zip`, written at build time; `/fonts/<file>` serves each font file.

## How it reads the font

`src/lib/otf.ts` is a small OpenType-CFF reader (table directory, `head`, `hhea`, `OS/2`, `name`, `cmap`, `hmtx`, CFF charset and charstrings). Forgeron Pixel has straight outlines only, so the reader knows moves and lines and refuses anything else. `src/lib/raster.ts` finds the grid unit of the outlines and turns them back into pixels; `src/lib/specimen.ts` assembles what the pages need and writes the archive (`src/lib/zip.ts`, stored entries and a fixed date, so its checksum is stable from one build to the next). `src/lib/reveal.ts` computes the hero's reveal frame by frame.

The tests (`src/lib/*.test.ts`) check the reader against the shipped files, including that the files are the glyph table, that Bold is Regular emboldened by one pixel, Black by two and Medium by half a pixel, glyph by glyph, that Forgeron Pixel Mono has one advance, and that Forgeron Text is Geist under another name.

## Licence

The SIL Open Font License 1.1, copyright forgeron.sh, no Reserved Font Name. `packages/font/fonts/OFL.txt` is the single place to change it (it also carries Geist's notices, for Forgeron Text): `/OFL.txt` and the copy inside the archive read it.

## The files

`packages/font/fonts` holds them, built by `scripts/fonts` at the root of the repository (see the package README). The pages read names, metrics and checksums from whatever files are there.

## Design

One page, drawn with the components of the Forgeron kit (`@forgeron/ui`, the release tarball, with its styles): `src/components/site/FontSite.tsx` is a React island on the Astro page, `src/styles/site.css` only places things, with tokens. The header always reads "forgeron / font". The family tokens of the kit (`--font-pixel-face`, `--font-sans`, `--font-mono`) are set to Forgeron Pixel, Forgeron Text and Forgeron Pixel Mono in `site.css`, with the `@font-face` rules of `@forgeron/font/fonts.css`. The hero and the glyph inspector draw from the glyph table of `@forgeron/font`; sizes, checksums and the archive come from the real files at build time. `/playground` redirects to the tester on the home page.

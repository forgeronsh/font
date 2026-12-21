<p align="center">
  <img src="assets/banner.svg" alt="font" width="100%" />
</p>

<p align="center">
  <strong>The Forgeron Pixel and Forgeron Text typefaces and their site</strong><br />
  <sub>A second, smaller sentence: for whom, and what makes it different.</sub>
</p>

<p align="center">
  <a href="https://github.com/forgeronsh/font/actions/workflows/ci.yml"><img src="https://github.com/forgeronsh/font/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/forgeronsh/font/releases"><img src="https://img.shields.io/github/v/release/forgeronsh/font?style=flat-square&labelColor=0a0a0a&color=2e2e2e&label=version" alt="Version" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/forgeronsh/font?style=flat-square&labelColor=0a0a0a&color=2e2e2e" alt="License" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/forgeronsh/font"><img src="https://img.shields.io/ossf-scorecard/github.com/forgeronsh/font?style=flat-square&labelColor=0a0a0a&color=2e2e2e&label=openssf+scorecard" alt="OpenSSF Scorecard" /></a>
</p>

<p align="center">
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

## About

font holds the two typefaces of Forgeron and their site at [font.forgeron.sh](https://font.forgeron.sh): **Forgeron Pixel** (the character face: titles, figures, labels; drawn on a 5-pixel grid, in Regular, Medium, Bold and Black), **Forgeron Pixel Mono** (its fixed-width variant, for code and data) and **Forgeron Text** (readable text, for now Geist under a name of our own). The site has the specimen, glyph set, type tester and downloads (SIL Open Font License 1.1).

- `packages/font`: `@forgeron/font`, the font files (`fonts/`, with `fonts.css`), the glyph table and `textSvg`, which sets a text as a static SVG that follows `currentColor`. Used by `@forgeron/ui` (pixel text, logo) and by the blueprint scenes.
- `apps/font`: the specimen and download site.

It holds no component, icon or shader: those stay in [forgeronsh/ui](https://github.com/forgeronsh/ui).

## Installing

Each release attaches the packed package to its [GitHub release](https://github.com/forgeronsh/font/releases), the same tarball npm receives:

```json
{
  "dependencies": {
    "@forgeron/font": "https://github.com/forgeronsh/font/releases/download/v0.2.0/forgeron-font-0.2.0.tgz"
  }
}
```

```ts
import { textSvg } from "@forgeron/font";

textSvg("Forgeron"); // <svg viewBox="0 0 … 7" fill="currentColor" …>
```

The font files are in the package (`@forgeron/font/fonts.css` declares them) and on [font.forgeron.sh](https://font.forgeron.sh).

## Getting started

```bash
./scripts/setup   # the tools of .prototools (proto), the packages (bun install) and the git hooks (pre-commit)
./scripts/check   # what the CI checks
```

Prerequisites, conventions and the full check are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Contributions go through pull requests to `main`. Read the [contributing guide](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md) first.

## Security

Found a vulnerability? Do not open a public issue: report it privately as the [security policy](SECURITY.md) explains.

## License

Apache-2.0. See [LICENSE](LICENSE).

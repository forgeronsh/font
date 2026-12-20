# font: instructions for agents

The Forgeron Pixel and Forgeron Text typefaces and their site

Run `./scripts/check` before every commit: the CI runs the same script, and the git hooks
(`pre-commit install`) run it before a push.

- Everything is in English: code, comments, documentation.
- Commit messages and pull request titles are Conventional Commits: they tell what a release holds and which number it takes.
- Never commit a secret. Pin exact versions and commit the lockfile.
- No GPL, AGPL or LGPL dependency: the dependency review of a pull request refuses them.
- `CLAUDE.md` is one line, `@AGENTS.md`: edit this file, not that one.

## Where things are

- `docs/`, once there is something to put in it: user documentation only, what ships with the product, so that the README stays short. Every record of the work (research, decisions, plans, product, architecture, missions) lives outside this repository, in the project's shared folder: never a file here.
- `packages/font` is `@forgeron/font` (the font files in `fonts/` with `fonts.css`, the glyph table and `textSvg`), the one copy of the faces; `scripts/fonts` builds the files (`bun scripts/fonts/build.ts`: Forgeron Pixel and Pixel Mono from the glyph table, Forgeron Text from Geist; pinned Python tools in `requirements.txt`, committed outputs); `apps/font` is the specimen and download site, served on `font.forgeron.sh` (Astro, deployed by the release workflow).
- `.prototools` the pinned versions of the tools (proto); `scripts/setup` installs them and the git hooks.
- `scripts/lint`, `scripts/test`, `scripts/build` the steps of the CI; `scripts/check` runs them all (the heavy tier). The CI runs a light tier on a pull request into a delivery branch (`delivery/*`) or a draft: `CHECK_TIER=light CHECK_BASE=<base branch> ./scripts/lint` and `./scripts/test` check the same locally; `scripts/banner.py` redraws `assets/banner.svg` and `assets/banner.png`.
- `.copier-answers.yml` the answers this repository was made from (`forgeronsh/template`, Copier). `copier update` brings the template's later versions; never edit the file by hand (skill `template`).

## TypeScript

- Bun is the package manager and runs the scripts; moon runs the tasks of each project (`moon.yml`). Versions are pinned in `.prototools` and the root `package.json`, exactly, with no `^` or `~`.
- `packages/*` are libraries, never compiled inside the workspace: `exports` points at `src/*.ts`; the published package is built by tsdown into `dist/` (`scripts/build`), and `publishConfig` holds the published exports. `apps/*` are deployables; an app never imports another app.
- A new package: a `package.json` (`"private": true`, `workspace:*` for the packages it imports), a `moon.yml`, a `tsconfig.json` that extends `@font/tsconfig/base.json`.
- A package imports only what its `package.json` declares (Bun's isolated install enforces it). Import rules are in `.dependency-cruiser.cjs`.
- Tests sit next to the code: `src/**/*.test.ts`, run by vitest.
- After a change: `bun run format` (oxfmt). `bun run check` is the whole check: types, lint, format, tests, knip, import rules.

## Releases

- `gh workflow run release.yml -f version=X.Y.Z` (add `-f dry_run=true` to rehearse): checks `ci-ok`, tags `vX.Y.Z`, publishes the GitHub release, attaches `forgeron-font-X.Y.Z.tgz`, publishes to npm (trusted publishing, `-f npm=false` to skip) and deploys `apps/font` to `font.forgeron.sh`. The repository keeps version `0.0.0`: a release is a tag, not a commit.
- Consumers install the tarball of the release: `https://github.com/forgeronsh/font/releases/download/vX.Y.Z/forgeron-font-X.Y.Z.tgz`.
- The site reads `@forgeron/ui` from its release tarball (`apps/font/package.json`); `@forgeron/icons` and `@forgeron/shaders`, which it needs, are pinned to release tarballs in the root `overrides` (and `@forgeron/font` to the workspace). Bump those URLs when they change. The header of the site always shows the logo as "forgeron / font".

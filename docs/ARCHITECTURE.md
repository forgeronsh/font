# Architecture

## Overview

The parts of font and how they depend on each other.

## Layout

| Path | What it holds |
| --- | --- |
| `packages/core/` | The domain, free of any runtime: the first package to replace with real code. |
| `packages/tsconfig/` | The compiler options every project extends. |
| `.moon/` | The workspace (projects), the toolchains and the tasks every project inherits (`typecheck`). |
| `docs/` | The documentation. |
| `scripts/` | `setup` prepares a clone; `lint`, `test` and `build` are the steps of the CI; `check` runs them all; `banner.py` draws the README banner; `github-settings` sets the repository's protections. |
| `.prototools` | The pinned versions of the tools, installed by proto. |
| `.github/` | CI, security analyses, releases, issue forms and pull request templates. |
| `.pre-commit-config.yaml` | The git hooks, run locally and in CI. |
| `.copier-answers.yml` | The answers this repository was made from; `copier update` reads them. |

## Rules

- `packages/*` never import an app: `.dependency-cruiser.cjs` checks it (`bun run deps`).
- A project imports only the packages its `package.json` declares.

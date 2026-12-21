# Contributing to tuicraft

Thanks for helping. This guide covers the setup, the rules every change follows, and how to add the two things people add most: blocks and adapters.

## Setup

You need:

- [Bun](https://bun.sh) at the version in the root `package.json` (`packageManager`). Bun is the only package manager used here.
- tmux, to run the end to end tests.
- Node 26 (optional), to try the CLI on Node.

```sh
git clone https://github.com/MajidRaimi/tuicraft.git
cd tuicraft
bun install
bun run dev
```

`bun run dev` starts [mprocs](https://github.com/pvolok/mprocs) with every process in `mprocs.yaml`: the website (`apps/web`) and the CLI in watch mode (`packages/tuicraft`).

## Scripts

Run these from the repo root.

| Command                  | What it does                                         |
| ------------------------ | ---------------------------------------------------- |
| `bun run dev`            | Everything in watch mode through mprocs              |
| `bun run build`          | Build every workspace with Turbo                     |
| `bun run test`           | Unit and render snapshot tests                       |
| `bun run typecheck`      | Strict TypeScript                                    |
| `bun run lint`           | Biome lint and format check                          |
| `bun run format`         | Biome format, writing changes                        |
| `bun run size`           | Build and enforce the bundle size budget             |
| `bun run check:comments` | Fail on any comment in `apps/` or `packages/` source |
| `bun run check`          | Biome, the comments gate, typecheck, tests and size  |

End to end tests run inside a real tmux server:

```sh
cd packages/tuicraft
bun run build
bun scripts/e2e-tmux.ts
```

## Rules for every change

- **No comments in code.** Not line comments, block comments, JSDoc or JSX comments. Name things so the code explains itself. CI runs `bun run check:comments` and fails on any comment. A shebang line is fine.
- **Biome is the formatter and linter.** Run `bun run format` before you push. CI runs `bunx biome ci .`.
- **Strict TypeScript.** No `any`, no non-null assertions.
- **Feature-first folders.** Code lives in `packages/tuicraft/src/features/<feature>/`. Shared helpers go in `src/shared/`. Features do not reach into each other's internals.
- **Small units.** One block per file, one adapter per file, small focused functions.
- **Size budget.** tuicraft's own code has a hard minified size budget. `bun run size` fails when it is exceeded.
- **Snapshots.** Render snapshots are taken at narrow, medium and wide widths in light and dark. When a change alters output on purpose, run `bun test --update-snapshots` in `packages/tuicraft` and review every snapshot diff before committing. CI never writes new snapshots, so a missing snapshot fails the build.

## Branches, commits and pull requests

- Branch names use `type/short-description` in kebab case: `feat/gauge-block`, `fix/tmux-focus`, `docs/spec-reference`.
- Commits and PR titles follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): description`. Common types: `feat`, `fix`, `docs`, `refactor`, `test`, `perf`, `ci`, `chore`. Use the feature as the scope: `feat(blocks): add gauge block`, `fix(adapters): wait for the tmux split`.
- Fill in the pull request checklist. Every PR runs CI on Linux and macOS.

## Adding a block

Blocks are OpenTUI React components that render one piece of an app.

1. Add the block's props schema to `leafProps` in `packages/tuicraft/src/features/spec/schema.ts`. Use `z.strictObject` so typos in a spec produce a clear error.
2. Create `packages/tuicraft/src/features/blocks/leaves/<name>.tsx`. It receives `{ props, data, source, context }` (see `LeafBlockProps` in `blocks/types.ts`) and draws with the colors in `context.theme`.
3. Register it in `leafRegistry` in `packages/tuicraft/src/features/blocks/registry.ts`.
4. If the block takes focus or sends text to the agent, add it to `FOCUSABLE_TYPES` in `blocks/types.ts` and `TWO_WAY_TYPES` in `spec/schema.ts`. Any text it can send must be listed by `trustItems` in `features/trust/fingerprint.ts`, so the user approves it before it runs.
5. Add render snapshot tests at narrow, medium and wide widths, in light and dark.
6. Document it on the website and in the agent skill, and use it in an example app if it fits.

## Adding an adapter

An adapter teaches tuicraft to open the sidecar beside the agent in one terminal or multiplexer.

1. Create `packages/tuicraft/src/features/adapters/<name>.ts` exporting an `AdapterFactory` (see `adapters/types.ts`). It implements `detect`, `originPane`, `openSplit`, `isAlive`, `focus` and `sendText`. Run every external command through the injected `exec`, never directly, so tests can fake it.
2. Add the name to `AdapterName` and the factory to `adapterFactories` in `adapters/detect.ts`, and place it in the detection priority list.
3. Use the helpers in `adapters/deliver.ts` to type text into the agent pane and confirm it arrived.
4. Unit test the exact commands it runs with a fake `exec`. If the multiplexer can run headless in CI, add an end to end test.
5. Add it to `tuicraft doctor`, the README and the docs.

## Releases

Maintainers release by bumping `version` in `packages/tuicraft/package.json`, merging to `main`, and pushing a matching tag:

```sh
git tag v0.1.0
git push origin v0.1.0
```

The `Release` workflow checks that the tag matches the package version, runs lint, the comments gate, typecheck, tests and the size budget, publishes to npm with provenance, and creates a GitHub release with generated notes. A tag with a prerelease suffix such as `v0.2.0-beta.1` publishes under the `next` dist-tag and is marked as a prerelease.

### Repository settings the workflows need

| Setting                                                                            | Why                                                                            |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Secret `NPM_TOKEN`: an npm granular access token with publish rights to `tuicraft` | `release.yml` publishes to npm with it                                         |
| Settings, Pages, Source: **GitHub Actions**                                        | `pages.yml` deploys the website                                                |
| Settings, Pages, Custom domain: `tuicraft.xyz`, then **Enforce HTTPS**             | Serves the site on its domain. DNS needs the GitHub Pages records for the apex |
| Settings, Security, **Private vulnerability reporting**: enabled                   | Lets people report vulnerabilities privately (see `SECURITY.md`)               |
| Settings, Environments, `npm`: add yourself as a required reviewer (optional)      | Makes every publish wait for a manual approval                                 |
| Branch protection on `main`: require the CI checks                                 | Keeps `main` green                                                             |

Dependabot version updates turn on from `.github/dependabot.yml` alone.

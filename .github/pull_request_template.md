## What and why

## How it was tested

## Checklist

- [ ] The PR title follows conventional commits (`feat(blocks): add gauge`) and the branch is named `type/short-description`
- [ ] Tests cover the change (`bun run test` passes)
- [ ] Render snapshots are updated on purpose (`bun test --update-snapshots`) and the diffs were reviewed
- [ ] No comments in code (`bun run check:comments` passes)
- [ ] `bunx biome ci .`, `bun run typecheck` and `bun run size` pass
- [ ] Docs, examples or the agent skill are updated if behaviour changed
- [ ] Apps that gain new commands, URLs, custom code or agent sends still go through the trust prompt

# Public npm / Bun Plan: `@tgstack/filters`

- **Source**: `packages/filters`
- **Tier**: 1 (Best standalone candidate)
- **Internal dependencies**: None

## Why publish
Pure-TypeScript AND/OR facet filter kit: query-string <-> typed expression <-> pure predicate, with saved views and match reasons.

## Publish checklist
- [ ] Write a dedicated `packages/filters/README.md` with query/expression/predicate examples.
- [ ] Add `license` (`Apache-2.0`), `keywords`, and `homepage` in `tools/publish-prep.mjs`.
- [ ] Emit `dist/*.js` + `dist/*.d.ts` for Node/tsc compatibility alongside Bun.
- [ ] Set `publishConfig: { "registry": "https://registry.npmjs.org", "access": "public" }`.
- [ ] Verify `bun add` and `npm publish --dry-run`.

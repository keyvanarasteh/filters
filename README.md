<p align="center">
  <img src="assets/cover.png" alt="@tgstack/filters" width="100%" />
</p>
<!-- COVER_IMAGE_PROMPT: Apple-style minimalist product hero cover (16:9, 1600x900) on a clean #F5F5F7 off-white background: centered bold tight-tracked SF Pro sans-serif title "@tgstack/filters" in #1D1D1F with subtle #86868B subtitle "AND/OR facet filters, AST, and predicates", and below it a minimalist vector geometric funnel and pill-shaped facet chips in #0071E3 Apple blue and #D2D2D7 hairlines, generous whitespace -->

# @tgstack/filters

[![PR checks](https://github.com/keyvanarasteh/filters/actions/workflows/pr.yml/badge.svg)](https://github.com/keyvanarasteh/filters/actions/workflows/pr.yml)
[![Publish](https://github.com/keyvanarasteh/filters/actions/workflows/publish.yml/badge.svg)](https://github.com/keyvanarasteh/filters/actions/workflows/publish.yml)
[![npm](https://img.shields.io/npm/v/@tgstack/filters.svg)](https://www.npmjs.com/package/@tgstack/filters)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![GitHub](https://img.shields.io/github/stars/keyvanarasteh/filters?style=flat)](https://github.com/keyvanarasteh/filters)

AND/OR facet filter kit: bidirectional query-string <-> typed expression <-> pure predicate, with saved views and match reasons.

## Why

Building URL-synced facet search UIs and server-side filter evaluators usually creates drift between query strings, ASTs, and predicates. @tgstack/filters unifies all three in pure TypeScript.

## Install

```bash
bun add @tgstack/filters
# or
npm install @tgstack/filters
```

## Abilities

| Module / Feature | Description |
| --- | --- |
| `Facet Expressions` | Typed AND/OR boolean expression AST |
| `Query-String Sync` | Bidirectional URLSearchParams serialization & parsing |
| `Pure Predicates` | Compile expressions to fast in-memory filter functions |
| `Saved Views & Reasons` | Persistable filter presets and human-readable match explanations |

## Development

```bash
bun install
bun run typecheck
bun run test
bun run build
```

## Publishing

```bash
npm login
npm publish --access public
```

Or trigger the **Publish Package** GitHub Actions workflow (`.github/workflows/publish.yml`) with npm Trusted Publishing (OIDC) or `NPM_TOKEN`.

## License

Apache-2.0 License. See [LICENSE](LICENSE).

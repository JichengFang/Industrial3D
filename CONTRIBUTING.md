# Contributing

Use the Node and pnpm versions in the README and install the lockfile with `pnpm install --frozen-lockfile`. Start the Model Lab with `pnpm dev`. Run lint, formatting, type checking, unit tests and the workspace build before opening a pull request.

When adding a generator, define its inputs, coordinate origin and mounted surface first. Check Three.js and its addons for existing geometry, math, control and rendering utilities. Add a sample config, document defaults and dimensions, verify behavior in the core tests and inspect a browser render. Models and site data should be original. Document any added dependency, copied code or asset and its license.

Use the issue forms for reproducible bugs and model proposals. Include the configuration and renderer information for visual problems. For visual changes, attach an actual screenshot and update the baseline with `pnpm capture:visual` after review in the reference environment. Run `pnpm test:visual` to verify it independently.

Treat breaking API changes according to Semantic Versioning. Add user-facing changes to the changelog. Publishing and deployment require explicit maintainer authorization.

Use the [release gates](docs/release-gates.md), [quality standards](docs/quality-standards.md), [visual guidelines](docs/visual-guidelines.md) and [benchmarks](docs/benchmarks.md) when planning release work. Update the current [acceptance report](docs/releases/README.md) with evidence and unresolved checks.

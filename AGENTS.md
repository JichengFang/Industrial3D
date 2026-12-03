# Industrial3D repository guide

Industrial3D generates industrial models from code and JSON for Three.js. The SDK is framework-independent. Keep industry-specific telemetry and business rules in consumers.

- Use strict TypeScript, Three.js and pnpm workspaces. Use Vue 3 and Vite in `apps/playground`, VitePress in `apps/docs`, and original examples in `examples`.
- Start with official Three.js primitives and addons. Check npm and upstream licenses before adopting another geometry or UI dependency. Record adoption in `docs/dependency-research.md` and notices. Keep Three.js a core peer.
- Use meters, a right-handed Y-up coordinate system, XZ ground, and degrees in public inputs. Document each model's local origin and mounting surfaces.
- Export small typed generators, declare parameters once, validate JSON at runtime, version configuration and preserve stable semantic part identifiers. Use English identifiers and document public methods.
- Dispose owned Three.js resources and reference-count shared GPU resources. Keep viewers and caller-owned objects outside SDK ownership.
- Use low-saturation industrial finishes, distinct real-world assemblies and original procedural geometry. Keep the default presentation free of external model and texture assets.
- For a new model, define its parameters, local space and mounting conventions first. Build it from reusable Three.js primitives, add an example and relevant bounds, validation and lifecycle tests, then capture a real render.
- Run the automated checks in [quality standards](docs/quality-standards.md), including `pnpm test:coverage`, browser tests and visual regression. Use the reference environment for visual tests and the release profile in [benchmarks](docs/benchmarks.md). Keep README, VitePress, changelog and docs aligned with the API.
- Follow Semantic Versioning. Get explicit maintainer authorization before publishing npm packages, pushing, creating public repositories or performing production deployments. Avoid speculative abstractions and duplicate infrastructure.

## Release development and approval

- Use [roadmap](docs/roadmap.md) for long-term scope and [release gates](docs/release-gates.md) for phase entry and exit. Before the maintainer accepts the current stage, keep later work to essential research or isolated experiments that leave the current delivery intact.
- Apply [quality standards](docs/quality-standards.md) and [visual guidelines](docs/visual-guidelines.md) to every model. Record version-specific performance and stability under the documented [benchmarks](docs/benchmarks.md). Keep failed checks and the recovery evidence.
- Update the current [release report](docs/releases/README.md) after every task. Separate not started, in development, implemented, automation passed, awaiting manual visual acceptance, accepted and blocked. Record gaps and unverified claims explicitly. Update [CHANGELOG.md](CHANGELOG.md) for relevant changes.
- Code completion, successful tests and a local package are separate from version acceptance. Record the maintainer's explicit final acceptance before declaring a stage complete. Obtain separate explicit authorization for package publishing, remote pushes or public deployment.

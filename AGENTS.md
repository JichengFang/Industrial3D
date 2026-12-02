# Industrial3D repository guide

Industrial3D generates industrial models from code and JSON for Three.js. The SDK is framework-independent. Keep industry-specific telemetry and business rules in consumers.

- Use strict TypeScript, Three.js and pnpm workspaces. Use Vue 3 and Vite in `apps/playground`, VitePress in `apps/docs`, and original examples in `examples`.
- Start with official Three.js primitives and addons. Check npm and upstream licenses before adopting another geometry or UI dependency. Record adoption in `docs/dependency-research.md` and notices. Keep Three.js a core peer.
- Use meters, a right-handed Y-up coordinate system, XZ ground, and degrees in public inputs. Document each model's local origin and mounting surfaces.
- Export small typed generators, declare parameters once, validate JSON at runtime, version configuration and preserve stable semantic part identifiers. Use English identifiers and document public methods.
- Dispose owned Three.js resources and reference-count shared GPU resources. Keep viewers and caller-owned objects outside SDK ownership.
- Use low-saturation industrial finishes, distinct real-world assemblies and original procedural geometry. Keep the default presentation free of external model and texture assets.
- For a new model, define its parameters, local space and mounting conventions first. Build it from reusable Three.js primitives, add an example and relevant bounds, validation and lifecycle tests, then capture a real render.
- Run pnpm lint, pnpm format:check, pnpm typecheck, pnpm test, pnpm build, pnpm test:browser and pnpm test:visual. Keep the API and documentation aligned.
- Follow Semantic Versioning. Get explicit maintainer authorization before publishing npm packages, pushing, creating public repositories or performing production deployments. Avoid speculative abstractions and duplicate infrastructure.

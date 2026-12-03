# Architecture

| Path                         | Responsibility                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `packages/core/src`          | Model contracts, schema validation, registry, primitive batches, finishes, resource ownership and the built-in generators |
| `apps/playground`            | Vue workbench and Three.js WebGL viewer                                                                                   |
| `apps/docs`                  | VitePress guides, schema-driven parameter tables and rendered reference images                                            |
| `examples`                   | Fictional industrial park, factory variations and a custom model registration                                             |
| `packages/core/tests`, `e2e` | Unit, interaction, visual and performance checks                                                                          |

## Model contract

Each builder resolves a named parameter schema, validates situations involving several fields, creates and names its parts, then returns a native Three.js group with snapshot bounds and anchors. Primitive configuration values use version 1 of the envelope. A registry validates the envelope and supplies the corresponding generator. It can register independently maintained models. Application model IDs can persist between loads and photovoltaic IDs are derived from row and column.

Parameters are declared once, with the TypeScript type inferred from that schema. Model Lab uses the schema for field grouping and controls. The documentation builds tables from the same definitions. Cross-field rules remain with the geometry they constrain.

The SDK uses Three.js as a peer dependency and exports ESM and declarations. Model code can run on the server for geometry or configuration inspection because pixel data is generated into typed arrays. The examples assemble native groups through the public SDK. The logistics campus places the office, warehouse, road, fence and tree models by their local conventions and owns their disposal.

## Geometry and resources

The factory batches cladding, trims, openings and roof elements by material. Facade bands remove spaces for correctly recessed openings. The gable ends use ExtrudeGeometry, and sloped sheets and seams run perpendicular to the ridge. For flat roofs, a clear horizontal mounting deck has its own local anchor and dimensions. Mounting checks the actual array bounds and margin independently along X and Z.

The solar array uses five batches for glass, backsheet, frame, supports and feet. Column pitch uses the module width and column gap. Row pitch accounts for projected module depth, row gap and support clearance. Color writes update the glass batch's instance-color attribute. The caller can map a Three.js intersection to a module ID on any of its batches.

Each model owns its instance buffers and materials. Models lease the shared unit box and parameterized cell textures. The last lease releases the shared object. The caller owns its scene and renderer. A composed example may explicitly own and dispose its child models.

## Viewer

WebGL 2 renders through Three.js, OrbitControls, TransformControls and RoomEnvironment. A ResizeObserver updates the viewport. Parameter edits are debounced, resources from the previous valid model are disposed after the replacement exists, and rendering schedules frames on demand. Cached shadow maps are updated when model geometry, transforms or lighting change. A fixed capture route is used by Playwright.

The documentation site builds independently and the root build assembles it under `/docs/` inside the Model Lab distribution. A single static host can serve both.

## Site elements

Office bays, warehouse docks and fence runs reuse material-batched boxes. Dock, fence and road anchors place scene components and expose their local coordinates. Road UVs keep aggregate texture density consistent in meters and live roads lease the same procedural map. Tree crowns reuse instanced native Three.js geometries and deterministically vary with the configured seed.

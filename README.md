# Industrial3D

**Industrial Models as Code.** Industrial3D is a TypeScript SDK for generating procedural buildings, photovoltaic equipment and site elements in Three.js. The SDK uses native Three.js objects and generates its geometry and textures from parameters.

[简体中文](README.zh-CN.md) · [Model reference](apps/docs/models/factory.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md)

![A fictional industrial solar park rendered by Industrial3D](apps/docs/public/models/industrial-park.png)

## Model Lab

Run the workbench locally with Node.js 22.13+ on the 22 LTS line or Node.js 24, and pnpm 11.3.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the Model Lab](http://127.0.0.1:5173/). The workbench opens in Simplified Chinese and remembers your choice in the header language selector. Search the catalog in Chinese or English, then pick a model and edit its parameters. Use the viewport to orbit, pan, zoom, transform the model, or select a solar array panel. Export versioned JSON or copy a TypeScript snippet. Run `pnpm dev:docs` for [the local documentation](http://127.0.0.1:5174/docs/).

A static build serves the lab at `/` and the reference at `/docs/`. Run `pnpm build` and serve `apps/playground/dist` at the host root. This repository has no public demo URL yet.

## Install the SDK

Pack the core SDK and install the tarball in your application.

```sh
# From the Industrial3D workspace
pnpm --filter @industrial3d/core pack

# From your application
pnpm add /path/to/industrial3d-core-0.3.0-alpha.1.tgz three@0.187.0
pnpm add -D @types/three@0.187.0
```

```ts
import { Scene } from 'three'
import { createFactory, createSolarArray, mountSolarArray } from '@industrial3d/core'

const scene = new Scene()
const factory = createFactory({ length: 54, width: 28, roofType: 'flat' }, 'hall-a')
const array = createSolarArray({ rows: 5, columns: 20, tilt: 12 }, 'hall-a-pv')

mountSolarArray(factory, array, { margin: 1 })
array.setPanelColor('r0c2', '#ce9463')
scene.add(factory.object3D)

// Persist the resolved configuration
const configJson = JSON.stringify(array.config)

// Release owned resources at teardown
array.dispose()
factory.dispose()
```

## Catalog

| Model                 | Capabilities                                                                | Preview                                                                                               |
| --------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Industrial factory    | Flat and gable roofs, facade bays, windows, loading door and standing seams | [Overall](apps/docs/public/models/factory.png) · [Detail](apps/docs/public/models/factory-detail.png) |
| Solar module          | Aluminum frame, procedural cell layout, tilt and optional stand             | [Module](apps/docs/public/models/solar-panel.png)                                                     |
| Solar array           | Instanced rows and columns, stable IDs, picking and runtime tinting         | [Array](apps/docs/public/models/solar-array.png)                                                      |
| Solar string inverter | Wall mount, heat sink and configurable underside connectors                 | [Inverter](apps/docs/public/models/solar-inverter.png)                                                |
| Solar DC combiner box | Hinged cabinet, rear mounting rails and configurable cable glands           | [Combiner](apps/docs/public/models/solar-combiner.png)                                                |
| Compact substation    | Three service compartments and louvered transformer doors                   | [Substation](apps/docs/public/models/compact-substation.png)                                          |
| Battery container     | Rack access doors, corner fittings and an end cooling module                | [Battery container](apps/docs/public/models/battery-container.png)                                    |
| Storage converter     | Multi-bay cabinets with a display and separate intake and exhaust grilles   | [Converter](apps/docs/public/models/storage-converter.png)                                            |
| DC fast charger       | Display and single or dual holstered cables                                 | [Charger](apps/docs/public/models/dc-charger.png)                                                     |
| Industrial solar park | Original example showing roof mounting, roads and landscape                 | [Park](apps/docs/public/models/industrial-park.png)                                                   |
| Office building       | Curtain-wall bays, lobby canopy and roof equipment                          | [Office](apps/docs/public/models/office.png)                                                          |
| Loading warehouse     | Numbered dock bays, door seals and optional canopy                          | [Warehouse](apps/docs/public/models/warehouse.png)                                                    |
| Gatehouse             | Framed service windows, staff door and optional front canopy                | [Gatehouse](apps/docs/public/models/guardhouse.png)                                                   |
| Steel parking canopy  | Rear columns, cantilever roof and individual bay anchors                    | [Canopy](apps/docs/public/models/parking-canopy.png)                                                  |
| Site road and fence   | Lane markings, sidewalks, pickets, walls and gate options                   | [Road](apps/docs/public/models/road.png) · [Fence](apps/docs/public/models/fence.png)                 |
| Landscape tree        | Seeded deciduous and conifer forms                                          | [Tree](apps/docs/public/models/tree.png)                                                              |
| Logistics campus      | Composition of the five v0.2 model types                                    | [Campus](apps/docs/public/models/logistics-campus.png)                                                |

Generators return `object3D`, `config`, model-local `bounds` and `anchors`, and `dispose()`. Public dimensions are in meters and angles in degrees. See the [coordinate and lifecycle guide](apps/docs/guide/conventions.md) and [custom generator example](examples/src/custom-model.ts).

Use [Scene JSON](apps/docs/guide/scenes.md) to compose registered models, align named anchors and mount solar arrays on flat factory roofs. Try the [rooftop workshop scene](examples/scenes/rooftop-workshop.json) in Model Lab.

Save the current model transforms and mount offsets with `JSON.stringify(scene.captureConfig())`, then reload the result with `createScene`.

The [rooftop PV installation](examples/scenes/rooftop-pv-installation.json) mounts a string inverter to the factory facade and a 40-module array to the roof.

The [energy station examples](apps/docs/guide/energy-stations.md) contain standalone scene JSON for photovoltaic generation, battery storage and EV charging. All three use the built-in registry.

Run `pnpm render:scenes .cache/scene-renders examples/scenes/pressure-campus.json` to render the 20-building pressure example to PNG. Pass multiple scene files to render them in one batch. [Batch rendering guide](apps/docs/guide/scenes.md#batch-rendering)

## Development

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:visual
pnpm test:performance
```

See [architecture](docs/architecture.md), [dependency research](docs/dependency-research.md) and [visual and performance verification](docs/verification.md). Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md).

The project uses the [MIT license](LICENSE), pending maintainer confirmation before the first public release. See [third-party notices](THIRD_PARTY_NOTICES.md).

See [release gates](docs/release-gates.md) and [acceptance reports](docs/releases/README.md) for the status of local candidates.

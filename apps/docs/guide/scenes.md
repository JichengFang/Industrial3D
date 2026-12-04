# Scene JSON

<script setup>
import serviceYardUrl from '../../../examples/scenes/service-yard.json?url'
import rooftopWorkshopUrl from '../../../examples/scenes/rooftop-workshop.json?url'
import pressureCampusUrl from '../../../examples/scenes/pressure-campus.json?url'
import pvInstallationUrl from '../../../examples/scenes/rooftop-pv-installation.json?url'
</script>

A scene file uses envelope version `1` and carries an ordered list of named models. Each entry embeds a versioned model configuration and can include a transform and a mount. The scene origin is `[0, 0, 0]`, with +Y up and the XZ plane at grade.

```json
{
  "version": 1,
  "id": "service-yard",
  "models": [
    {
      "model": { "version": 1, "type": "guardhouse", "id": "entrance", "parameters": {} },
      "transform": { "position": [3, 0, 2], "rotation": [0, 90, 0] }
    }
  ]
}
```

Position is measured in meters, rotation uses XYZ Euler angles in degrees and scale uses positive factors. Each transform field has three finite numbers. Omitted fields use the identity transform. Models without a mount use scene-local transforms and are direct children of the generated group. Mounted models inherit their parent's transform.

```ts
import { createModelRegistry, createScene } from '@industrial3d/core'

const registry = createModelRegistry()
const yard = createScene(jsonText, registry)
rendererScene.add(yard.object3D)
const booth = yard.getModel('entrance')
if (booth) booth.object3D.position.x += 2
const saved = JSON.stringify(yard.captureConfig())

// Detach the group and release the models it owns.
yard.dispose()
const reloaded = createScene(saved, registry)
rendererScene.add(reloaded.object3D)
```

`parseSceneConfig` checks the envelope, nested model config shapes and mount relationships. `createScene` validates model parameters, resolves anchors and roof geometry, and generates the scene using the provided registry. Register custom generators on that registry before loading their types. If creation fails, the SDK releases the models created during that load. Disposing the scene releases all its models, including mounted descendants.

`config` contains the resolved initial configuration with the generators' defaults filled in. `captureConfig()` returns version 1 configuration with the current model positions, rotations and scales, including offsets for mounted models. Edit model roots through their Three.js transform properties. Capture validates the existing hierarchy and roof constraints so an invalid placement produces a field-qualified error before saving.

Model transforms are captured in scene or parent space. The root group's placement, camera, lights and caller-added objects belong to the embedding application. The `bounds` snapshot describes the initial scene. To recompute live world bounds, use `new Box3().setFromObject(yard.object3D)`.

## Mounting models

Model IDs are unique within a scene. Set `mount.parentId` to the ID of another entry in the same file. Parents may appear anywhere in the list. Mounts may be nested and must form a hierarchy without cycles.

| Mount type   | Fields and placement                                                                                                                                                                                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anchor`     | Aligns the child's `sourceAnchor` (default `ground`) with the parent's `targetAnchor`. `transform.position` offsets that point along the parent's axes. The child's rotation and scale are applied about its source anchor. This mount constrains anchor position.                                   |
| `solar-roof` | Places a `solar-array` on a flat `factory` roof. `transform.position` uses X/Z offsets from the deck center, with Y equal to zero. The child uses zero rotation and unit scale. Its footprint must fit inside the deck with `margin` meters of clearance at the edges. The default margin is 0.35 m. |

Use the models' documentation for available anchors. Invalid references, anchor names and roof placements produce field-qualified errors. The roof constraint applies to a single array against the deck edges. Scene-wide collision and inter-array clearances are outside that check.

The Equipment service yard in Model Lab loads six models from <a :href="serviceYardUrl" download="service-yard.json">a scene JSON file</a>.

![Equipment service yard rendered from a scene JSON file](/models/service-yard.png)

The Rooftop workshop preset loads a <a :href="rooftopWorkshopUrl" download="rooftop-workshop.json">standalone scene JSON file</a> with a 70-module array mounted to the workshop and two trees positioned relative to the road endpoints.

![Rooftop workshop with solar modules on the flat deck and trees beside the road](/models/rooftop-workshop.png)

## Rooftop PV installation

The <a :href="pvInstallationUrl" download="rooftop-pv-installation.json">roof installation scene</a> places 40 modules on a factory roof and a [string inverter](../models/solar-inverter.md) on the wall beside the loading door. Its `anchor` mount aligns the inverter's rear `mounting` point to the facade using a parent-local offset. Load the JSON through `createScene` in the example above or batch render it using the command below.

![Roof installation with a wall-mounted string inverter beside the factory door](/models/rooftop-pv-installation.png)

The [energy station examples](energy-stations.md) extend this layout into a photovoltaic station and provide separate storage and charging stations.

## Batch rendering

Run this from the repository root after installing the workspace dependencies and Playwright's Chromium browser.

```sh
pnpm exec playwright install chromium
pnpm render:scenes .cache/scene-renders examples/scenes/service-yard.json examples/scenes/rooftop-workshop.json examples/scenes/pressure-campus.json
```

The command loads the files in order with the built-in model registry and writes one PNG per scene. Names use the input position and scene ID. Each image uses a fitted perspective view, the Light Industrial preset and a 1100 × 720 viewport at DPR 1. Existing output files are preserved. A failed input reports its filename, sets a nonzero exit status and lets subsequent inputs render.

The <a :href="pressureCampusUrl" download="pressure-campus.json">pressure campus scene</a> has 20 factories, 5,000 photovoltaic modules in 20 rooftop arrays, 200 trees and four roads.

![Pressure campus with 20 solar-roof factories and four planted avenues](/models/pressure-campus.png)

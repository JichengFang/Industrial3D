<script setup>
import photovoltaicUrl from '../../../examples/scenes/photovoltaic-station.json?url'
import storageUrl from '../../../examples/scenes/storage-station.json?url'
import chargingUrl from '../../../examples/scenes/charging-station.json?url'
</script>

# Energy station examples

Open **Energy stations** in Model Lab and select a preset, or download its scene JSON and load it into your Three.js project.

```ts
import { createModelRegistry, createScene } from '@industrial3d/core'

const station = createScene(sceneJsonText, createModelRegistry())
scene.add(station.object3D)
// Detach and release all scene-owned models when finished.
station.dispose()
```

## Photovoltaic station

The 152-module site combines arrays on the ground and the operations building roof. The [inverter](../models/solar-inverter.md) and [DC combiner box](../models/solar-combiner.md) use wall mounts. The [compact substation](../models/compact-substation.md) faces the maintenance road.

<a :href="photovoltaicUrl" download="photovoltaic-station.json">Download photovoltaic-station.json</a>

![Photovoltaic station with rooftop and ground arrays](/models/photovoltaic-station.png)

## Storage station

Two [battery containers](../models/battery-container.md) and two [storage converters](../models/storage-converter.md) sit inside the fenced service yard beside a compact substation.

<a :href="storageUrl" download="storage-station.json">Download storage-station.json</a>

![Storage station with battery storage containers, converters and perimeter fencing](/models/storage-station.png)

## Charging station

Six [DC chargers](../models/dc-charger.md) serve covered and open positions on paved aprons adjoining two access lanes. The three covered chargers attach to the canopy's named bay anchors.

<a :href="chargingUrl" download="charging-station.json">Download charging-station.json</a>

![Charging station with a canopy and two banks of chargers](/models/charging-station.png)

The examples provide equipment geometry and placement. Applications supply topology, telemetry and operational parameters.

To render the three files in one Chromium session, run this command from the repository root. [Batch rendering requirements](scenes.md#batch-rendering)

```sh
pnpm render:scenes .cache/energy-stations examples/scenes/photovoltaic-station.json examples/scenes/storage-station.json examples/scenes/charging-station.json
```

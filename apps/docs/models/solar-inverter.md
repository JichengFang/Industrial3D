<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Solar string inverter

A wall-mounted photovoltaic inverter with a two-part enclosure, status lenses, rear mounting rails and heat sink, and paired DC connectors below the housing.

![Solar string inverter with front status lenses](/models/solar-inverter.png)

```ts
import { createSolarInverter } from '@industrial3d/core'

const inverter = createSolarInverter({ dcInputs: 4 }, 'roof-inverter')
scene.add(inverter.object3D)
// Release the inverter when removing the installation.
inverter.dispose()
```

The origin and the `mounting` anchor are at the center of the rear mounting plane, Z = 0. The front faces +Z and the underside connectors face −Y. Place the mounting plane against the host's wall or rack surface. The inherited `ground` anchor is also at the origin for this wall-mounted model. Set the mounting height through the host transform.

The enclosure dimensions follow X (width), Y (height) and Z (depth). Bounds include the rear assembly, status lenses and underside connectors. Semantic part IDs include `enclosure/cover`, `mount/rail/0` and `connectors/dc/0/positive`. Geometry depicts a static installation. Electrical ratings, clearance rules and status data belong to the application.

The [rooftop PV installation](../guide/scenes.md#rooftop-pv-installation) shows how to mount the inverter and array with scene JSON.

![Rear cooling fins, mounting rails and underside connectors](/models/solar-inverter-rear.png)

<ParameterTable model="solar-inverter" />

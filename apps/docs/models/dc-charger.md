<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# DC fast charger

A ground-mounted fast charging cabinet with a display, card-reader plate and parked charging cables.

![DC fast charger](/models/dc-charger.png)

```ts
import { createDcCharger } from '@industrial3d/core'

const device = createDcCharger({ connectors: 'dual' }, 'charging-pedestal')
scene.add(device.object3D)
// Detach and release the device when the scene closes.
device.dispose()
```

The `ground` anchor and origin sit under the midpoint of the mounting plate at Y = 0. The display faces +Z and supplies the `interface` anchor. The `single` option keeps the +X holster and cable. The `dual` option adds the −X assembly. Bounds include the cable loops. Stable part IDs include `interface/display` and `connector/right/cable`.

See the [energy station examples](../guide/energy-stations.md) for a complete composition using scene JSON.

<ParameterTable model="dc-charger" />

<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Battery storage container

A skid-mounted battery enclosure with individual rack doors, corner fittings, rear ribs and an end cooling module.

![Battery storage container](/models/battery-container.png)

```ts
import { createBatteryContainer } from '@industrial3d/core'

const device = createBatteryContainer({ rackDoors: 4 }, 'battery-block')
scene.add(device.object3D)
// Detach and release the device when the scene closes.
device.dispose()
```

The origin is at ground level under the center of the base. Container length follows X. The `service` anchor is at the +Z access side, while the `cooling` anchor sits on the grille face at the +X end. The bounds include the protruding cooling module and door hardware. Rack part IDs include `rack/0/door` and `rack/0/latch`.

See the [energy station examples](../guide/energy-stations.md) for a complete composition using scene JSON.

<ParameterTable model="battery-container" />

<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Storage power converter

A ground-mounted storage PCS with a common equipment base, a control bay and louvered intake and exhaust panels.

![Storage power converter](/models/storage-converter.png)

```ts
import { createStorageConverter } from '@industrial3d/core'

const device = createStorageConverter({ bays: 3 }, 'power-converter')
scene.add(device.object3D)
// Detach and release the device when the scene closes.
device.dispose()
```

The origin is centered on the mounting plane at Y = 0. Individual bays run along X. `bays × bayWidth` gives the cabinet width. Bounds also include the top cap and base extensions. The `service` anchor marks the +Z operating side. Stable part IDs include `bay/0/control/display` and `bay/1/intake/backing`.

See the [energy station examples](../guide/energy-stations.md) for a complete composition using scene JSON.

<ParameterTable model="storage-converter" />

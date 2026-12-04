<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Compact substation

A compact box substation with three service compartments, paired louvered transformer doors and a concrete plinth.

![Compact substation](/models/compact-substation.png)

```ts
import { createCompactSubstation } from '@industrial3d/core'

const device = createCompactSubstation({ length: 4.8 }, 'grid-substation')
scene.add(device.object3D)
// Detach and release the device when the scene closes.
device.dispose()
```

The origin and `ground` anchor sit under the center of the plinth at Y = 0. The housing length follows X. The doors and `service` anchor face +Z. The bounds include the plinth and overhanging roof cap. Stable part IDs include `switchgear/door`, `transformer/left/door` and `distribution/door`.

See the [energy station examples](../guide/energy-stations.md) for a complete composition using scene JSON.

<ParameterTable model="compact-substation" />

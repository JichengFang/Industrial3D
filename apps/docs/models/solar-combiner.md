<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Solar DC combiner box

A wall-mounted photovoltaic combiner box with a gasketed access door, rear mounting rails and two rows of underside cable glands.

![Solar DC combiner box](/models/solar-combiner.png)

```ts
import { createSolarCombiner } from '@industrial3d/core'

const device = createSolarCombiner({ stringInputs: 6 }, 'roof-combiner')
scene.add(device.object3D)
// Detach and release the device when the scene closes.
device.dispose()
```

The `mounting` anchor is at the origin on the rear installation plane, Z = 0. The closed door faces +Z and the glands face −Y. `stringInputs` counts visible input glands. Two output glands are always present. Bounds include the rails, handle and glands. Part IDs include `door/leaf`, `glands/input/0` and `glands/output/0`.

See the [energy station examples](../guide/energy-stations.md) for a complete composition using scene JSON.

<ParameterTable model="solar-combiner" />

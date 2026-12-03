<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Gatehouse

A one-story yard gatehouse with a concrete base, framed service glazing along +Z and +X, a staff door and a metal roof that can shelter the front threshold.

![Procedural gatehouse](/models/guardhouse.png)

```ts
import { createGuardhouse } from '@industrial3d/core'

const booth = createGuardhouse({ length: 4, width: 3, frontCanopy: false }, 'west-gate')
scene.add(booth.object3D)
```

The `ground` origin is the center of the concrete base at Y = 0. Length follows X and depth follows Z. The `entrance` anchor is at the staff door threshold on +Z. The `serviceWindow` anchor is at the center of the front window sill. Both anchors are local coordinates. The roof overhang is included in the bounds. The door and glazing are static.

<ParameterTable model="guardhouse" />

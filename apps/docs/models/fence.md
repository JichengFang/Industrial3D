<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Perimeter fence

A straight perimeter element with steel pickets or precast concrete panels. An optional centered double-leaf gate is modeled in its closed position.

![Steel picket fence with gate](/models/fence.png)

![Precast concrete perimeter wall](/models/fence-wall.png)

```ts
import { createFence } from '@industrial3d/core'

const fence = createFence({ length: 26, gateWidth: 4.5 }, 'yard-fence')
scene.add(fence.object3D)
```

The fence runs along X. Its `start` and `end` anchors mark the endpoint post centerlines at grade. The optional `gate` anchor sits at the center of the clear opening. Physical footings project beyond the centerline anchors. To avoid overlapping posts at a corner, check the physical bounds when arranging neighboring runs.

<ParameterTable model="fence" />

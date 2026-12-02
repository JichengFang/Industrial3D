<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Site road

A straight modular road with tiled procedural asphalt, lane markings and optional raised sidewalks and a pedestrian crossing.

![Two-lane site road with a pedestrian crossing](/models/road.png)

```ts
import { createRoad } from '@industrial3d/core'

const road = createRoad({ length: 28, lanes: 2, crossing: false }, 'north-road')
scene.add(road.object3D)
```

The centerline follows X and the asphalt surface is at Y = 0. Use `start` and `end` to align compatible straight segments. Pavement width is lane count times lane width plus two shoulders. Sidewalks add their width on both sides of the pavement. Rotation and intersection placement belong to the scene.

<ParameterTable model="road" />

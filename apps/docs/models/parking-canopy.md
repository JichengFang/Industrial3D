<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Steel parking canopy

A single row of covered spaces with rear steel columns, cantilever arms, diagonal braces, a standing-seam roof and a rear gutter. Vehicles enter along the open +Z side.

![Procedural steel parking canopy](/models/parking-canopy.png)

```ts
import { createParkingCanopy } from '@industrial3d/core'

const canopy = createParkingCanopy({ bays: 5, bayWidth: 2.8, pitch: 6 }, 'staff-parking')
scene.add(canopy.object3D)
```

The `ground` origin is at the center of the roof plan projected onto Y = 0. Bays run along X, depth follows Z, and the roof rises toward +Z. Anchors `bay/0` through `bay/(bays-1)` mark the bay centers on the ground plane, numbered from −X. The concrete feet sit on Y = 0. The clearance parameter sets a lower bound for the underside of roof framing above the parking area. Paving, paint and vehicle geometry belong to the surrounding scene.

<ParameterTable model="parking-canopy" />

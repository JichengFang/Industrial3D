<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Loading warehouse

A low-rise distribution hall with a raised loading platform, sectional doors, dock seals, bollards and an optional continuous canopy.

![Distribution warehouse with six loading docks](/models/warehouse.png)

```ts
import { createWarehouse } from '@industrial3d/core'

const hall = createWarehouse({ length: 54, width: 24, docks: 8 }, 'distribution-a')
scene.add(hall.object3D)

const dockWorld = hall.object3D.localToWorld(hall.anchors['dock/3'].clone())
```

The building is centered on XZ at grade and its loading elevation faces +Z. Dock IDs start at `dock/0` and run along +X. Dock anchors sit 1.02 m above grade. Each bay must fit the door width and at least 1.05 m of spacing, with 2 m kept at each end. The canopy projects beyond the wall footprint.

<ParameterTable model="warehouse" />

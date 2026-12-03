<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Solar module

Framed photovoltaic glass with procedural cells, a backsheet and an optional mounting stand.

![Framed photovoltaic module](/models/solar-panel.png)

## Parameters

<ParameterTable model="solar-panel" />

## API

```ts
import { createSolarPanel } from '@industrial3d/core'

const moduleModel = createSolarPanel({ tilt: 27, orientation: 'landscape' }, 'module-a')
scene.add(moduleModel.object3D)
```

```json
{
  "version": 1,
  "type": "solar-panel",
  "id": "module-a",
  "parameters": { "tilt": 27, "orientation": "landscape" }
}
```

The origin lies on the XZ mounting plane directly below the center of the panel. Portrait maps the long edge to Z. Landscape maps it to X and rotates the logical cell grid. The stand sits on Y = 0 and raises the low edge by `clearance`. With no stand the lowest corner is at Y = 0. Tilt rises toward +Z.

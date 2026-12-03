<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Solar array

Regular photovoltaic grid, rendered as five instanced batches. All frame and stand instances carry their module ID. Cell color updates touch only the corresponding glass instance.

![Regular photovoltaic array](/models/solar-array.png)

## Parameters

<ParameterTable model="solar-array" />

## API

```ts
import { createFactory, createSolarArray, mountSolarArray } from '@industrial3d/core'

const roof = createFactory({ roofType: 'flat' }, 'hall-a')
const array = createSolarArray({ rows: 4, columns: 12, tilt: 12 }, 'roof-pv')
mountSolarArray(roof, array, { margin: 1 })
array.setPanelColor('r0c3', '#d08a50')
array.setPanelColors([
  ['r1c2', '#74a194'],
  ['r1c3', '#aa7653'],
])
array.resetPanelColors('r0c3')
scene.add(roof.object3D)
```

```json
{
  "version": 1,
  "type": "solar-array",
  "id": "roof-pv",
  "parameters": { "rows": 4, "columns": 12, "tilt": 12 }
}
```

IDs are zero-based row and column pairs, such as `r0c3`. The numeric index is row-major and can change when the column count changes. `getPanel()` returns local metadata. `panelFromIntersection()` maps a Three.js raycast hit to the corresponding module. Runtime colors are transient and can hold caller-owned status values.

The origin lies on the XZ mounting plane at the center of the grid of panel centers. Columns advance along +X and rows along +Z. Row gap sets the minimum clear space between projected modules. For steep, narrow modules, support feet can become shorter to fit the same module and rows can spread further to clear neighboring mounts. `getSolarArrayFootprint` reports the projected dimensions including supports. Roof mounting requires a flat deck and checks the footprint against both deck axes before moving the array. Dimensions are unsigned and unaffected by the factory's world rotation. The array remains independently owned after mounting.

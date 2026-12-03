<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Industrial factory

Layered logistics and manufacturing buildings with a flat deck or gable roof. Openings are recessed into a segmented corrugated facade. Trim, flashings, window mullions and door seams have distinct geometry.

![Gable workshop](/models/factory.png)

![Facade and loading detail](/models/factory-detail.png)

## Parameters

<ParameterTable model="factory" />

## API

```ts
import { createFactory } from '@industrial3d/core'

const factory = createFactory({ length: 64, width: 32, height: 9, roofType: 'flat' }, 'hall-a')
scene.add(factory.object3D)
```

```json
{
  "version": 1,
  "type": "factory",
  "id": "hall-a",
  "parameters": { "length": 64, "width": 32, "height": 9, "roofType": "flat" }
}
```

The local origin is at ground level in the center of the floor, with the loading facade facing +Z. Length follows X and width follows Z. Height measures the eave. Gable rise is half the width times the tangent of the pitch. Overhang and trim extend beyond the wall dimensions. Excessive door widths or heights produce a field-qualified error. Window spacing and retained openings adapt to each facade. The flat deck is available through `roofDeck` and `anchors.roofDeck`. Gables provide `anchors.ridge`.

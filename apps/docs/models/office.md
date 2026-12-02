<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Office building

A centered multi-story office with recessed glass bays, contrasting horizontal bands and a sheltered ground-floor lobby. An optional mechanical enclosure sits on the roof.

![Procedural office building](/models/office.png)

```ts
import { createOffice } from '@industrial3d/core'

const office = createOffice({ length: 22, width: 14, floors: 3 }, 'office-a')
scene.add(office.object3D)
```

The ground anchor is at the center of the footprint. Length follows X, depth follows Z and the lobby faces +Z. The `entrance` anchor marks the lobby threshold. The `roof` anchor marks the deck center and does not imply clearance from rooftop equipment. Bay counts adapt as the target bay width changes.

<ParameterTable model="office" />

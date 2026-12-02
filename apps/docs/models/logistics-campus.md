# Logistics campus

A fictional distribution campus combining the office, warehouse, road, fence and tree generators. The west perimeter leaves a clear opening for the main avenue. The campus also includes a loading court, office parking and planted verges. In Model Lab, use the example selector to compare the landscaped and open layouts.

![Logistics campus assembled from public SDK generators](/models/logistics-campus.png)

The complete example is in `examples/src/logistics-campus.ts`. Copy it into an SDK project to use this scene or adapt its placements.

```ts
import { createLogisticsCampus } from './logistics-campus.js'

const campus = createLogisticsCampus({ perimeter: true, landscaping: true }, 'distribution-campus')
scene.add(campus.object3D)
```

Both options default to true. Anchors identify the loading court and south gate center. The example owns and disposes the models it creates.

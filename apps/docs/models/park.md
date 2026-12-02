# Industrial solar park

The fictional example combines three halls, two arrays of 224 and 203 panels, access roads, parking bays and procedural trees. The site uses only files and geometry from this repository.

![Industrial solar park](/models/industrial-park.png)

The example lives in `examples/src/index.ts` in the repository. Copy that source with its SDK imports into your project, or open the Model Lab and choose **Industrial solar park**.

```ts
import { createIndustrialPark } from './industrial-park.js'

const park = createIndustrialPark({ trees: true, rooftopSolar: true }, 'demo-site')
scene.add(park.object3D)
```

```json
{
  "version": 1,
  "type": "industrial-park",
  "id": "demo-site",
  "parameters": { "trees": true, "rooftopSolar": true }
}
```

Both boolean parameters default to `true`. The park owns its component models. Dispose the park once when clearing the scene.

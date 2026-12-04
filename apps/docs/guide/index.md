# Quick start

The SDK returns native Three.js groups, local bounds, semantic anchors and versioned configuration. It works in Node for geometry generation and in browsers with a renderer of your choice.

```sh
# In this repository
pnpm install --frozen-lockfile
pnpm --filter @industrial3d/core pack
# In a consuming project, point to the resulting tarball
pnpm add /path/to/industrial3d-core-0.3.0-alpha.1.tgz three@0.187.0
pnpm add -D @types/three@0.187.0
```

```ts
import { Scene } from 'three'
import { createFactory, createModelRegistry } from '@industrial3d/core'

const scene = new Scene()
const factory = createFactory({ length: 54, roofType: 'gable', roofSlope: 11 }, 'hall-a')
scene.add(factory.object3D)

const saved = JSON.stringify(factory.config)
const restored = createModelRegistry().create(saved)
restored.dispose()
factory.dispose()
```

Run `pnpm dev` in this repository to open the Model Lab. Run `pnpm dev:docs` to serve this documentation in development.

See [Scene JSON](scenes.md) to save and load a composition of multiple models.

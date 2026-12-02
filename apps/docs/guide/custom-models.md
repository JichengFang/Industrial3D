# Custom models

A generator declares a type, parameter schema and synchronous creation function. Reuse `buildModel` to assign model metadata and release owned resources if generation fails. A custom registry can include the built-ins and any number of independently registered generators.

```ts
import { BoxGeometry, Mesh, Vector3 } from 'three'
import {
  buildModel,
  createIndustrialMaterial,
  createModelRegistry,
  defineParameters,
  resolveParameters,
} from '@industrial3d/core'

const parameters = defineParameters({
  height: {
    kind: 'number',
    label: 'Height',
    description: 'Height above grade.',
    group: 'Dimensions',
    default: 1.1,
    min: 0.2,
    max: 3,
    step: 0.1,
    unit: 'm',
  },
})

const registry = createModelRegistry().register({
  type: 'bollard',
  parameters,
  create(input, id) {
    const options = resolveParameters(parameters, input)
    return buildModel('bollard', id, options, (root, resources) => {
      const geometry = resources.own(new BoxGeometry(0.16, options.height, 0.16))
      const material = resources.own(createIndustrialMaterial('paintedMetal', '#bd934c'))
      const post = new Mesh(geometry, material)
      post.position.y = options.height / 2
      post.userData.partId = 'post'
      root.add(post)
      return { top: new Vector3(0, options.height, 0) }
    })
  },
})

const bollard = registry.create({
  version: 1,
  type: 'bollard',
  id: 'gate-post',
  parameters: { height: 1.2 },
})
```

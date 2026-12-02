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

export const customRegistry = createModelRegistry().register({
  type: 'bollard',
  parameters,
  create(input, id) {
    const options = resolveParameters(parameters, input)
    return buildModel('bollard', id, options, (group, resources) => {
      const mesh = new Mesh(
        resources.own(new BoxGeometry(0.16, options.height, 0.16)),
        resources.own(createIndustrialMaterial('paintedMetal', '#bd934c')),
      )
      mesh.position.y = options.height / 2
      mesh.userData.partId = 'post'
      group.add(mesh)
      return { top: new Vector3(0, options.height, 0) }
    })
  },
})

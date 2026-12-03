import { Vector3 } from 'three'
import { BoxBatches, dimensionTolerance } from '../geometry.js'
import { createIndustrialMaterial } from '../materials.js'
import { buildModel } from '../model.js'
import { defineParameters, ModelConfigError, resolveParameters } from '../parameters.js'
import type { OptionsOf } from '../types.js'

export const fenceParameters = defineParameters({
  length: {
    kind: 'number',
    label: 'Length',
    description: 'Fence length along X between the endpoint posts.',
    group: 'Dimensions',
    default: 19,
    min: 4,
    max: 100,
    step: 0.5,
    unit: 'm',
  },
  height: {
    kind: 'number',
    label: 'Fence height',
    description: 'Height from grade to the top of the fence posts.',
    group: 'Dimensions',
    default: 2.15,
    min: 1,
    max: 4,
    step: 0.05,
    unit: 'm',
  },
  postSpacing: {
    kind: 'number',
    label: 'Maximum post spacing',
    description: 'Longer runs are evenly divided into bays no wider than this distance.',
    group: 'Layout',
    default: 2.5,
    min: 1.2,
    max: 4,
    step: 0.1,
    unit: 'm',
  },
  style: {
    kind: 'select',
    label: 'Fence type',
    description: 'Steel pickets or a precast concrete perimeter wall.',
    group: 'Layout',
    default: 'picket',
    options: ['picket', 'solid'],
  },
  gate: {
    kind: 'boolean',
    label: 'Center gate',
    description: 'Adds a static double-leaf steel gate in the middle.',
    group: 'Layout',
    default: true,
  },
  gateWidth: {
    kind: 'number',
    label: 'Gate width',
    description: 'Clear distance between the center gate posts.',
    group: 'Layout',
    default: 3.8,
    min: 2.25,
    max: 9,
    step: 0.05,
    unit: 'm',
  },
  finishColor: {
    kind: 'color',
    label: 'Panel color',
    description: 'Paint color applied to the fence panels or wall.',
    group: 'Finishes',
    default: '#75827b',
  },
})

export type FenceOptions = OptionsOf<typeof fenceParameters>

/** Create an X-aligned perimeter segment with endpoints and gate measured at grade. */
export function createFence(options?: Partial<FenceOptions>, id?: string) {
  return generateFence(options, id)
}

export function generateFence(input?: unknown, id?: string) {
  const p = resolveParameters(fenceParameters, input)
  const half = p.length / 2
  const gatePostWidth = 0.16
  const gateEdge = (p.gateWidth + gatePostWidth) / 2
  if (p.gate && p.length - 2 * gateEdge + dimensionTolerance < 1.5) {
    throw new ModelConfigError(
      'gateWidth',
      'Leave at least 0.75 m of fence on either side of the gate',
    )
  }
  return buildModel('fence', id, p, (root, resources) => {
    const batches = new BoxBatches(root, resources, {
      metal: {
        material: resources.own(
          createIndustrialMaterial(
            'galvanizedSteel',
            p.style === 'picket' ? p.finishColor : '#64706b',
          ),
        ),
      },
      picket: {
        material: resources.own(
          createIndustrialMaterial(
            'galvanizedSteel',
            p.style === 'picket' ? p.finishColor : '#64706b',
          ),
        ),
        castShadow: false,
      },
      wall: { material: resources.own(createIndustrialMaterial('concrete', p.finishColor)) },
      footing: { material: resources.own(createIndustrialMaterial('concrete', '#a19b90')) },
      cap: { material: resources.own(createIndustrialMaterial('galvanizedSteel', '#484f4d')) },
    })
    const postWidth = p.style === 'solid' ? 0.23 : 0.115
    function post(x: number, id: string, gate = false) {
      const width = gate ? gatePostWidth : postWidth
      batches.add(
        p.style === 'solid' && !gate ? 'wall' : 'metal',
        [width, p.height - 0.04, width],
        [x, (p.height - 0.04) / 2, 0],
        id,
      )
      batches.add('footing', [width + 0.18, 0.14, width + 0.18], [x, 0.07, 0], id + '/footing')
      batches.add(
        'cap',
        [width + 0.027, 0.045, width + 0.027],
        [x, p.height - 0.0225, 0],
        id + '/cap',
      )
    }
    function infill(start: number, end: number, id: string) {
      const width = end - start
      const center = (start + end) / 2
      for (const y of [p.height * 0.29, p.height * 0.79]) {
        batches.add('metal', [width, 0.064, 0.055], [center, y, 0], id + '/rail')
      }
      const pickets = Math.max(1, Math.floor(width / 0.16))
      for (let i = 0; i < pickets; i++) {
        const x = start + ((i + 0.5) * width) / pickets
        batches.add(
          'picket',
          [0.028, p.height - 0.24, 0.032],
          [x, p.height / 2 + 0.027, 0.023],
          id + '/picket/' + i,
        )
      }
    }
    function run(start: number, end: number, id: string, gateAt?: 'start' | 'end') {
      const bays = Math.ceil((end - start) / p.postSpacing)
      const pitch = (end - start) / bays
      for (let bay = 0; bay <= bays; bay++) {
        const x = start + bay * pitch
        const isGatePost = (gateAt === 'start' && bay === 0) || (gateAt === 'end' && bay === bays)
        post(x, id + '/post/' + bay, isGatePost)
        if (bay === bays) continue
        const part = id + '/bay/' + bay
        if (p.style === 'solid') {
          const w = pitch - postWidth * 0.76
          batches.add(
            'wall',
            [w, p.height - 0.25, 0.16],
            [x + pitch / 2, (p.height - 0.09) / 2, 0],
            part + '/panel',
          )
          batches.add(
            'footing',
            [w, 0.12, 0.21],
            [x + pitch / 2, p.height - 0.15, 0],
            part + '/coping',
          )
        } else {
          infill(x + 0.055, x + pitch - 0.055, part)
        }
      }
    }
    run(-half, p.gate ? -gateEdge : half, 'left', p.gate ? 'end' : undefined)
    if (p.gate) {
      run(gateEdge, half, 'right', 'start')
      for (const sign of [-1, 1]) {
        const start = sign < 0 ? -gateEdge + 0.092 : 0.035
        const end = sign < 0 ? -0.035 : gateEdge - 0.092
        const leaf = sign < 0 ? 'gate/left' : 'gate/right'
        infill(start, end, leaf)
        for (const x of [start, end])
          batches.add(
            'metal',
            [0.072, p.height - 0.22, 0.075],
            [x, p.height / 2 + 0.01, 0],
            leaf + '/stile',
          )
      }
      batches.add('cap', [0.24, 0.08, 0.092], [0, p.height * 0.5, 0.048], 'gate/latch')
    }
    batches.flush()
    return {
      start: new Vector3(-half, 0, 0),
      end: new Vector3(half, 0, 0),
      ...(p.gate ? { gate: new Vector3(0, 0, 0) } : {}),
    }
  })
}

<script setup>
import ParameterTable from '../.vitepress/ParameterTable.vue'
</script>

# Landscape tree

A procedural tree with instanced crown geometry, a tapered trunk and seeded variation. Choose a branching deciduous form or a compact tiered conifer.

![Deciduous verge tree](/models/tree.png)

![Evergreen screen tree](/models/tree-conifer.png)

```ts
import { createTree } from '@industrial3d/core'

const tree = createTree({ habit: 'conifer', height: 7, seed: 63 }, 'screen-a')
scene.add(tree.object3D)
```

The trunk foot is at the origin on the XZ plane, with the `top` anchor at the configured height. Crown width is a target spread. Check actual bounds for tightly spaced planting. Every generated tree can be located and disposed independently.

<ParameterTable model="tree" />

# Scene JSON

A scene file uses envelope version `1` and carries an ordered list of named models. Each entry embeds a versioned model configuration, with an optional transform. The scene origin is `[0, 0, 0]`, with +Y up and the XZ plane at grade.

```json
{
  "version": 1,
  "id": "service-yard",
  "models": [
    {
      "model": { "version": 1, "type": "guardhouse", "id": "entrance", "parameters": {} },
      "transform": { "position": [3, 0, 2], "rotation": [0, 90, 0] }
    }
  ]
}
```

Position is measured in meters, rotation uses XYZ Euler angles in degrees and scale uses positive factors. Each transform field has three finite numbers. Omitted fields use the identity transform. Model IDs are unique within a scene. Models are direct children of the generated group and use scene-local transforms.

```ts
import { createModelRegistry, createScene } from '@industrial3d/core'

const yard = createScene(jsonText, createModelRegistry())
rendererScene.add(yard.object3D)
const booth = yard.getModel('entrance')
const saved = JSON.stringify(yard.config)

// Detach the group and release the models it owns.
yard.dispose()
```

`parseSceneConfig` checks the envelope and nested model config shapes. `createScene` validates model parameters and generates the scene using the provided registry. Register custom generators on that registry before loading their types. If generation fails, the SDK releases the models created during that load.

`config` is the resolved build configuration, with the generators' defaults filled in. Saving it recreates the initial scene. Direct edits to Three.js objects are runtime changes. The returned bounds describe the initial scene in its local coordinates. Callers manage their renderer, camera, lights and any extra objects they add.

The Equipment service yard in Model Lab loads six models from a scene JSON file.

![Equipment service yard rendered from a scene JSON file](/models/service-yard.png)

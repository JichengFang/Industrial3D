# Verification

## Visual reference

The committed PNGs were rendered in Chromium through real Three.js WebGL 2 calls. The reference uses the Light Industrial preset, fixed camera framing, device scale factor 1 and a 1100 × 720 viewport. Playwright launches Chromium 149.0.7827.55 through ANGLE SwiftShader on Windows. Small pixel differences are allowed for rendering variation, and GPU or browser changes may require a new comparison.

| Scene                 | Evidence                                                              |
| --------------------- | --------------------------------------------------------------------- |
| Factory overall       | [factory.png](../apps/docs/public/models/factory.png)                 |
| Factory facade detail | [factory-detail.png](../apps/docs/public/models/factory-detail.png)   |
| Solar module close-up | [solar-panel.png](../apps/docs/public/models/solar-panel.png)         |
| Standard array        | [solar-array.png](../apps/docs/public/models/solar-array.png)         |
| Industrial solar park | [industrial-park.png](../apps/docs/public/models/industrial-park.png) |

Desktop and phone layouts were checked in Chromium. Visual inspection checked the loading door and window recesses, roof and cladding edges, photovoltaic cell pattern, module spacing, and site composition. Ground depth precision and road geometry were adjusted after examining the first park render.

Run `pnpm test:visual` for comparison or `pnpm capture:visual` to write approved new references. Browser interaction tests exercise configuration round trips, camera and lighting controls, real panel picking and tinting, repeated regeneration, and the 390 px mobile layout.

## Performance sample

Measured on Windows build 10.0.26300 with an AMD Ryzen 7 9700X and Chromium 149.0.7827.55 through ANGLE Vulkan SwiftShader. The browser used a 1100 × 720 canvas, pixel ratio 1, and the default light preset. The benchmark synchronizes the graphics context after each frame while orbiting. Shadow maps are cached during orbit. This is a headless software-rendering sample. Hardware GPUs and first frames with a shadow update can differ.

| Scene                 | PV modules | Sample frames | Draw calls | Triangles | Geometries / textures | Measured FPS |
| --------------------- | ---------: | ------------: | ---------: | --------: | --------------------: | -----------: |
| Standard array        |         50 |            45 |          7 |     9,602 |                 3 / 5 |        16.42 |
| Large array           |     10,000 |            12 |          7 | 1,920,002 |                 3 / 5 |         5.64 |
| Industrial solar park |        427 |            45 |         63 |   125,224 |                 5 / 5 |        11.89 |

Run `pnpm test:performance` to repeat the sample. The numbers describe the tested environment and options. The 10,000-module run demonstrates bounded draw calls and still incurs a high triangle count. Per-module LOD and hardware profiling remain future work.

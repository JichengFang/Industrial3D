# Verification

These records preserve the original development samples. Formal results and missing gates are listed in the [release reports](releases/README.md). The [benchmark specification](benchmarks.md) defines the 1080p release profile separately.

## Visual reference

The committed PNGs were rendered in Chromium through real Three.js WebGL 2 calls. The reference uses the Light Industrial preset, fixed camera framing, device scale factor 1 and a 1100 × 720 viewport. Playwright launches Chromium 149.0.7827.55 through ANGLE SwiftShader on Windows. Small pixel differences are allowed for rendering variation, and GPU or browser changes may require a new comparison.

| Scene                   | Evidence                                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Factory overall         | [factory.png](../apps/docs/public/models/factory.png)                                                                                                             |
| Factory facade detail   | [factory-detail.png](../apps/docs/public/models/factory-detail.png)                                                                                               |
| Solar module close-up   | [solar-panel.png](../apps/docs/public/models/solar-panel.png)                                                                                                     |
| Standard array          | [solar-array.png](../apps/docs/public/models/solar-array.png)                                                                                                     |
| Industrial solar park   | [industrial-park.png](../apps/docs/public/models/industrial-park.png)                                                                                             |
| Office and warehouse    | [office.png](../apps/docs/public/models/office.png) · [warehouse.png](../apps/docs/public/models/warehouse.png)                                                   |
| Site road and enclosure | [road.png](../apps/docs/public/models/road.png) · [fence.png](../apps/docs/public/models/fence.png) · [fence-wall.png](../apps/docs/public/models/fence-wall.png) |
| Landscape               | [tree.png](../apps/docs/public/models/tree.png) · [tree-conifer.png](../apps/docs/public/models/tree-conifer.png)                                                 |
| Logistics campus        | [logistics-campus.png](../apps/docs/public/models/logistics-campus.png)                                                                                           |

Desktop and phone layouts were checked in Chromium. Visual inspection checked the loading door and window recesses, roof and cladding edges, photovoltaic cell pattern, module spacing, and site composition. Ground depth precision and road geometry were adjusted after examining the first park render.

Run `pnpm test:visual` for comparison or `pnpm capture:visual` to write approved new references. Browser interaction tests exercise configuration round trips, camera and lighting controls, real panel picking and tinting, repeated regeneration, and the 390 px mobile layout.

## Performance sample

Measured on Windows build 10.0.26300 with an AMD Ryzen 7 9700X and Chromium 149.0.7827.55 through ANGLE Vulkan SwiftShader. The browser used a 1100 × 720 canvas, pixel ratio 1, and the default light preset. The benchmark synchronizes the graphics context after each frame while orbiting. Shadow maps are cached during orbit. This is a headless software-rendering sample. Hardware GPUs and first frames with a shadow update can differ.

| Scene                 | PV modules | Sample frames | Draw calls | Triangles | Geometries / textures | Measured FPS |
| --------------------- | ---------: | ------------: | ---------: | --------: | --------------------: | -----------: |
| Standard array        |         50 |            45 |          7 |     9,602 |                 3 / 5 |        16.42 |
| Large array           |     10,000 |            12 |          7 | 1,920,002 |                 3 / 5 |         5.64 |
| Industrial solar park |        427 |            45 |         63 |   125,224 |                 5 / 5 |        11.89 |

Run `pnpm test:performance` to repeat the sample. The numbers describe the tested environment and options. The 10,000-module run demonstrates bounded draw calls and still incurs a high triangle count. Per-module LOD remains future work. A hardware sample is recorded below.

## v0.2 hardware sample

An opt-in run on the NVIDIA GeForce RTX 5070 used ANGLE Direct3D 11 and Chromium 149.0.7827.55. All four samples used a 60-frame orbit at 1100 × 720 with cached shadows. The similar frame rates indicate the workload reached the browser animation pacing in this setup. These short samples do not measure first-frame latency or performance on other GPUs.

| Scene                 | Draw calls | Triangles | Geometries / textures | Measured FPS |
| --------------------- | ---------: | --------: | --------------------: | -----------: |
| 50-module array       |          7 |     9,602 |                 3 / 5 |       122.80 |
| 10,000-module array   |          7 | 1,920,002 |                 3 / 5 |       123.03 |
| Industrial solar park |         63 |   125,224 |                 5 / 5 |       123.99 |
| Logistics campus      |         84 |    47,810 |                46 / 5 |       123.23 |

Run with the variable below to select the hardware browser. The test checks for software-renderer fallbacks.

```powershell
$env:INDUSTRIAL3D_GPU = '1'
pnpm test:performance
Remove-Item Env:INDUSTRIAL3D_GPU
```

## Build and packaging

For v0.1, the frozen install, lint, formatting, strict type checks, nine unit tests, four browser interaction tests, five visual comparisons and all three performance samples passed locally. The production preview verified actual pointer orbit, navigation between the lab and the reference, schema-driven parameter tables, PNG loading and the 390 px layout. A separate npm consumer installed the packed core tarball, compiled a typed integration, mounted an array and ran it in Node. The resolved graph had no peer dependency conflicts or known advisories in the npm registry audit.

For v0.2.0, lint, formatting, strict TypeScript, the production build, 20 unit tests, six browser interaction tests, 13 visual comparisons and four hardware samples passed. Production smoke tests covered campus regeneration, warehouse reference rows and image loading, and a 320 px tree preview. A separate npm consumer installed the v0.2.0 tarball, type-checked the five new generators and verified JSON round trips and resource detachment in Node.

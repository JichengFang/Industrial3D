# Changelog

Release headings identify local candidate versions. Formal acceptance is recorded in the [release reports](docs/releases/README.md).

## 0.4.0-rc.1

- Prepared a local candidate with six model assessments and an independent browser check of all three energy station examples.

## 0.4.0-alpha.2

- Added a solar DC combiner box, compact substation, battery storage container, storage power converter and DC fast charger.
- Added portable photovoltaic, storage and charging station scene files and Model Lab presets for all three.

## 0.4.0-alpha.1

- Added a procedural solar string inverter with rear mounting rails, a heat sink and configurable DC input pairs.
- Added a rooftop PV installation scene that mounts the inverter and a 40-module array using the public scene API.

## 0.3.0-rc.1

- Added `IndustrialScene.captureConfig()` to save edited model transforms and mount offsets as reloadable scene JSON.

## 0.3.0-alpha.1

- Added a versioned scene JSON format and SDK loading, transforms, configuration round trips and scene-owned model disposal.
- Added scene JSON mounts for named anchors and flat-roof solar arrays, with reference, cycle and roof clearance validation.
- Added an equipment service yard to Model Lab that loads from a portable scene file.
- Added a rooftop workshop preset with a mounted solar array and trees anchored to the access road.
- Added a local scene-to-PNG batch command and a pressure campus with 20 factories, 5,000 rooftop modules, 200 trees and four roads.
- Removed the overlapping roadbed top face to keep the asphalt stable at distant scene camera positions.

## 0.2.0-rc.1

- Fixed decimal rounding at the minimum clearances for factory doors, warehouse docks, and perimeter gates.
- Applied the gatehouse roof color to both the roof skin and fascia.
- Started the v0.2 model catalog milestone after the maintainer confirmed completion of v0.1.
- Added a procedural gatehouse and a steel parking canopy, including public generators, Model Lab presets, reference renders and release checks.
- Completed the visual review gallery and fixed configurations for all 10 model types, and added per-model 1080p performance evidence.

- Recorded the v0.1 model review and retest, and documented the local origins and mounting planes.
- Kept checkout and test cache directories out of ESLint scans.

- Prepared the local v0.1.0-rc.1 review candidate, with source, browser results, GPU measurements and an independently verified SDK tarball tied to the same candidate.

- Fixed overlapping solar array support feet for steep, narrow modules and made the footprint report include their mounts.

- Completed the v0.1 visual evidence matrix with six new WebGL captures and regression checks for their resolved preset configurations.

- Added staged release gates, model scoring and manual review, performance and stability benchmarks, and acceptance reports for the v0.1 and v0.2 candidates.
- Added V8 core coverage and a 1080p release audit with a 1,000-module scenario, 100 resource lifecycle repetitions, and three factory preset checks.
- Added a flat-roof photovoltaic heatmap to Model Lab using simulated readings and the existing SDK mounting and coloring APIs.

## 0.2.0

- Added office buildings, loading warehouses, marked roads, picket or precast fences, and seeded landscape trees.
- Added a fictional logistics campus example, new industrial finishes and a shared procedural asphalt texture.
- Added bilingual catalog search, model-aware camera fitting and an opt-in hardware GPU benchmark.
- Localized Model Lab in Simplified Chinese and English, with Simplified Chinese as the default and a persistent language selector.

## 0.1.0

- Added the framework-independent Three.js SDK with portable model configuration, a registry, local anchors and resource ownership.
- Added industrial factories, photovoltaic modules, instanced solar arrays and flat-roof mounting.
- Added a procedural industrial park and a working third-party-style generator example.
- Built Model Lab with model examples, live editing, picking, transforms, lighting, configuration transfer and code snippets.
- Added VitePress model documentation, bilingual README files, CI, unit tests and browser visual baselines.

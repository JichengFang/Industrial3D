# Visual guidelines

Procedural models use metal roofs, subdued glazing, pale concrete and small safety-color accents. Geometry describes the actual assembly at the scale where the feature reads. Draw-call batches keep repeated seams and mullions affordable. Keep shadows soft and avoid emissive trim, bloom and external HDRI files.

The Model Lab uses the same vocabulary as the models: cladding, roof seams, facade bays, module glass, mounting plane and clearance. Graphite workbench surfaces frame an open, light inspection stage. Concrete, galvanized gray, weathered steel, moss green and safety orange inform the palette. Safety orange marks selection and primary controls. Technical numerals use a monospace face and the form uses the system sans.

The distinctive surface is a live orthographic-style inspection workspace with a perspective render, camera views, bound dimensions and native model controls. The viewport occupies the center. A compact model library and grouped parameter inspector expose the complete workflow without a card grid or decorative imagery. Mobile puts the viewport before the parameter inspector.

## 模型视觉验收

- 使用真实浏览器 WebGL 生成截图。为每个模型至少记录近景、远景及代表性参数变体。近景检查门窗、边框、结构接缝；远景检查比例、轮廓及组合关系；变体检查极端或典型参数下的几何、材质和阴影。
- 每个视角记录模型 ID、固定 JSON 配置、相机姿态或预设、光照、背景、浏览器、Three.js 版本、后端、分辨率和 DPR。选择同一套输入重新生成，保留实际 PNG 与失败对比。现有基线为 Chromium 149.0.7827.55 / Three.js r187，1100 × 720、DPR 1、Light Industrial、ANGLE SwiftShader。
- 人工检查穿插、重复面闪烁、缝隙、反光、裁切、透明材质、边缘与对比度。视觉评分至少 20/25，同时满足统一评分及强制检查。自动截图比较用于发现回归；维护者记录实际观察、评分、日期、结论及未解决问题。
- 用 `pnpm test:visual` 对比固定基线。通过人工核查后才用 `pnpm capture:visual` 更新基线，在版本报告记录原因、覆盖范围与证据。保留旧候选的证据，不用重写基线掩盖回归。

评分和门槛见[统一质量验收](quality-standards.md)与[版本准入](release-gates.md)。

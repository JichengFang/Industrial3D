# Industrial3D

**工业模型即代码（Industrial Models as Code）**。Industrial3D 是一个基于 TypeScript 和 Three.js 的程序化工业模型 SDK。通过参数或 JSON 生成工业建筑、光伏设备和场地设施，再把原生 Three.js 对象加入自己的场景。核心模型的几何和纹理均由代码生成。

[English](README.md) · [模型文档](apps/docs/models/factory.md) · [贡献指南](CONTRIBUTING.md) · [版本路线](docs/roadmap.md)

![Industrial3D 生成的虚构工业光伏园区](apps/docs/public/models/industrial-park.png)

## 启动模型实验室

需要 Node.js 22.13+（22 LTS 系列）或 Node.js 24，以及 pnpm 11.3.0。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开[模型实验室](http://127.0.0.1:5173/)。首次打开时显示简体中文，顶部语言选择器可切换到 English，浏览器会记住选择。可通过中英文搜索模型和选择示例，实时调整参数，在视口旋转、缩放、平移、拾取阵列组件并着色。通过顶部操作导入或导出 JSON，或从参数面板查看 TypeScript 用法。运行 `pnpm dev:docs` 可打开[本地文档站](http://127.0.0.1:5174/docs/)。

运行 `pnpm build` 后，将 `apps/playground/dist` 作为网站根目录即可同时提供实验室和 `/docs/` 文档。当前尚无公开演示地址。

## 安装核心 SDK

可在本地生成并安装 SDK 包。

```sh
# 在 Industrial3D 工作区运行
pnpm --filter @industrial3d/core pack

# 在你的应用目录中运行
pnpm add /path/to/industrial3d-core-0.3.0-alpha.1.tgz three@0.187.0
pnpm add -D @types/three@0.187.0
```

```ts
import { Scene } from 'three'
import { createFactory, createSolarArray, mountSolarArray } from '@industrial3d/core'

const scene = new Scene()
const factory = createFactory({ length: 54, width: 28, roofType: 'flat' }, 'hall-a')
const array = createSolarArray({ rows: 5, columns: 20, tilt: 12 }, 'hall-a-pv')

mountSolarArray(factory, array, { margin: 1 })
array.setPanelColor('r0c2', '#ce9463')
scene.add(factory.object3D)

const configJson = JSON.stringify(array.config)

// 场景退场时释放各模型持有的资源
array.dispose()
factory.dispose()
```

## 已有模型

| 模型                 | 支持项                                             | 实际渲染                                                                                             |
| -------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 工业厂房             | 平屋顶、双坡屋顶、彩钢板、窗框、装卸门及屋面收边   | [整体](apps/docs/public/models/factory.png) · [立面近景](apps/docs/public/models/factory-detail.png) |
| 光伏组件             | 铝合金边框、程序化电池片、横竖布置、倾角和选装支架 | [组件近景](apps/docs/public/models/solar-panel.png)                                                  |
| 光伏阵列             | 规则实例化布置、稳定组件 ID、拾取及着色            | [阵列](apps/docs/public/models/solar-array.png)                                                      |
| 光伏组串逆变器       | 壁挂安装面、散热片和可配置的底部接线端子           | [逆变器](apps/docs/public/models/solar-inverter.png)                                                 |
| 光伏直流汇流箱       | 铰接箱门、背板安装轨和可配置的电缆格兰             | [汇流箱](apps/docs/public/models/solar-combiner.png)                                                 |
| 箱式变电站           | 三分舱检修结构、变压器舱百叶和混凝土基座           | [箱式变电站](apps/docs/public/models/compact-substation.png)                                         |
| 储能电池舱           | 电池架检修门、角件和端部冷却模块                   | [储能电池舱](apps/docs/public/models/battery-container.png)                                          |
| 储能变流器           | 多柜位、操作面板和分设的进排风百叶                 | [储能变流器](apps/docs/public/models/storage-converter.png)                                          |
| 直流充电桩           | 操作屏和单枪或双枪盘挂电缆                         | [充电桩](apps/docs/public/models/dc-charger.png)                                                     |
| 工业光伏园区         | 三栋厂房、屋顶阵列、园区道路和程序化植被的组合示例 | [园区](apps/docs/public/models/industrial-park.png)                                                  |
| 办公楼               | 分跨玻璃幕墙、门厅雨棚和屋顶设备                   | [办公楼](apps/docs/public/models/office.png)                                                         |
| 装卸仓库             | 多月台、装卸门及雨棚，可按月台 ID 定位             | [仓库](apps/docs/public/models/warehouse.png)                                                        |
| 园区岗亭             | 值守窗、出入口和可选雨棚                           | [岗亭](apps/docs/public/models/guardhouse.png)                                                       |
| 钢结构停车棚         | 后排立柱、悬挑屋面和逐车位定位点                   | [车棚](apps/docs/public/models/parking-canopy.png)                                                   |
| 园区道路、围栏与围墙 | 沥青、标线、人行道、钢栅栏、混凝土墙与大门         | [道路](apps/docs/public/models/road.png) · [围栏](apps/docs/public/models/fence.png)                 |
| 景观树               | 基于种子的阔叶树和针叶树                           | [树木](apps/docs/public/models/tree.png)                                                             |
| 物流园区             | 组合 v0.2 的五种新模型                             | [园区](apps/docs/public/models/logistics-campus.png)                                                 |

每个模型提供 `object3D`、`config`、局部 `bounds`、`anchors` 和 `dispose()`。公开参数的长度以米计，角度以度计。平屋顶挂载时检查可用矩形范围和预留边距。更多用法见[坐标与生命周期](apps/docs/guide/conventions.md)和[自定义模型示例](examples/src/custom-model.ts)。

可使用[场景 JSON](apps/docs/guide/scenes.md)组合已注册的模型、对齐命名锚点，并在厂房平屋顶挂载光伏阵列。可在 Model Lab 查看[屋顶光伏车间示例](examples/scenes/rooftop-workshop.json)。

使用 `JSON.stringify(scene.captureConfig())` 保存模型当前的变换及挂载偏移，再用 `createScene` 复载。

[屋顶光伏安装示例](examples/scenes/rooftop-pv-installation.json)通过公共 SDK 将组串逆变器挂在厂房立面，并在屋顶挂载 40 块光伏组件。

[能源场站示例](apps/docs/guide/energy-stations.md)提供光伏电站、储能电站和充电站的独立场景 JSON，三个文件均可由内置注册表加载。

运行 `pnpm render:scenes .cache/scene-renders examples/scenes/pressure-campus.json` 可将 20 栋建筑的压力场景渲染为 PNG。一次传入多个场景文件即可批量渲染。[批量渲染指南](apps/docs/guide/scenes.md#batch-rendering)

## 本地开发

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:visual
pnpm test:performance
```

项目维护信息见[架构](docs/architecture.md)、[依赖调研](docs/dependency-research.md)、[视觉与性能验证](docs/verification.md)、[贡献指南](CONTRIBUTING.md)及[路线图](docs/roadmap.md)。项目暂用 [MIT 许可证](LICENSE)，首次公开发布前由维护者确认。第三方授权记录见[版权声明](THIRD_PARTY_NOTICES.md)。

本地候选的正式验收状态以[版本准入](docs/release-gates.md)和[实际验收报告](docs/releases/README.md)为准。

### 平屋顶光伏热力图示例

执行 `pnpm dev`，用浏览器打开控制台显示的 Model Lab 地址并加上 `?model=rooftop-heatmap`。开启「功率热力图」，点击屋顶组件或用下拉框查看模拟功率。灰色表示缺测，0 W 是有效读数。示例只使用平屋顶，不接入真实遥测。

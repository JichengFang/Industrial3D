import {
  ModelConfigError,
  type factoryParameters,
  type fenceParameters,
  type guardhouseParameters,
  type officeParameters,
  type parkingCanopyParameters,
  type roadParameters,
  type treeParameters,
  type warehouseParameters,
  type solarArrayParameters,
  type solarInverterParameters,
  type solarPanelParameters,
  type Parameter,
  type ParameterSchema,
} from '@industrial3d/core'

export type Language = 'zh-CN' | 'en'
export const languageStorageKey = 'industrial3d.language'

const en = {
  lab: 'Model Lab',
  language: 'Interface language',
  home: 'Industrial3D home',
  docs: 'Docs',
  import: 'Import',
  export: 'Export',
  library: 'Model library',
  searchModels: 'Search models',
  noModels: 'No matching models.',
  tagline: 'Industrial Models as Code',
  camera: 'Camera view',
  perspective: 'Perspective',
  front: 'Front',
  top: 'Top',
  detail: 'Facade detail',
  fit: 'Fit model',
  transform: 'Model transform',
  orbit: 'Orbit and select',
  translate: 'Move model',
  rotate: 'Rotate model',
  scale: 'Scale model',
  resetCamera: 'Reset camera',
  orbitHint: 'Drag to orbit · Scroll to zoom · Right-drag to pan',
  translateHint: 'Drag a handle to move',
  rotateHint: 'Drag a handle to rotate',
  scaleHint: 'Drag a handle to scale',
  preview: 'Interactive Three.js model preview',
  webglRequired: 'The 3D preview requires WebGL 2.',
  statistics: 'Render statistics',
  drawCalls: 'draw calls',
  triangles: 'triangles',
  resources: 'geo / tex',
  bounds: 'Local bounds in X × Y × Z',
  inspector: 'Model inspector',
  inspectorView: 'Inspector view',
  parameters: 'Parameters',
  lighting: 'Lighting',
  example: 'Example configuration',
  custom: 'Custom configuration',
  panelColor: 'Panel color',
  panelId: 'Panel ID',
  panelPlaceholder: 'Click a panel or enter an ID',
  apply: 'Apply',
  reset: 'Reset',
  visualPreset: 'Visual preset',
  environment: 'Environment',
  background: 'Background',
  sun: 'Sun intensity',
  ambient: 'Ambient light',
  exposure: 'Exposure',
  shadows: 'Shadows',
  usageCode: 'View usage code',
  importTitle: 'Import configuration',
  exportTitle: 'Export model',
  close: 'Close',
  pasteJson: 'Paste model JSON or choose a file.',
  chooseJson: 'Choose JSON file',
  load: 'Load configuration',
  exportFormat: 'Export format',
  copyJson: 'Copy JSON',
  copyCode: 'Copy code',
  downloadJson: 'Download JSON',
  fileTooLarge: 'Choose a JSON configuration smaller than 128 KB.',
  fileUnreadable: 'The file could not be read.',
  loaded: 'Configuration loaded',
  jsonCopied: 'JSON copied',
  codeCopied: 'TypeScript copied',
  clipboardUnavailable: 'Clipboard unavailable. Select and copy the text directly.',
}

export const messages: Record<Language, typeof en> = {
  en,
  'zh-CN': {
    lab: '模型实验室',
    language: '界面语言',
    home: 'Industrial3D 首页',
    docs: '文档',
    import: '导入',
    export: '导出',
    library: '模型库',
    searchModels: '搜索模型',
    noModels: '没有匹配的模型。',
    tagline: '工业模型即代码',
    camera: '相机视角',
    perspective: '透视',
    front: '正视',
    top: '俯视',
    detail: '立面近景',
    fit: '适配模型',
    transform: '模型变换',
    orbit: '环绕查看与拾取',
    translate: '移动模型',
    rotate: '旋转模型',
    scale: '缩放模型',
    resetCamera: '重置视角',
    orbitHint: '拖动环绕 · 滚轮缩放 · 右键拖动平移',
    translateHint: '拖动操纵柄移动模型',
    rotateHint: '拖动操纵柄旋转模型',
    scaleHint: '拖动操纵柄缩放模型',
    preview: '交互式 Three.js 模型预览',
    webglRequired: '三维预览需要 WebGL 2。',
    statistics: '渲染统计',
    drawCalls: '绘制调用',
    triangles: '三角面',
    resources: '几何体 / 纹理',
    bounds: '局部包围盒尺寸（X × Y × Z）',
    inspector: '模型属性',
    inspectorView: '属性面板视图',
    parameters: '参数',
    lighting: '灯光',
    example: '示例配置',
    custom: '自定义配置',
    panelColor: '组件着色',
    panelId: '组件 ID',
    panelPlaceholder: '点击组件或输入 ID',
    apply: '应用',
    reset: '恢复默认',
    visualPreset: '视觉预设',
    environment: '环境',
    background: '背景颜色',
    sun: '主光强度',
    ambient: '环境光强度',
    exposure: '曝光',
    shadows: '阴影',
    usageCode: '查看用法代码',
    importTitle: '导入配置',
    exportTitle: '导出模型',
    close: '关闭',
    pasteJson: '粘贴模型 JSON，或选择文件。',
    chooseJson: '选择 JSON 文件',
    load: '加载配置',
    exportFormat: '导出格式',
    copyJson: '复制 JSON',
    copyCode: '复制代码',
    downloadJson: '下载 JSON',
    fileTooLarge: '请选择小于 128 KB 的 JSON 配置文件。',
    fileUnreadable: '无法读取此文件。',
    loaded: '配置已加载',
    jsonCopied: '已复制 JSON',
    codeCopied: '已复制 TypeScript 代码',
    clipboardUnavailable: '无法访问剪贴板，请选中文本后手动复制。',
  },
}

export type MessageKey = keyof typeof en

export const modelNamesZh: Record<string, { name: string; description: string }> = {
  'rooftop-heatmap': {
    name: '屋顶光伏热力图',
    description: '平屋顶上的六块光伏板，使用模拟功率。',
  },
  factory: { name: '工业厂房', description: '彩钢板围护、内嵌门窗与立边咬合金属屋面。' },
  office: { name: '办公楼', description: '带入口雨棚、分跨玻璃幕墙和屋顶机房的多层办公楼。' },
  warehouse: {
    name: '装卸仓库',
    description: '设有内嵌分节门、月台护垫和连续装卸雨棚的物流库房。',
  },
  guardhouse: { name: '园区岗亭', description: '带转角值守窗和入口雨棚的单层岗亭。' },
  'parking-canopy': {
    name: '钢结构停车棚',
    description: '后排立柱支撑的悬挑车棚，前侧开放，采用立边咬合屋面。',
  },
  road: { name: '园区道路', description: '带程序化沥青、车道标线、路缘石和可选人行横道的直路。' },
  fence: { name: '围栏与围墙', description: '支持钢栅栏、预制混凝土围墙和可配置的双扇大门。' },
  tree: { name: '景观树', description: '基于种子生成阔叶树或针叶树，树冠采用实例化渲染。' },
  'logistics-campus': {
    name: '物流园区',
    description: '组合装卸仓库、办公楼、标线道路和周界绿化的虚构物流场景。',
  },
  'service-yard': {
    name: '设备维护园区',
    description: '由场景 JSON 载入的维修厂房、道路及园区设施。',
  },
  'solar-panel': {
    name: '光伏组件',
    description: '带边框和可调支架的光伏组件，采用程序化电池片纹理。',
  },
  'solar-array': { name: '光伏阵列', description: '采用实例化渲染的规则阵列，可对单块组件着色。' },
  'solar-inverter': {
    name: '光伏组串逆变器',
    description: '带背部散热片和底部接线端子的壁挂逆变器。',
  },
  'solar-combiner': { name: '光伏直流汇流箱', description: '带检修门和底部电缆格兰的壁挂箱体。' },
  'compact-substation': {
    name: '箱式变电站',
    description: '混凝土基座上的三分舱箱体，变压器舱使用百叶通风。',
  },
  'battery-container': {
    name: '储能电池舱',
    description: '底架支撑的储能舱，带电池架检修门和端部冷却模块。',
  },
  'storage-converter': {
    name: '储能变流器',
    description: '具有操作面板和百叶风道的多柜位变流器。',
  },
  'dc-charger': { name: '直流充电桩', description: '带显示屏、充电枪座和盘挂电缆的落地式充电桩。' },
  'energy-station': {
    name: '能源场站示例',
    description: '从独立 JSON 加载光伏电站、储能电站和充电站。',
  },
  'industrial-park': {
    name: '工业光伏园区',
    description: '包含三座厂房、屋顶光伏阵列与园区道路的虚构场景。',
  },
}

export const exampleNamesZh: Record<string, string> = {
  'gable-workshop': '双坡屋顶厂房',
  'flat-logistics': '平屋顶物流厂房',
  'utility-shop': '紧凑型设备用房',
  'portrait-module': '竖向组件',
  'landscape-module': '横向组件',
  'bare-module': '无支架组件',
  'standard-rooftop': '标准屋顶阵列',
  'landscape-rows': '横向组件阵列',
  'large-array': '万块组件阵列',
  'six-input-inverter': '六路输入逆变器',
  'compact-inverter': '紧凑型逆变器',
  'six-inlet-combiner': '六路汇流箱',
  'wide-combiner': '加宽十二路汇流箱',
  'three-compartment-substation': '三分舱箱式变电站',
  'wide-substation': '加宽箱式变电站',
  'four-door-container': '四门储能舱',
  'six-door-container': '六门储能舱',
  'three-bay-converter': '三柜位变流器',
  'two-bay-converter': '双柜位变流器',
  'dual-charger': '双枪充电桩',
  'single-charger': '紧凑型单枪充电桩',
  'photovoltaic-station': '光伏电站',
  'storage-station': '储能电站',
  'charging-station': '充电站',
  'commissioned-site': '带屋顶光伏的园区',
  'bare-site': '未安装光伏的园区',
  'campus-office': '园区办公楼',
  'branch-office': '小型办公楼',
  'distribution-hall': '配送中心仓库',
  'local-warehouse': '小型仓库',
  'main-gatehouse': '主入口岗亭',
  'compact-gatehouse': '紧凑岗亭',
  'staff-parking': '员工车棚',
  'visitor-parking': '双车位停车棚',
  'campus-avenue': '园区主路',
  'service-road': '支路',
  'steel-picket': '钢栅栏',
  'precast-wall': '预制混凝土围墙',
  'verge-tree': '阔叶行道树',
  'evergreen-screen': '常绿针叶树',
  'landscaped-campus': '带绿化的物流园区',
  'open-campus': '开放式物流园区',
  'yard-from-json': '维护园区',
  'rooftop-workshop': '屋顶光伏车间',
}

export const groupsZh: Record<string, string> = {
  Architecture: '建筑',
  Connectors: '接线端子',
  Energy: '能源',
  Examples: '场景示例',
  Dimensions: '尺寸',
  Roof: '屋顶',
  Finishes: '材质与颜色',
  Openings: '门窗',
  Layout: '阵列布置',
  Module: '组件',
  Cells: '电池片',
  Mounting: '安装',
  Site: '园区',
  Infrastructure: '基础设施',
  Landscape: '景观',
  Facade: '外立面',
  Loading: '装卸月台',
  Roadside: '道路附属设施',
  Markings: '标线',
}

export const optionsZh: Record<string, string> = {
  single: '单枪',
  dual: '双枪',
  photovoltaic: '光伏电站',
  storage: '储能电站',
  charging: '充电站',
  flat: '平屋顶',
  gable: '双坡屋顶',
  portrait: '竖向',
  landscape: '横向',
  picket: '钢栅栏',
  solid: '混凝土围墙',
  deciduous: '阔叶树',
  conifer: '针叶树',
}

export const presetsZh = { light: '浅色工业风', dark: '深色工业风', natural: '自然工业风' }

type FieldCopy = readonly [label: string, description: string]
const factoryFields = {
  length: ['长度', '墙体沿 X 轴的长度。'],
  width: ['宽度', '墙体沿 Z 轴的宽度。'],
  height: ['檐口高度', '从地面到外立面顶部的高度。'],
  roofType: ['屋顶形式', '平屋顶，或屋脊沿 X 轴的双坡屋顶。'],
  roofSlope: ['屋面坡度', '双坡屋顶每侧的倾角，平屋顶为 0°。'],
  overhang: ['出檐尺寸', '屋顶从各边向外伸出的水平距离。'],
  wallColor: ['墙板颜色', '彩钢板的涂层颜色。'],
  roofColor: ['屋面颜色', '立边咬合金属屋面的颜色。'],
  windows: ['设置窗户', '在合适的外立面区段放置带形窗。'],
  windowWidth: ['窗洞宽度', '窗洞的名义宽度。较窄区段可容纳的窗户更少。'],
  windowHeight: ['窗洞高度', '窗洞的名义高度，会随外立面高度调整。'],
  windowSpacing: ['窗户中心间距', '相邻窗户的目标中心间距。'],
  doorWidth: ['装卸门宽度', '前侧装卸门的宽度。'],
  doorHeight: ['装卸门高度', '前侧装卸门的高度。'],
} satisfies Record<keyof typeof factoryParameters, FieldCopy>

const moduleFields = {
  length: ['组件长度', '沿组件长边的尺寸。'],
  width: ['组件宽度', '沿组件短边的尺寸。'],
  thickness: ['边框厚度', '垂直于组件表面的总厚度。'],
  orientation: ['组件朝向', '竖向时长边沿 Z 轴，横向时长边沿 X 轴。'],
  cellColumns: ['电池片列数', '组件竖向放置时，沿短边的电池片数量。'],
  cellRows: ['电池片行数', '组件竖向放置时，沿长边的电池片数量。'],
  tilt: ['组件倾角', '相对于水平面的角度，沿 +Z 方向升高。'],
} satisfies Partial<Record<keyof typeof solarPanelParameters, FieldCopy>>

const panelFields = {
  ...moduleFields,
  stand: ['安装支架', '添加支撑导轨、立柱和底板。'],
  clearance: ['低边净高', '启用支架时，组件最低点到安装面的竖直距离。'],
} satisfies Record<keyof typeof solarPanelParameters, FieldCopy>

const arrayFields = {
  ...moduleFields,
  rows: ['阵列行数', '沿 +Z 方向排列，自 0 编号。'],
  columns: ['阵列列数', '沿 +X 方向排列，自 0 编号。'],
  rowGap: ['行间净距', '组件投影在 Z 方向上的最小净距。脚座需要更多空间时，行距会自动增大。'],
  columnGap: ['列间净距', '组件边框在 X 方向上的净距。'],
  mountingHeight: ['低边离地高度', '从安装面到每块组件最低点的竖直距离。'],
} satisfies Record<keyof typeof solarArrayParameters, FieldCopy>

const officeFields = {
  length: ['长度', '建筑沿 X 轴的长度。'],
  width: ['宽度', '建筑沿 Z 轴的进深。'],
  floors: ['层数', '包含首层门厅的总层数。'],
  floorHeight: ['层高', '相邻楼层完成面之间的距离。'],
  bayWidth: ['目标开间宽度', '每面幕墙根据目标宽度均匀分跨。'],
  wallColor: ['外墙颜色', '外墙面板和立柱的颜色。'],
  glassColor: ['幕墙玻璃颜色', '办公楼玻璃幕墙的色调。'],
  rooftopEquipment: ['屋顶设备', '添加带百叶遮挡的屋顶机房与通风口。'],
} satisfies Record<keyof typeof officeParameters, FieldCopy>

const warehouseFields = {
  length: ['长度', '装卸立面沿 X 轴的长度。'],
  width: ['宽度', '仓库沿 Z 轴的进深。'],
  height: ['檐口高度', '从地面到屋面板的高度。'],
  docks: ['装卸月台数', '+Z 立面上的装卸门数量。'],
  dockWidth: ['装卸门净宽', '每樘装卸门的开口宽度。'],
  canopy: ['装卸雨棚', '在月台上方添加连续雨棚及其斜撑。'],
  wallColor: ['墙板颜色', '仓库墙板的涂层颜色。'],
  roofColor: ['屋面颜色', '立边咬合金属屋面的颜色。'],
} satisfies Record<keyof typeof warehouseParameters, FieldCopy>

const roadFields = {
  length: ['道路长度', '沿 X 轴的直路长度。'],
  lanes: ['车道数', '沿 Z 轴分布的行车道数量。'],
  laneWidth: ['车道宽度', '每条行车道的宽度。'],
  shoulderWidth: ['路肩宽度', '道路每侧铺装路肩的宽度。'],
  sidewalk: ['人行道', '在道路两侧添加人行道及抬高的路缘石。'],
  sidewalkWidth: ['人行道宽度', '从车行路面边缘量起的每侧人行道宽度。'],
  crossing: ['人行横道', '在距离 +X 端点 4.5 m 处添加人行横道。'],
  surfaceColor: ['沥青颜色', '程序化沥青路面的基础颜色。'],
} satisfies Record<keyof typeof roadParameters, FieldCopy>

const guardhouseFields = {
  length: ['正面长度', '基座沿 X 轴的长度。'],
  width: ['进深', '基座沿 Z 轴的宽度。'],
  height: ['檐口高度', '从地面到屋面板下缘的高度。'],
  frontCanopy: ['入口雨棚', '向前延长屋面，为值守窗和入口遮雨。'],
  wallColor: ['墙面颜色', '保温墙板的涂层颜色。'],
  roofColor: ['屋面颜色', '折边金属屋面和檐口的颜色。'],
} satisfies Record<keyof typeof guardhouseParameters, FieldCopy>

const parkingCanopyFields = {
  bays: ['停车位数量', '沿 X 轴排列的停车位数量。'],
  bayWidth: ['车位宽度', '相邻后排立柱的中心距。'],
  depth: ['屋面进深', '屋面沿 Z 轴的水平投影尺寸。'],
  clearance: ['最低净高', '停车区上方屋架下方的最小高度。'],
  pitch: ['屋面倾角', '相对于水平面的角度，向 +Z 入口方向抬高。'],
  steelColor: ['钢架颜色', '立柱、悬挑梁和斜撑的表面颜色。'],
  roofColor: ['屋面颜色', '立边咬合金属屋面的颜色。'],
} satisfies Record<keyof typeof parkingCanopyParameters, FieldCopy>

const fenceFields = {
  length: ['围栏长度', '两端立柱中心沿 X 轴的距离。'],
  height: ['围栏高度', '从地面至立柱顶部的高度。'],
  postSpacing: ['最大柱间距', '较长区段均分，每跨宽度不超过此值。'],
  style: ['围栏形式', '钢栅栏或预制混凝土围墙。'],
  gate: ['居中大门', '添加闭合的双扇钢制大门。'],
  gateWidth: ['大门净宽', '两根门柱内侧之间的净距。'],
  finishColor: ['面板颜色', '钢栅栏或墙板的表面颜色。'],
} satisfies Record<keyof typeof fenceParameters, FieldCopy>

const treeFields = {
  height: ['树高', '从树干根部到树冠顶部的高度。'],
  crownWidth: ['目标冠幅', '树冠在 XZ 平面上的目标最大展幅。'],
  habit: ['树形', '圆冠阔叶树或直立针叶树。'],
  leafColor: ['树叶颜色', '树叶的基色，模型会生成可复现的深浅变化。'],
  trunkColor: ['树皮颜色', '树干表面的基础颜色。'],
  seed: ['随机种子', '用于生成可复现的树冠位置与色差。'],
} satisfies Record<keyof typeof treeParameters, FieldCopy>

const inverterFields = {
  width: ['机身宽度', '外壳沿 X 轴的总宽度。'],
  height: ['机身高度', '外壳沿 Y 轴的高度，底部接线端子另计。'],
  depth: ['机身深度', '外壳沿 Z 轴的深度，安装组件和正面细节另计。'],
  dcInputs: ['直流输入对数', '底部可见的直流端子对数。'],
  coverColor: ['盖板颜色', '上半部盖板的粉末涂层颜色。'],
} satisfies Record<keyof typeof solarInverterParameters, FieldCopy>

const fieldsZh: Record<string, Readonly<Partial<Record<string, FieldCopy>>>> = {
  factory: factoryFields,
  office: officeFields,
  warehouse: warehouseFields,
  guardhouse: guardhouseFields,
  'parking-canopy': parkingCanopyFields,
  road: roadFields,
  fence: fenceFields,
  tree: treeFields,
  'logistics-campus': {
    perimeter: ['周界围栏', '显示南侧和西侧带门的周界围栏。'],
    landscaping: ['园区绿化', '在路边布置阔叶树和针叶树。'],
  },
  'service-yard': {
    rooftopWorkshop: ['屋顶光伏车间', '加载带屋顶光伏阵列及道路锚点绿化的车间场景。'],
  },
  'solar-panel': panelFields,
  'solar-array': arrayFields,
  'solar-inverter': inverterFields,
  'solar-combiner': {
    width: ['箱体宽度', '箱体沿 X 轴的宽度。'],
    height: ['箱体高度', '箱体沿 Y 轴的高度，电缆格兰另计。'],
    depth: ['箱体深度', '箱体沿 Z 轴的深度，支架及把手另计。'],
    stringInputs: ['输入格兰数', '底部的输入电缆格兰数量。'],
    doorColor: ['门板颜色', '检修门表面的颜色。'],
  },
  'compact-substation': {
    length: ['箱体长度', '箱体沿 X 轴的长度。'],
    depth: ['箱体深度', '箱体沿 Z 轴的深度。'],
    height: ['檐口高度', '从地面到顶盖底面的高度。'],
    housingColor: ['箱体颜色', '外墙板和检修门的颜色。'],
  },
  'battery-container': {
    length: ['舱体长度', '舱体沿 X 轴的长度。'],
    depth: ['舱体深度', '舱体沿 Z 轴的深度。'],
    height: ['舱体高度', '从底架安装面到顶部框架的高度。'],
    rackDoors: ['检修门数量', '+Z 一侧的电池架检修门数量。'],
    doorColor: ['门板颜色', '电池架检修门的颜色。'],
  },
  'storage-converter': {
    bays: ['柜位数量', '沿 X 轴排列的柜位数量。'],
    bayWidth: ['单柜宽度', '单个柜位沿 X 轴的宽度。'],
    depth: ['柜体深度', '柜体沿 Z 轴的深度。'],
    height: ['柜体高度', '从底座安装面到顶盖的高度。'],
    doorColor: ['柜门颜色', '检修柜门的颜色。'],
  },
  'dc-charger': {
    width: ['柜体宽度', '柜体沿 X 轴的宽度，充电枪座和电缆另计。'],
    depth: ['柜体深度', '柜体沿 Z 轴的深度。'],
    height: ['充电桩高度', '从安装板底面到柜体顶部的高度。'],
    connectors: ['充电枪数量', '单枪位设在右侧，双枪位各设一侧。'],
    accentColor: ['装饰件颜色', '顶盖和前面板装饰条的颜色。'],
  },
  'energy-station': {
    site: ['场站类型', '选择光伏发电、储能或充电场景。'],
  },
  'industrial-park': {
    trees: ['绿化树木', '显示园区周边的程序化树木。'],
    rooftopSolar: ['屋顶光伏', '在两座平屋顶厂房上安装实例化光伏阵列。'],
  },
}

export function localizeField(language: Language, model: string, key: string, field: Parameter) {
  const translated = language === 'zh-CN' ? fieldsZh[model]?.[key] : undefined
  return translated ? { label: translated[0], description: translated[1] } : field
}

const errorDetailsZh: Record<string, string> = {
  'Invalid JSON': 'JSON 格式无效。',
  'Expected an object': '请输入对象。',
  'Supported configuration version is 1': '目前支持配置版本 1。',
  'Invalid model type': '模型类型无效。',
  'Expected a model ID': '请输入模型 ID。',
  'Expected 1–128 letters, digits, dots, dashes or underscores, starting with a letter or digit':
    'ID 须为 1–128 个字符，以字母或数字开头，可包含字母、数字、点、连字符和下划线。',
  'Expected a JSON string, number or boolean': '参数值须为 JSON 字符串、数字或布尔值。',
  'Unknown parameter': '未知参数。',
  'Expected a color in #RRGGBB format': '请输入 #RRGGBB 格式的颜色值。',
  'Expected a boolean': '请输入布尔值 true 或 false。',
  'Gable roofs require a positive pitch': '双坡屋顶的坡度必须大于 0°。',
  'Leave at least 1.65 m for the side jambs and corner trim': '请为门边柱和包角预留至少 1.65 m。',
  'Leave at least 0.4 m above the door': '门洞上方须预留至少 0.4 m。',
  'Module length must be at least its width': '组件长度须大于或等于宽度。',
  'Loading docks require 1.05 m between doors and 2 m at each end':
    '装卸门间须预留 1.05 m，装卸立面两端各留 2 m。',
  'Leave at least 0.75 m of fence on either side of the gate':
    '大门两侧须各预留至少 0.75 m 的围栏。',
}

const configFieldsZh: Record<string, string> = {
  configuration: '配置',
  parameters: '参数',
  version: '配置版本',
  type: '模型类型',
  id: '模型 ID',
}

export function localizeModelError(
  error: unknown,
  language: Language,
  model?: { type: string; schema: ParameterSchema },
): string {
  const message = error instanceof Error ? error.message : String(error)
  if (language === 'en') return message
  if (!(error instanceof ModelConfigError)) return '操作失败：' + message

  const field =
    model && Object.hasOwn(model.schema, error.field) ? model.schema[error.field] : undefined
  const label =
    field && model
      ? localizeField(language, model.type, error.field, field).label
      : Object.hasOwn(configFieldsZh, error.field)
        ? configFieldsZh[error.field]
        : error.field
  const detail = message.slice(error.field.length + 2)
  if (detail.startsWith('Unregistered model: ')) {
    return '当前实验室未注册此模型：' + detail.slice('Unregistered model: '.length)
  }
  if (field?.kind === 'number' && detail.startsWith('Expected ') && detail.includes(' from ')) {
    return (
      label +
      '：请输入 ' +
      field.min +
      ' 至 ' +
      field.max +
      ' 之间的' +
      (field.integer ? '整数。' : '数值。')
    )
  }
  if (field?.kind === 'select' && detail.startsWith('Expected one of ')) {
    return (
      label +
      '：请选择' +
      field.options.map((option) => optionsZh[option] ?? option).join('、') +
      '中的一项。'
    )
  }
  return label + '：' + (errorDetailsZh[detail] ?? detail)
}

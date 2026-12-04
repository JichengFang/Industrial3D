<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Axis3D,
  Box,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CodeXml,
  Focus,
  Languages,
  Layers3,
  Fence,
  Maximize,
  Mouse,
  Move,
  RotateCcw,
  Scaling,
  Search,
  Sun,
  TreeDeciduous,
  Warehouse,
  Route,
  X,
  Zap,
} from '@lucide/vue'
import {
  createModelRegistry,
  ModelConfigError,
  parseModelConfig,
  type Model,
  type PanelId,
  type Parameter,
  type ParameterValue,
  type ParameterValues,
  type SolarArrayModel,
} from '@industrial3d/core'
import {
  energyStationGenerator,
  industrialParkGenerator,
  logisticsCampusGenerator,
  rooftopHeatmapGenerator,
  rooftopPanelIds,
  rooftopPowerLimit,
  rooftopPowerPalette,
  serviceYardGenerator,
  type RooftopHeatmapModel,
} from '@industrial3d/examples'
import { version } from '../../../packages/core/package.json'
import type { Intersection } from 'three'
import { catalog } from './catalog'
import {
  exampleNamesZh,
  groupsZh,
  languageStorageKey,
  localizeField,
  localizeModelError,
  messages,
  modelNamesZh,
  optionsZh,
  presetsZh,
  type Language,
  type MessageKey,
} from './locale'
import {
  createViewer,
  presets,
  type Appearance,
  type Mode,
  type Preset,
  type RenderStats,
  type View,
} from './viewer'

const search = new URLSearchParams(window.location.search)
const fixed = search.has('capture')
const captureOnly = search.get('capture') === 'visual'
const registry = createModelRegistry()
  .register(industrialParkGenerator)
  .register(logisticsCampusGenerator)
  .register(rooftopHeatmapGenerator)
  .register(serviceYardGenerator)
  .register(energyStationGenerator)
const host = ref<HTMLElement>()
const dialog = ref<HTMLDialogElement>()
const fileInput = ref<HTMLInputElement>()
const language = ref<Language>(readLanguage())
const t = computed(() => messages[language.value])
const isChinese = computed(() => language.value === 'zh-CN')
type LocalizedError = (language: Language) => string
const entry = shallowRef(catalog.find((item) => item.type === search.get('model')) ?? catalog[0])
const catalogQuery = ref('')
const visibleCatalog = computed(() => {
  const query = catalogQuery.value.trim().toLowerCase()
  if (!query) return catalog
  return catalog.filter((item) =>
    [
      item.name,
      item.type,
      item.category,
      modelNamesZh[item.type]?.name,
      groupsZh[item.category],
    ].some((value) => value?.toLowerCase().includes(query)),
  )
})
const activeExample = ref('')
const draft = ref<ParameterValues>({})
const current = shallowRef<Model>()
const validation = shallowRef<LocalizedError>()
const viewportError = ref<string>()
const status = ref<MessageKey>()
const requestedShot = search.get('shot')
const view = ref<View>(
  requestedShot === 'detail'
    ? 'detail'
    : captureOnly && requestedShot === 'overview'
      ? 'overview'
      : 'perspective',
)
const mode = ref<Mode>('orbit')
const tab = ref<'parameters' | 'lighting'>('parameters')
const preset = ref<Preset>('light')
const appearance = ref<Appearance>({ ...presets.light })
const stats = ref<RenderStats>()
const selectedPanel = ref<PanelId>()
const heatmapEnabled = ref(false)
const panelColor = ref('#bf8449')
const dialogMode = ref<'import' | 'export'>('export')
const output = ref<'json' | 'typescript'>('json')
const jsonInput = ref('')
const importError = shallowRef<LocalizedError>()
const number = computed(() => new Intl.NumberFormat(language.value))
let viewer: ReturnType<typeof createViewer> | undefined
let editTimer: ReturnType<typeof setTimeout> | undefined
let statusTimer: ReturnType<typeof setTimeout> | undefined
let modelId = entry.value.examples[0].id

const docsUrl =
  import.meta.env.VITE_DOCS_URL || (import.meta.env.DEV ? 'http://127.0.0.1:5174/docs/' : './docs/')
const icons = {
  factory: Building2,
  office: Building2,
  warehouse: Warehouse,
  guardhouse: Building2,
  'parking-canopy': Warehouse,
  road: Route,
  fence: Fence,
  tree: TreeDeciduous,
  'solar-panel': Sun,
  'solar-array': Layers3,
  'solar-inverter': Zap,
  'solar-combiner': Zap,
  'compact-substation': Building2,
  'battery-container': Box,
  'storage-converter': Zap,
  'dc-charger': Zap,
  'energy-station': Box,
  'industrial-park': Box,
  'logistics-campus': Box,
  'service-yard': Box,
  'rooftop-heatmap': Sun,
}
const modelIcons: Record<string, (typeof icons)[keyof typeof icons]> = icons
const modes = [
  { id: 'orbit', icon: Mouse },
  { id: 'translate', icon: Move },
  { id: 'rotate', icon: RotateCcw },
  { id: 'scale', icon: Scaling },
] as const
const modelCopy = computed(() => copyForModel(entry.value))
const viewHint = computed(() => t.value[`${mode.value}Hint` as const])
const groups = computed(() => {
  const grouped = new Map<
    string,
    { key: string; field: Parameter; label: string; description: string }[]
  >()
  for (const [key, field] of Object.entries(entry.value.schema)) {
    if (!grouped.has(field.group)) grouped.set(field.group, [])
    grouped
      .get(field.group)
      ?.push({ key, field, ...localizeField(language.value, entry.value.type, key, field) })
  }
  return [...grouped]
})
const dimensions = computed(() =>
  current.value?.bounds
    .getSize(current.value.bounds.min.clone())
    .toArray()
    .map((value) => value.toFixed(value < 10 ? 2 : 1))
    .join(' × '),
)
const modelArray = computed(() =>
  current.value?.config.type === 'solar-array' ? (current.value as SolarArrayModel) : undefined,
)
const rooftopModel = computed(() =>
  current.value?.config.type === 'rooftop-heatmap'
    ? (current.value as RooftopHeatmapModel)
    : undefined,
)
const pickableArray = computed(() => rooftopModel.value?.array ?? modelArray.value)
const rooftopReadout = computed(() => {
  if (!rooftopModel.value || !selectedPanel.value) return ''
  const watts = rooftopModel.value.powerFor(selectedPanel.value)
  return (
    selectedPanel.value +
    ' · ' +
    (watts === null ? (isChinese.value ? '缺测' : 'No reading') : watts + ' W')
  )
})
const serialized = computed(() => JSON.stringify(current.value?.config, null, 2) ?? '')
const useCode = computed(() => {
  const config = current.value?.config
  if (!config) return ''
  const model = catalog.find((item) => item.type === config.type)
  if (!model) return ''
  const source = model.exampleSource ?? '@industrial3d/core'
  return [
    ...(model.exampleSource
      ? ['// Copy the example source from the Industrial3D repository.']
      : []),
    "import { Scene } from 'three'",
    'import { ' + model.generator + " } from '" + source + "'",
    '',
    'const scene = new Scene()',
    'const model = ' +
      model.generator +
      '(' +
      JSON.stringify(config.parameters, null, 2) +
      ", '" +
      config.id +
      "')",
    'scene.add(model.object3D)',
    '',
    '// On teardown:',
    '// model.dispose()',
  ].join('\n')
})
const outputContent = computed(() => (output.value === 'json' ? serialized.value : useCode.value))

function readLanguage(): Language {
  try {
    if (localStorage.getItem(languageStorageKey) === 'en') return 'en'
  } catch {
    // The current session can still use a language when storage is unavailable.
  }
  return 'zh-CN'
}

function copyForModel(model: (typeof catalog)[number]) {
  return (isChinese.value ? modelNamesZh[model.type] : undefined) ?? model
}

function announce(message: MessageKey) {
  status.value = message
  clearTimeout(statusTimer)
  statusTimer = setTimeout(() => {
    status.value = undefined
  }, 2800)
}

function setModel(next: Model, fit: boolean) {
  viewer?.setModel(next, fit)
  current.value = next
  selectedPanel.value = undefined
  heatmapEnabled.value = false
  validation.value = undefined
}
function regenerate(fit: boolean) {
  if (!viewer) return
  try {
    setModel(
      registry.create({ version: 1, type: entry.value.type, id: modelId, parameters: draft.value }),
      fit,
    )
  } catch (error) {
    const invalidModel = entry.value
    validation.value = (locale) => localizeModelError(error, locale, invalidModel)
  }
}
function loadExample(id: string) {
  const example = entry.value.examples.find((item) => item.id === id) ?? entry.value.examples[0]
  clearTimeout(editTimer)
  activeExample.value = example.id
  modelId = example.id
  draft.value = {
    ...Object.fromEntries(
      Object.entries(entry.value.schema).map(([key, field]) => [key, field.default]),
    ),
    ...example.parameters,
  }
  if (draft.value.roofType === 'flat') draft.value.roofSlope = 0
  regenerate(true)
}
function chooseModel(type: string) {
  const found = catalog.find((item) => item.type === type)
  if (!found || found === entry.value) return
  entry.value = found
  setView('perspective')
  tab.value = 'parameters'
  loadExample(found.examples[0].id)
}
function editParameter(key: string, value: ParameterValue) {
  draft.value[key] = value
  if (key === 'roofType')
    draft.value.roofSlope = value === 'flat' ? 0 : Number(draft.value.roofSlope) || 11
  activeExample.value = ''
  clearTimeout(editTimer)
  editTimer = setTimeout(() => regenerate(false), 110)
}
function isDisabled(key: string) {
  return (
    (key === 'roofSlope' && draft.value.roofType === 'flat') ||
    (key.startsWith('window') && key !== 'windows' && draft.value.windows === false) ||
    (key === 'clearance' && draft.value.stand === false) ||
    (key === 'sidewalkWidth' && draft.value.sidewalk === false) ||
    (key === 'gateWidth' && draft.value.gate === false)
  )
}
function selectPreset(value: string) {
  if (!Object.hasOwn(presets, value)) return
  preset.value = value as Preset
  appearance.value = { ...presets[preset.value] }
}
function setView(next: View) {
  view.value = next
  viewer?.setView(next)
}
function setMode(next: Mode) {
  mode.value = next
  viewer?.setMode(next)
}
function picked(hits: Intersection[]) {
  const array = pickableArray.value
  if (!array) return
  const panel = hits.map((hit) => array.panelFromIntersection(hit)).find(Boolean)
  if (panel) selectedPanel.value = panel.id
}
function toggleHeatmap() {
  if (!rooftopModel.value) return
  heatmapEnabled.value = !heatmapEnabled.value
  rooftopModel.value.showHeatmap(heatmapEnabled.value)
  viewer?.invalidate()
}
function applyColor(reset = false) {
  if (!modelArray.value || !selectedPanel.value) return
  if (reset) modelArray.value.resetPanelColors(selectedPanel.value)
  else modelArray.value.setPanelColor(selectedPanel.value, panelColor.value)
  viewer?.invalidate()
}

function openDialog(next: 'import' | 'export', format: 'json' | 'typescript' = 'json') {
  output.value = format
  dialogMode.value = next
  importError.value = undefined
  jsonInput.value = ''
  dialog.value?.showModal()
}
function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  if (file.size > 128 * 1024) {
    importError.value = (locale) => messages[locale].fileTooLarge
    return
  }
  void file
    .text()
    .then((text) => {
      jsonInput.value = text
      importError.value = undefined
    })
    .catch(() => {
      importError.value = (locale) => messages[locale].fileUnreadable
    })
}
function importConfig() {
  if (!viewer) return
  let found: (typeof catalog)[number] | undefined
  try {
    const config = parseModelConfig(jsonInput.value)
    found = catalog.find((item) => item.type === config.type)
    if (!found) throw new ModelConfigError('type', 'Unregistered model: ' + config.type)
    const next = registry.create(config)
    clearTimeout(editTimer)
    entry.value = found
    tab.value = 'parameters'
    modelId = config.id
    activeExample.value = ''
    draft.value = { ...next.config.parameters }
    setView('perspective')
    setModel(next, true)
    dialog.value?.close()
    announce('loaded')
  } catch (error) {
    importError.value = (locale) => localizeModelError(error, locale, found)
  }
}
function downloadConfig() {
  const blob = new Blob([serialized.value + '\n'], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = (current.value?.config.id ?? 'model') + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function copyOutput() {
  try {
    await navigator.clipboard.writeText(outputContent.value)
    announce(output.value === 'json' ? 'jsonCopied' : 'codeCopied')
  } catch {
    announce('clipboardUnavailable')
  }
}

watch(
  language,
  (locale) => {
    document.documentElement.lang = locale
    document.title = messages[locale].lab + ' · Industrial3D'
    viewer?.setAccessibleName(messages[locale].preview)
    try {
      localStorage.setItem(languageStorageKey, locale)
    } catch {
      // Language switching still works for the current session.
    }
  },
  { immediate: true },
)
watch(appearance, (value) => viewer?.applyAppearance(value), { deep: true })
onMounted(async () => {
  if (!host.value) return
  try {
    viewer = createViewer(
      host.value,
      (value) => {
        stats.value = value
      },
      picked,
      fixed,
    )
  } catch (error) {
    viewportError.value = error instanceof Error ? error.message : String(error)
    return
  }
  viewer.setAccessibleName(t.value.preview)
  await nextTick()
  if (!viewer) return
  viewer.applyAppearance(appearance.value)
  viewer.setView(view.value)
  loadExample(search.get('example') ?? entry.value.examples[0].id)
  if (fixed) {
    const testingViewer = viewer
    Object.assign(window, {
      industrial3dCapture: {
        benchmark: (frames: number) => testingViewer.benchmark(frames),
        modelConfig: () => current.value?.config,
      },
    })
  }
})
onBeforeUnmount(() => {
  clearTimeout(editTimer)
  clearTimeout(statusTimer)
  viewer?.dispose()
  viewer = undefined
})
</script>

<template>
  <div class="workspace" :class="{ 'capture-only': captureOnly }">
    <header class="topbar">
      <a class="brand" href="./" :aria-label="t.home">
        <span class="brand-mark"><Layers3 :size="19" :stroke-width="2.2" /></span>
        <span>Industrial<span class="brand-emphasis">3D</span></span>
      </a>
      <span class="header-divider" aria-hidden="true"></span>
      <span class="product-name">{{ t.lab }}</span>
      <div class="header-actions">
        <label class="button ghost language-control">
          <Languages :size="15" aria-hidden="true" />
          <select v-model="language" :aria-label="t.language">
            <option value="zh-CN" lang="zh-CN">中文</option>
            <option value="en" lang="en">English</option>
          </select>
        </label>
        <a class="button ghost docs-link" :href="docsUrl"><CircleHelp :size="15" /> {{ t.docs }}</a>
        <button class="button ghost import-action" type="button" @click="openDialog('import')">
          <ArrowUpFromLine :size="15" /> <span>{{ t.import }}</span>
        </button>
        <button
          class="button primary"
          type="button"
          :disabled="!current"
          @click="openDialog('export')"
        >
          <ArrowDownToLine :size="15" /> <span>{{ t.export }}</span>
        </button>
      </div>
    </header>

    <div class="workbench">
      <nav class="catalog" :aria-label="t.library">
        <h2 class="panel-heading"><Layers3 :size="15" /> {{ t.library }}</h2>
        <label class="catalog-search">
          <Search :size="14" aria-hidden="true" />
          <input
            v-model="catalogQuery"
            type="search"
            :aria-label="t.searchModels"
            :placeholder="t.searchModels"
          />
        </label>
        <div class="catalog-list">
          <p v-if="!visibleCatalog.length" class="catalog-empty" role="status">{{ t.noModels }}</p>
          <template v-for="(item, index) in visibleCatalog" :key="item.type">
            <p
              v-if="index === 0 || item.category !== visibleCatalog[index - 1].category"
              class="catalog-category"
            >
              {{ isChinese ? (groupsZh[item.category] ?? item.category) : item.category }}
            </p>
            <button
              type="button"
              class="catalog-item"
              :class="{ active: item === entry }"
              :aria-current="item === entry ? 'page' : undefined"
              @click="chooseModel(item.type)"
            >
              <component :is="modelIcons[item.type]" :size="17" :stroke-width="1.65" />
              <span>{{ copyForModel(item).name }}</span>
              <ChevronRight v-if="item === entry" class="catalog-arrow" :size="14" />
            </button>
          </template>
        </div>
        <div class="catalog-footer">
          <span>{{ t.tagline }}</span>
          <span class="release">v{{ version }}</span>
        </div>
      </nav>

      <main class="viewport-section" aria-labelledby="model-title">
        <div class="viewport-title">
          <h1 id="model-title">{{ modelCopy.name }}</h1>
          <p>{{ modelCopy.description }}</p>
        </div>
        <div class="viewport" data-testid="viewport" :data-ready="Boolean(stats && current)">
          <div ref="host" class="canvas-host"></div>
          <div class="viewport-top">
            <label class="view-select">
              <Axis3D :size="15" />
              <select
                :aria-label="t.camera"
                :value="view"
                @change="setView(($event.target as HTMLSelectElement).value as View)"
              >
                <option value="perspective">{{ t.perspective }}</option>
                <option value="front">{{ t.front }}</option>
                <option value="top">{{ t.top }}</option>
                <option v-if="entry.type === 'factory'" value="detail">{{ t.detail }}</option>
              </select>
              <ChevronDown :size="13" />
            </label>
            <button
              type="button"
              class="viewport-button"
              :title="t.fit"
              :aria-label="t.fit"
              @click="setView(view)"
            >
              <Focus :size="16" />
            </button>
          </div>
          <div v-if="viewportError !== undefined" class="webgl-error" role="alert">
            {{ t.webglRequired }} {{ viewportError }}
          </div>
          <div class="viewport-tools" role="group" :aria-label="t.transform">
            <button
              v-for="tool in modes"
              :key="tool.id"
              type="button"
              class="viewport-button"
              :class="{ selected: mode === tool.id }"
              :aria-pressed="mode === tool.id"
              :aria-label="t[tool.id]"
              :title="t[tool.id]"
              @click="setMode(tool.id)"
            >
              <component :is="tool.icon" :size="17" :stroke-width="1.7" />
            </button>
            <span class="tool-divider" aria-hidden="true"></span>
            <button
              type="button"
              class="viewport-button"
              :title="t.resetCamera"
              :aria-label="t.resetCamera"
              @click="setView('perspective')"
            >
              <Maximize :size="16" />
            </button>
          </div>
          <span class="view-hint">{{ viewHint }}</span>
        </div>
        <footer class="viewport-status" :aria-label="t.statistics" data-testid="stats">
          <span class="renderer-status"
            ><span class="status-dot" :class="{ online: stats }"></span
            >{{ stats ? 'WebGL 2' : 'WebGL' }}</span
          >
          <template v-if="stats">
            <span
              ><strong>{{ number.format(stats.calls) }}</strong> {{ t.drawCalls }}</span
            >
            <span
              ><strong>{{ number.format(stats.triangles) }}</strong> {{ t.triangles }}</span
            >
            <span class="resource-stat"
              ><strong>{{ stats.geometries }} / {{ stats.textures }}</strong>
              {{ t.resources }}</span
            >
          </template>
          <span v-if="dimensions" class="dimensions" :title="t.bounds">{{ dimensions }} m</span>
        </footer>
      </main>

      <aside class="inspector" :aria-label="t.inspector">
        <div class="inspector-tabs" role="group" :aria-label="t.inspectorView">
          <button type="button" :aria-pressed="tab === 'parameters'" @click="tab = 'parameters'">
            {{ t.parameters }}
          </button>
          <button type="button" :aria-pressed="tab === 'lighting'" @click="tab = 'lighting'">
            {{ t.lighting }}
          </button>
        </div>

        <div v-if="tab === 'parameters'" class="inspector-body">
          <div class="example-field">
            <label for="examples">{{ t.example }}</label>
            <div class="select-wrap">
              <select
                id="examples"
                :value="activeExample"
                @change="loadExample(($event.target as HTMLSelectElement).value)"
              >
                <option value="" disabled>{{ t.custom }}</option>
                <option v-for="example in entry.examples" :key="example.id" :value="example.id">
                  {{ isChinese ? (exampleNamesZh[example.id] ?? example.label) : example.label }}
                </option>
              </select>
              <ChevronDown :size="14" />
            </div>
          </div>
          <p v-if="validation" class="field-error" role="alert">{{ validation(language) }}</p>
          <section v-if="rooftopModel" class="parameter-section">
            <h2>{{ isChinese ? '模拟功率' : 'Simulated power' }}</h2>
            <button
              class="button subtle"
              type="button"
              :aria-pressed="heatmapEnabled"
              @click="toggleHeatmap"
            >
              {{ isChinese ? '功率热力图' : 'Power heatmap' }}
            </button>
            <template v-if="heatmapEnabled">
              <p>
                {{ isChinese ? '固定色阶：蓝色至橙色' : 'Fixed scale: blue to orange' }} · 0–{{
                  rooftopPowerLimit
                }}
                W
              </p>
              <p>
                <span :style="{ color: rooftopPowerPalette.missing }" aria-hidden="true">■</span>
                {{ isChinese ? '灰色表示缺测' : 'Gray means no reading' }}
              </p>
            </template>
            <label class="parameter-field">
              {{ isChinese ? '选择光伏组件' : 'Select solar module' }}
              <select v-model="selectedPanel">
                <option :value="undefined">{{ isChinese ? '请选择' : 'Select a module' }}</option>
                <option v-for="id in rooftopPanelIds" :key="id" :value="id">{{ id }}</option>
              </select>
            </label>
            <p role="status" data-testid="rooftop-power">{{ rooftopReadout }}</p>
          </section>
          <section v-if="modelArray" class="parameter-section">
            <h2>{{ t.panelColor }}</h2>
            <label class="parameter-field"
              >{{ t.panelId }}
              <input
                type="text"
                :placeholder="t.panelPlaceholder"
                :value="selectedPanel ?? ''"
                @input="selectedPanel = ($event.target as HTMLInputElement).value as PanelId"
              />
            </label>
            <div class="panel-color-row">
              <input v-model="panelColor" :aria-label="t.panelColor" type="color" />
              <button
                class="button subtle"
                type="button"
                :disabled="!selectedPanel || !modelArray.getPanel(selectedPanel)"
                @click="applyColor()"
              >
                {{ t.apply }}
              </button>
              <button
                class="button subtle"
                type="button"
                :disabled="!selectedPanel || !modelArray.getPanel(selectedPanel)"
                @click="applyColor(true)"
              >
                {{ t.reset }}
              </button>
            </div>
          </section>
          <section v-for="[name, fields] in groups" :key="name" class="parameter-section">
            <h2>{{ isChinese ? (groupsZh[name] ?? name) : name }}</h2>
            <label
              v-for="{ key, field, label, description } in fields"
              :key="key"
              class="parameter-field"
              :class="{ unavailable: isDisabled(key) }"
              :title="description"
            >
              <span>{{ label }}</span>
              <span v-if="field.kind === 'number'" class="number-input">
                <input
                  type="number"
                  :aria-label="label"
                  :value="draft[key]"
                  :min="field.min"
                  :max="field.max"
                  :step="field.step"
                  :disabled="isDisabled(key)"
                  @input="editParameter(key, ($event.target as HTMLInputElement).valueAsNumber)"
                />
                <span v-if="field.unit" class="unit" aria-hidden="true">{{ field.unit }}</span>
              </span>
              <span v-else-if="field.kind === 'select'" class="select-wrap">
                <select
                  :value="draft[key]"
                  @change="editParameter(key, ($event.target as HTMLSelectElement).value)"
                >
                  <option v-for="option in field.options" :key="option" :value="option">
                    {{ isChinese ? (optionsZh[option] ?? option) : option }}
                  </option>
                </select>
                <ChevronDown :size="13" />
              </span>
              <span v-else-if="field.kind === 'color'" class="color-wrap">
                <input
                  type="color"
                  :aria-label="label"
                  :value="String(draft[key] ?? field.default)"
                  @input="editParameter(key, ($event.target as HTMLInputElement).value)"
                />
                <span>{{ draft[key] }}</span>
              </span>
              <input
                v-else
                type="checkbox"
                class="toggle"
                :checked="Boolean(draft[key])"
                @change="editParameter(key, ($event.target as HTMLInputElement).checked)"
              />
            </label>
          </section>
        </div>

        <div v-else class="inspector-body">
          <div class="example-field">
            <label for="preset">{{ t.visualPreset }}</label>
            <div class="select-wrap">
              <select
                id="preset"
                :value="preset"
                @change="selectPreset(($event.target as HTMLSelectElement).value)"
              >
                <option v-for="(item, key) in presets" :key="key" :value="key">
                  {{ isChinese ? presetsZh[key] : item.label }}
                </option>
              </select>
              <ChevronDown :size="14" />
            </div>
          </div>
          <section class="parameter-section">
            <h2>{{ t.environment }}</h2>
            <label class="parameter-field"
              >{{ t.background }}
              <span class="color-wrap"
                ><input
                  v-model="appearance.background"
                  :aria-label="t.background"
                  type="color"
                /><span>{{ appearance.background }}</span></span
              ></label
            >
            <label class="parameter-field"
              >{{ t.sun }}
              <input v-model.number="appearance.sun" type="range" min="0" max="5" step="0.05"
            /></label>
            <label class="parameter-field"
              >{{ t.ambient }}
              <input v-model.number="appearance.ambient" type="range" min="0" max="4" step="0.05"
            /></label>
            <label class="parameter-field"
              >{{ t.exposure }}
              <input
                v-model.number="appearance.exposure"
                type="range"
                min="0.25"
                max="2.5"
                step="0.05"
            /></label>
            <label class="parameter-field"
              >{{ t.shadows }} <input v-model="appearance.shadows" class="toggle" type="checkbox"
            /></label>
          </section>
        </div>
        <div class="inspector-footer">
          <button
            class="button subtle code-button"
            type="button"
            :disabled="!current"
            @click="openDialog('export', 'typescript')"
          >
            <CodeXml :size="16" /> {{ t.usageCode }}
          </button>
        </div>
      </aside>
    </div>

    <dialog ref="dialog" aria-labelledby="dialog-title">
      <div class="dialog-header">
        <h2 id="dialog-title">
          {{ dialogMode === 'import' ? t.importTitle : t.exportTitle }}
        </h2>
        <button
          type="button"
          class="button ghost icon-button"
          :aria-label="t.close"
          @click="dialog?.close()"
        >
          <X :size="19" />
        </button>
      </div>
      <div v-if="dialogMode === 'import'" class="dialog-content">
        <label for="config-input">{{ t.pasteJson }}</label>
        <textarea id="config-input" v-model="jsonInput" rows="12" spellcheck="false"></textarea>
        <p v-if="importError" class="field-error" role="alert">{{ importError(language) }}</p>
        <div class="dialog-actions">
          <input
            ref="fileInput"
            :aria-label="t.chooseJson"
            type="file"
            hidden
            accept=".json,application/json"
            @change="onFile"
          />
          <button class="button subtle" type="button" @click="fileInput?.click()">
            {{ t.chooseJson }}
          </button>
          <button class="button primary" type="button" @click="importConfig">
            {{ t.load }}
          </button>
        </div>
      </div>
      <div v-else class="dialog-content">
        <div class="output-tabs" role="group" :aria-label="t.exportFormat">
          <button
            type="button"
            class="button subtle"
            :aria-pressed="output === 'json'"
            @click="output = 'json'"
          >
            JSON
          </button>
          <button
            type="button"
            class="button subtle"
            :aria-pressed="output === 'typescript'"
            @click="output = 'typescript'"
          >
            TypeScript
          </button>
        </div>
        <pre tabindex="0"><code>{{ outputContent }}</code></pre>
        <div class="dialog-actions export-actions">
          <button class="button subtle" type="button" @click="copyOutput">
            {{ output === 'json' ? t.copyJson : t.copyCode }}
          </button>
          <button
            v-if="output === 'json'"
            class="button primary"
            type="button"
            @click="downloadConfig"
          >
            <ArrowDownToLine :size="15" /> {{ t.downloadJson }}
          </button>
        </div>
      </div>
    </dialog>
    <output class="announcement" aria-live="polite">{{ status ? t[status] : '' }}</output>
  </div>
</template>

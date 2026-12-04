import { expect, test } from '@playwright/test'
import foundationConfigs from '../docs/releases/v0.1-visual-configs.json' with { type: 'json' }
import siteConfigs from '../docs/releases/v0.2-visual-configs.json' with { type: 'json' }
import inverterConfigs from '../docs/releases/v0.4-visual-configs.json' with { type: 'json' }
import energyConfigs from '../docs/releases/v0.4-alpha.2-visual-configs.json' with { type: 'json' }
import pressureCampus from '../examples/scenes/pressure-campus.json' with { type: 'json' }
import pvInstallation from '../examples/scenes/rooftop-pv-installation.json' with { type: 'json' }
import photovoltaicStation from '../examples/scenes/photovoltaic-station.json' with { type: 'json' }
import storageStation from '../examples/scenes/storage-station.json' with { type: 'json' }
import chargingStation from '../examples/scenes/charging-station.json' with { type: 'json' }

type CameraShot = 'detail' | 'overview'
const configs = { ...foundationConfigs, ...siteConfigs, ...inverterConfigs, ...energyConfigs }
type ConfiguredShot = {
  name: string
  fixture: keyof typeof configs
  shot?: CameraShot
}

const configuredShots: ConfiguredShot[] = [
  { name: 'factory', fixture: 'gable-workshop' },
  { name: 'factory-detail', fixture: 'gable-workshop', shot: 'detail' },
  { name: 'factory-flat', fixture: 'flat-logistics' },
  { name: 'factory-compact', fixture: 'utility-shop' },
  { name: 'solar-panel', fixture: 'portrait-module' },
  { name: 'solar-panel-overview', fixture: 'portrait-module', shot: 'overview' },
  { name: 'solar-panel-landscape', fixture: 'landscape-module' },
  { name: 'solar-array', fixture: 'standard-rooftop' },
  { name: 'solar-array-detail', fixture: 'standard-rooftop', shot: 'detail' },
  { name: 'solar-array-landscape', fixture: 'landscape-rows' },
  { name: 'office', fixture: 'campus-office' },
  { name: 'office-detail', fixture: 'campus-office', shot: 'detail' },
  { name: 'office-overview', fixture: 'campus-office', shot: 'overview' },
  { name: 'office-branch', fixture: 'branch-office' },
  { name: 'warehouse', fixture: 'distribution-hall' },
  { name: 'warehouse-detail', fixture: 'distribution-hall', shot: 'detail' },
  { name: 'warehouse-overview', fixture: 'distribution-hall', shot: 'overview' },
  { name: 'warehouse-local', fixture: 'local-warehouse' },
  { name: 'road', fixture: 'campus-avenue' },
  { name: 'road-detail', fixture: 'campus-avenue', shot: 'detail' },
  { name: 'road-overview', fixture: 'campus-avenue', shot: 'overview' },
  { name: 'road-service', fixture: 'service-road' },
  { name: 'fence', fixture: 'steel-picket' },
  { name: 'fence-detail', fixture: 'steel-picket', shot: 'detail' },
  { name: 'fence-overview', fixture: 'steel-picket', shot: 'overview' },
  { name: 'fence-wall', fixture: 'precast-wall' },
  { name: 'tree', fixture: 'verge-tree' },
  { name: 'tree-overview', fixture: 'verge-tree', shot: 'overview' },
  { name: 'tree-conifer', fixture: 'evergreen-screen' },
  { name: 'guardhouse', fixture: 'main-gatehouse' },
  { name: 'guardhouse-overview', fixture: 'main-gatehouse', shot: 'overview' },
  { name: 'guardhouse-compact', fixture: 'compact-gatehouse' },
  { name: 'parking-canopy', fixture: 'staff-parking' },
  { name: 'parking-canopy-overview', fixture: 'staff-parking', shot: 'overview' },
  { name: 'parking-canopy-visitor', fixture: 'visitor-parking' },
  { name: 'solar-inverter', fixture: 'six-input-inverter' },
  { name: 'solar-inverter-rear', fixture: 'six-input-inverter', shot: 'detail' },
  { name: 'solar-inverter-overview', fixture: 'six-input-inverter', shot: 'overview' },
  { name: 'solar-inverter-compact', fixture: 'compact-inverter' },
  { name: 'solar-combiner', fixture: 'six-inlet-combiner' },
  { name: 'solar-combiner-detail', fixture: 'six-inlet-combiner', shot: 'detail' },
  { name: 'solar-combiner-overview', fixture: 'six-inlet-combiner', shot: 'overview' },
  { name: 'solar-combiner-variant', fixture: 'wide-combiner' },
  { name: 'compact-substation', fixture: 'three-compartment-substation' },
  { name: 'compact-substation-detail', fixture: 'three-compartment-substation', shot: 'detail' },
  {
    name: 'compact-substation-overview',
    fixture: 'three-compartment-substation',
    shot: 'overview',
  },
  { name: 'compact-substation-variant', fixture: 'wide-substation' },
  { name: 'battery-container', fixture: 'four-door-container' },
  { name: 'battery-container-detail', fixture: 'four-door-container', shot: 'detail' },
  { name: 'battery-container-overview', fixture: 'four-door-container', shot: 'overview' },
  { name: 'battery-container-variant', fixture: 'six-door-container' },
  { name: 'storage-converter', fixture: 'three-bay-converter' },
  { name: 'storage-converter-detail', fixture: 'three-bay-converter', shot: 'detail' },
  { name: 'storage-converter-overview', fixture: 'three-bay-converter', shot: 'overview' },
  { name: 'storage-converter-variant', fixture: 'two-bay-converter' },
  { name: 'dc-charger', fixture: 'dual-charger' },
  { name: 'dc-charger-detail', fixture: 'dual-charger', shot: 'detail' },
  { name: 'dc-charger-overview', fixture: 'dual-charger', shot: 'overview' },
  { name: 'dc-charger-variant', fixture: 'single-charger' },
]

type VisualShot = {
  name: string
  model: string
  example?: string
  shot?: CameraShot
  expectedConfig?: (typeof configs)[keyof typeof configs]
}

const shots: VisualShot[] = [
  ...configuredShots.map(({ name, fixture, shot }) => {
    const config = configs[fixture]
    return { name, model: config.type, example: config.id, shot, expectedConfig: config }
  }),
  { name: 'industrial-park', model: 'industrial-park' },
  { name: 'logistics-campus', model: 'logistics-campus' },
  { name: 'service-yard', model: 'service-yard', example: 'yard-from-json' },
  { name: 'rooftop-workshop', model: 'service-yard', example: 'rooftop-workshop' },
]

for (const { name, model, example, shot, expectedConfig } of shots) {
  test(name + ' renders its reference view', async ({ page }) => {
    const query = new URLSearchParams({ capture: 'visual', model })
    if (example) query.set('example', example)
    if (shot) query.set('shot', shot)
    await page.goto('/?' + query)
    await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
    if (expectedConfig) {
      const config = await page.evaluate(() =>
        (
          window as Window & {
            industrial3dCapture?: { modelConfig: () => unknown }
          }
        ).industrial3dCapture?.modelConfig(),
      )
      // Compare the resolved model as well as the rendered image.
      expect(config).toEqual(expectedConfig)
    }
    await expect(page).toHaveScreenshot(name + '.png', { maxDiffPixelRatio: 0.012 })
  })
}

for (const [label, scene] of [
  ['pressure campus', pressureCampus],
  ['rooftop PV installation', pvInstallation],
  ['photovoltaic station', photovoltaicStation],
  ['storage station', storageStation],
  ['charging station', chargingStation],
] as const) {
  test(label + ' renders its reference view', async ({ page }) => {
    await page.goto('/qa/scene-render.html')
    await page.waitForFunction(() => Boolean(window.industrial3dSceneRender))
    await page.evaluate((source) => window.industrial3dSceneRender(source), JSON.stringify(scene))
    await expect(page.locator('#stage canvas')).toHaveScreenshot(scene.id + '.png', {
      maxDiffPixelRatio: 0.012,
    })
  })
}

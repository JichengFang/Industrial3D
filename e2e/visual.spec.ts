import { expect, test } from '@playwright/test'
import foundationConfigs from '../docs/releases/v0.1-visual-configs.json' with { type: 'json' }

type CameraShot = 'detail' | 'overview'
type FoundationShot = {
  name: string
  fixture: keyof typeof foundationConfigs
  shot?: CameraShot
}

const foundationShots: FoundationShot[] = [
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
]

type VisualShot = {
  name: string
  model: string
  example?: string
  shot?: CameraShot
  expectedConfig?: (typeof foundationConfigs)[keyof typeof foundationConfigs]
}

const shots: VisualShot[] = [
  ...foundationShots.map(({ name, fixture, shot }) => {
    const config = foundationConfigs[fixture]
    return { name, model: config.type, example: config.id, shot, expectedConfig: config }
  }),
  { name: 'industrial-park', model: 'industrial-park' },
  { name: 'office', model: 'office' },
  { name: 'warehouse', model: 'warehouse' },
  { name: 'road', model: 'road' },
  { name: 'fence', model: 'fence' },
  { name: 'fence-wall', model: 'fence', example: 'precast-wall' },
  { name: 'tree', model: 'tree' },
  { name: 'tree-conifer', model: 'tree', example: 'evergreen-screen' },
  { name: 'logistics-campus', model: 'logistics-campus' },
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

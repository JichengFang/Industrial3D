import { expect, test } from '@playwright/test'

const shots = [
  { name: 'factory', model: 'factory' },
  { name: 'factory-detail', model: 'factory', shot: '&shot=detail' },
  { name: 'solar-panel', model: 'solar-panel' },
  { name: 'solar-array', model: 'solar-array' },
  { name: 'industrial-park', model: 'industrial-park' },
  { name: 'office', model: 'office' },
  { name: 'warehouse', model: 'warehouse' },
  { name: 'road', model: 'road' },
  { name: 'fence', model: 'fence' },
  { name: 'fence-wall', model: 'fence', shot: '&example=precast-wall' },
  { name: 'tree', model: 'tree' },
  { name: 'tree-conifer', model: 'tree', shot: '&example=evergreen-screen' },
  { name: 'logistics-campus', model: 'logistics-campus' },
]

for (const capture of shots) {
  test(capture.name + ' renders its reference view', async ({ page }) => {
    await page.goto('/?capture=visual&model=' + capture.model + (capture.shot ?? ''))
    await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
    await expect(page).toHaveScreenshot(capture.name + '.png', { maxDiffPixelRatio: 0.012 })
  })
}

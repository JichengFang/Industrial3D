import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function openEnglishLab(page: Page, path = '/') {
  await page.goto(path)
  await page.getByRole('combobox', { name: '界面语言' }).selectOption('en')
}

test('renders the JSON service yard in Model Lab', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await openEnglishLab(page, '/?model=service-yard')
  await expect(page.getByRole('heading', { name: 'Equipment service yard' })).toBeVisible()
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByTestId('stats')).toContainText(/\d+ draw calls/)
  await page.getByRole('button', { name: 'View usage code' }).click()
  await expect(page.getByRole('dialog')).toContainText('createServiceYard(')
  await page.getByRole('button', { name: 'Close' }).click()
  const stats = page.getByTestId('stats')
  const originalStats = await stats.textContent()
  await page.locator('#examples').selectOption('rooftop-workshop')
  await expect(page.getByRole('checkbox', { name: 'Rooftop workshop' })).toBeChecked()
  await expect(stats).not.toHaveText(originalStats ?? '')
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  expect(errors).toEqual([])
})

test('switches between the three portable energy stations in Model Lab', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await openEnglishLab(page, '/?model=energy-station')
  await expect(page.getByRole('heading', { name: 'Energy stations' })).toBeVisible()
  const stats = page.getByTestId('stats')
  await expect(stats).toContainText(/\d+ draw calls/)
  for (const [example, type] of [
    ['storage-station', 'storage'],
    ['charging-station', 'charging'],
  ]) {
    const previous = await stats.textContent()
    await page.getByLabel('Example configuration').selectOption(example)
    await expect(page.getByLabel('Station type')).toHaveValue(type)
    await expect(stats).not.toHaveText(previous ?? '')
    await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  }
  expect(errors).toEqual([])
})

test('live factory parameters, presets, camera controls and type-safe usage snippet', async ({
  page,
}) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await openEnglishLab(page)
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('heading', { name: 'Industrial factory' })).toBeVisible()
  await page.getByLabel('Length', { exact: true }).fill('62')
  await expect(page.getByTestId('stats')).toContainText('63.5 ×')
  await page.getByLabel('Length', { exact: true }).fill('0')
  await expect(page.getByRole('alert')).toContainText('length:')
  await page.getByLabel('Example configuration').selectOption('flat-logistics')
  await expect(page.getByLabel('Roof pitch')).toBeDisabled()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByLabel('Camera view').selectOption('top')
  await page.getByRole('button', { name: 'Move model' }).click()
  await expect(page.getByRole('button', { name: 'Move model' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Reset camera' }).click()
  await expect(page.getByLabel('Camera view')).toHaveValue('perspective')
  await page.getByRole('button', { name: 'Lighting', exact: true }).click()
  await page.getByLabel('Visual preset').selectOption('dark')
  const lighting = page.getByLabel('Background')
  await expect(lighting).toHaveValue('#263139')
  await page.getByLabel('Shadows').uncheck()
  await page.getByRole('button', { name: 'View usage code' }).click()
  await expect(page.getByRole('dialog')).toContainText('const model = createFactory(')
  expect(errors).toEqual([])
})

test('exports actual JSON, validates malformed input and imports the downloaded model', async ({
  page,
}) => {
  await openEnglishLab(page)
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON' }).click()
  const download = await downloadEvent
  const config = JSON.parse(await readFile(await download.path(), 'utf8')) as {
    version: number
    type: string
  }
  expect(config).toMatchObject({ version: 1, type: 'factory', id: 'gable-workshop' })
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.getByRole('button', { name: 'Solar module', exact: true }).click()
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await page.getByLabel('Paste model JSON or choose a file.').fill('{')
  await page.getByRole('button', { name: 'Load configuration' }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid JSON')
  await page.locator('input[type=file]').setInputFiles(await download.path())
  await expect(page.getByLabel('Paste model JSON or choose a file.')).toHaveValue(/gable-workshop/)
  await page.getByRole('button', { name: 'Load configuration' }).click()
  await expect(page.getByRole('heading', { name: 'Industrial factory' })).toBeVisible()
  await expect(page.getByLabel('Length', { exact: true })).toHaveValue('54')
})

test('picks and colors a photovoltaic panel and keeps GPU counts bounded through regeneration', async ({
  page,
}) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await openEnglishLab(page, '/?model=solar-array')
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  await page.getByRole('button', { name: 'Import', exact: true }).click()
  await page.getByLabel('Paste model JSON or choose a file.').fill(
    JSON.stringify({
      version: 1,
      type: 'solar-array',
      id: 'one-panel',
      parameters: { rows: 1, columns: 1, tilt: 0 },
    }),
  )
  await page.getByRole('button', { name: 'Load configuration' }).click()
  await page.getByLabel('Camera view').selectOption('top')
  const canvas = page.locator('canvas')
  const rect = await canvas.boundingBox()
  if (!rect) throw new Error('Missing viewport canvas')
  await canvas.click({ position: { x: rect.width / 2, y: rect.height / 2 } })
  await expect(page.getByLabel('Panel ID')).toHaveValue('r0c0')
  const before = await canvas.screenshot()
  await page.getByRole('button', { name: 'Apply', exact: true }).click()
  const tinted = await canvas.screenshot()
  expect(tinted.equals(before)).toBe(false)
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  expect((await canvas.screenshot()).equals(before)).toBe(true)
  for (let rows = 2; rows <= 10; rows++) {
    await page.getByLabel('Rows', { exact: true }).fill(String(rows))
    const depth = (2.278 * rows + 0.48 * (rows - 1)).toFixed(rows < 4 ? 2 : 1)
    await expect(page.getByTestId('stats')).toContainText('× ' + depth + ' m')
  }
  await expect(page.getByTestId('stats')).toContainText('3 / 5 geo / tex')
  expect(errors).toEqual([])
})

test('uses a usable mobile viewport before the inspector without horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openEnglishLab(page)
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('heading', { name: 'Industrial factory' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.getByRole('combobox', { name: 'Interface language' }).selectOption('zh-CN')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  const stage = await page.getByTestId('viewport').boundingBox()
  const inspector = await page.getByRole('complementary').boundingBox()
  expect(stage?.height).toBeGreaterThan(300)
  expect(inspector?.y).toBeGreaterThan((stage?.y ?? 0) + (stage?.height ?? 0))
})

test('defaults to Chinese, switches live without losing edits and remembers the choice', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page).toHaveTitle('模型实验室 · Industrial3D')
  await expect(page.getByRole('heading', { name: '工业厂房', exact: true })).toBeVisible()
  await expect(page.getByLabel('屋顶形式').locator('option:checked')).toHaveText('双坡屋顶')
  await page.getByLabel('相机视角').selectOption('top')
  await page.getByLabel('长度', { exact: true }).fill('62')
  await expect(page.getByTestId('stats')).toContainText('63.5 ×')
  await page.getByLabel('长度', { exact: true }).fill('0')
  await expect(page.getByRole('alert')).toContainText('长度：请输入 8 至 180 之间的数值')
  await page.getByRole('combobox', { name: '界面语言' }).selectOption('en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByLabel('Camera view')).toHaveValue('top')
  await expect(page.getByLabel('Length', { exact: true })).toHaveValue('0')
  await expect(page.getByRole('alert')).toContainText('length:')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('"length": 62')
  await expect(page.getByRole('dialog')).toContainText('"roofType": "gable"')
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Interface language' })).toHaveValue('en')
  await page.getByRole('combobox', { name: 'Interface language' }).selectOption('zh-CN')
  await page.getByRole('button', { name: '导入', exact: true }).click()
  await page.getByLabel('粘贴模型 JSON，或选择文件。').fill('{')
  await page.getByRole('button', { name: '加载配置' }).click()
  await expect(page.getByRole('alert')).toContainText('JSON 格式无效')
})

test('finds new models by bilingual name and edits the warehouse configuration', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  const search = page.getByRole('searchbox', { name: '搜索模型' })
  await search.fill('does-not-exist')
  await expect(page.getByText('没有匹配的模型。')).toBeVisible()
  await search.fill('warehouse')
  const library = page.getByRole('navigation', { name: '模型库' })
  await expect(library.getByRole('button')).toHaveCount(1)
  await library.getByRole('button', { name: '装卸仓库' }).click()
  await expect(page.getByRole('heading', { name: '装卸仓库', exact: true })).toBeVisible()
  const docks = page.getByLabel('装卸月台数')
  await docks.fill('20')
  await expect(page.getByRole('alert')).toContainText('装卸门间须预留')
  await docks.fill('7')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: '查看用法代码' }).click()
  await expect(page.getByRole('dialog')).toContainText('createWarehouse(')
  await expect(page.getByRole('dialog')).toContainText('"docks": 7')
})

test('flat rooftop example toggles heatmap and distinguishes zero watts from missing telemetry', async ({
  page,
}) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await openEnglishLab(page, '/?model=rooftop-heatmap')
  const viewport = page.getByTestId('viewport')
  await expect(viewport).toHaveAttribute('data-ready', 'true')
  await expect(page.getByRole('heading', { name: 'Rooftop power heatmap' })).toBeVisible()
  const toggle = page.getByRole('button', { name: 'Power heatmap', exact: true })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  const canvas = viewport.locator('canvas')
  const normal = await canvas.screenshot()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Gray means no reading')).toBeVisible()
  await expect.poll(async () => (await canvas.screenshot()).equals(normal)).toBe(false)
  const panel = page.getByLabel('Select solar module')
  const power = page.getByTestId('rooftop-power')
  await panel.selectOption('r0c2')
  await expect(power).toHaveText('r0c2 · 0 W')
  await panel.selectOption('r1c2')
  await expect(power).toHaveText('r1c2 · No reading')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByText('Gray means no reading')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('loads the gatehouse and parking canopy from the library and rebuilds their variants', async ({
  page,
}) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await openEnglishLab(page)
  const library = page.getByRole('navigation', { name: 'Model library' })
  const viewport = page.getByTestId('viewport')
  const stats = page.getByTestId('stats')
  await library.getByRole('button', { name: 'Gatehouse' }).click()
  await expect(viewport).toHaveAttribute('data-ready', 'true')
  await expect(stats).toContainText('5.22 ×')
  await page.getByLabel('Example configuration').selectOption('compact-gatehouse')
  await expect(page.getByLabel('Front canopy')).not.toBeChecked()
  await expect(stats).toContainText('3.62 ×')
  await library.getByRole('button', { name: 'Steel parking canopy' }).click()
  await expect(stats).toContainText('11.3 ×')
  await page.getByLabel('Example configuration').selectOption('visitor-parking')
  await expect(page.getByLabel('Parking bays')).toHaveValue('2')
  await expect(stats).toContainText('6.18 ×')
  await page.getByLabel('Parking bays').fill('3')
  await expect(stats).toContainText('9.03 ×')
  expect(errors).toEqual([])
})

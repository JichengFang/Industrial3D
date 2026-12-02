import { expect, test } from '@playwright/test'
import { cpus, release, totalmem } from 'node:os'
import { env } from 'node:process'

const hardware = env.INDUSTRIAL3D_GPU === '1'

test('v0.1 renders 1000 instanced modules at 1080p', async ({ page, browser }, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() => window.industrial3dReleaseAudit.measureArray())
  const evidence = {
    browser: browser.version(),
    os: release(),
    cpu: cpus()[0]?.model.trim(),
    ramGiB: Number((totalmem() / 1024 ** 3).toFixed(2)),
    ...result,
  }
  console.log(JSON.stringify(evidence))
  await testInfo.attach('stress-1000.json', {
    body: JSON.stringify(evidence, null, 2),
    contentType: 'application/json',
  })
  expect(result).toMatchObject({
    modules: 1000,
    width: 1920,
    height: 1080,
    dpr: 1,
    antialias: true,
  })
  expect(result.calls).toBeLessThan(15)
  if (hardware) {
    expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
    expect(result.fps).toBeGreaterThanOrEqual(30)
  }
})

test('v0.1 returns WebGL resources to baseline after 100 model lifecycles', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const evidence = await page.evaluate(() => window.industrial3dReleaseAudit.cycleModels())
  console.log(JSON.stringify(evidence))
  await testInfo.attach('lifecycle-100.json', {
    body: JSON.stringify(evidence, null, 2),
    contentType: 'application/json',
  })
  expect(evidence.totals).toEqual({ factory: 34, 'solar-panel': 33, 'solar-array': 33 })
  expect(evidence.final).toEqual(evidence.baseline)
  expect(evidence.afterSentinelDisposal).toEqual(evidence.rendererBaseline)
})

test('v0.1 lab loads locally and renders three factory presets', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Missing Model Lab base URL')
  const origin = new URL(baseURL).origin
  const external: string[] = []
  await page.route(/^https?:/, (route) => {
    const url = route.request().url()
    if (new URL(url).origin === origin) return route.continue()
    external.push(url)
    return route.abort()
  })
  await page.goto('/')
  await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
  const presets = page.locator('#examples')
  const cases = [
    { id: 'gable-workshop', length: '55.5' },
    { id: 'flat-logistics', length: '65.3' },
    { id: 'utility-shop', length: '26.0' },
  ]
  for (const preset of cases) {
    await presets.selectOption(preset.id)
    await expect(page.getByTestId('stats')).toContainText(preset.length + ' ×')
  }
  expect(external).toEqual([])
})

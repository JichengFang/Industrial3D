import { expect, test, type TestInfo } from '@playwright/test'
import { cpus, release, totalmem } from 'node:os'
import { env } from 'node:process'

const hardware = env.INDUSTRIAL3D_GPU === '1'

async function attachEvidence(testInfo: TestInfo, label: string, evidence: unknown) {
  console.log(JSON.stringify(evidence))
  await testInfo.attach(label + '.json', {
    body: JSON.stringify(evidence, null, 2),
    contentType: 'application/json',
  })
}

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
  await attachEvidence(testInfo, 'stress-1000', evidence)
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
  await attachEvidence(testInfo, 'lifecycle-100', evidence)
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

const scenarios = [
  'factory',
  'solar-panel',
  'office',
  'warehouse',
  'road',
  'fence',
  'tree',
  'guardhouse',
  'parking-canopy',
  'logistics-campus',
] as const

for (const scenario of scenarios) {
  test('v0.2 renders ' + scenario + ' at 1080p', async ({ page, browser }, testInfo) => {
    test.setTimeout(180_000)
    await page.goto('/qa/release-audit.html')
    await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
    const result = await page.evaluate(
      (scenario) => window.industrial3dReleaseAudit.measureSite(scenario),
      scenario,
    )
    await attachEvidence(testInfo, scenario, {
      browser: browser.version(),
      os: release(),
      cpu: cpus()[0]?.model.trim(),
      ramGiB: Number((totalmem() / 1024 ** 3).toFixed(2)),
      ...result,
    })
    expect(result).toMatchObject({
      type: scenario,
      width: 1920,
      height: 1080,
      dpr: 1,
      antialias: true,
    })
    expect(result.calls).toBeGreaterThan(0)
    if (hardware) {
      expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
      expect(result.fps).toBeGreaterThanOrEqual(30)
    }
  })
}

test('v0.2 returns WebGL resources to baseline after 100 site model lifecycles', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const evidence = await page.evaluate(() => window.industrial3dReleaseAudit.cycleSiteModels())
  await attachEvidence(testInfo, 'site-lifecycle-100', evidence)
  expect(evidence.totals).toEqual({
    guardhouse: 15,
    'parking-canopy': 15,
    fence: 14,
    office: 14,
    road: 14,
    tree: 14,
    warehouse: 14,
  })
  expect(evidence.final).toEqual(evidence.baseline)
  expect(evidence.afterSentinelDisposal).toEqual(evidence.rendererBaseline)
})

test('v0.3 renders the mounted rooftop workshop at 1080p', async ({ page, browser }, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() => window.industrial3dReleaseAudit.measureMountedWorkshop())
  await attachEvidence(testInfo, 'rooftop-workshop', {
    browser: browser.version(),
    os: release(),
    cpu: cpus()[0]?.model.trim(),
    ramGiB: Number((totalmem() / 1024 ** 3).toFixed(2)),
    ...result,
  })
  expect(result).toMatchObject({
    preset: 'v03-workshop',
    width: 1920,
    height: 1080,
    dpr: 1,
    antialias: true,
  })
  expect(result.calls).toBeGreaterThan(0)
  if (hardware) {
    expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
    expect(result.fps).toBeGreaterThanOrEqual(30)
  }
})

test('v0.3 returns WebGL resources to baseline after 100 mounted workshop lifecycles', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() => window.industrial3dReleaseAudit.cycleMountedWorkshop())
  await attachEvidence(testInfo, 'rooftop-workshop-lifecycle-100', result)
  expect(result.totals).toEqual({ 'service-yard': 100 })
  expect(result.final).toEqual(result.baseline)
  expect(result.afterSentinelDisposal).toEqual(result.rendererBaseline)
})

test('v0.3 renders 20 buildings, 5000 rooftop modules and 200 trees at 1080p', async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() => window.industrial3dReleaseAudit.measurePressureCampus())
  await attachEvidence(testInfo, 'pressure-campus', {
    browser: browser.version(),
    os: release(),
    cpu: cpus()[0]?.model.trim(),
    ramGiB: Number((totalmem() / 1024 ** 3).toFixed(2)),
    ...result,
  })
  expect(result).toMatchObject({
    preset: 'pressure-campus',
    width: 1920,
    height: 1080,
    dpr: 1,
    antialias: true,
    buildings: 20,
    arrays: 20,
    modules: 5000,
    trees: 200,
    roads: 4,
  })
  expect(result.calls).toBeGreaterThan(0)
  if (hardware) {
    expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
    expect(result.fps).toBeGreaterThanOrEqual(30)
  }
})

test('v0.3 returns WebGL resources to baseline after 10 pressure campus lifecycles', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() => window.industrial3dReleaseAudit.cyclePressureCampus())
  await attachEvidence(testInfo, 'pressure-campus-lifecycle-10', result)
  expect(result.totals).toEqual({ 'scene-json': 10 })
  expect(result.final).toEqual(result.baseline)
  expect(result.afterSentinelDisposal).toEqual(result.rendererBaseline)
})

test('v0.4 renders the solar string inverter at 1080p', async ({ page, browser }, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() =>
    window.industrial3dReleaseAudit.measureSite('solar-inverter'),
  )
  await attachEvidence(testInfo, 'solar-inverter', {
    browser: browser.version(),
    os: release(),
    cpu: cpus()[0]?.model.trim(),
    ramGiB: Number((totalmem() / 1024 ** 3).toFixed(2)),
    ...result,
  })
  expect(result).toMatchObject({
    type: 'solar-inverter',
    width: 1920,
    height: 1080,
    dpr: 1,
    antialias: true,
  })
  expect(result.calls).toBeGreaterThan(0)
  if (hardware) {
    expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
    expect(result.fps).toBeGreaterThanOrEqual(30)
  }
})

test('v0.4 returns WebGL resources to baseline after 100 inverter lifecycles', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/qa/release-audit.html')
  await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
  const result = await page.evaluate(() => window.industrial3dReleaseAudit.cycleSolarInverters())
  await attachEvidence(testInfo, 'solar-inverter-lifecycle-100', result)
  expect(result.totals).toEqual({ 'solar-inverter': 100 })
  expect(result.final).toEqual(result.baseline)
  expect(result.afterSentinelDisposal).toEqual(result.rendererBaseline)
})

for (const scenario of [
  'solar-combiner',
  'compact-substation',
  'battery-container',
  'storage-converter',
  'dc-charger',
  'photovoltaic-station',
  'storage-station',
  'charging-station',
] as const) {
  test('v0.4 renders ' + scenario + ' at 1080p', async ({ page, browser }, testInfo) => {
    test.setTimeout(180_000)
    await page.goto('/qa/release-audit.html')
    await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
    const result = await page.evaluate(async (name) => {
      const audit = window.industrial3dReleaseAudit
      switch (name) {
        case 'photovoltaic-station':
        case 'storage-station':
        case 'charging-station':
          return audit.measureEnergyStation(name)
        default:
          return audit.measureSite(name)
      }
    }, scenario)
    await attachEvidence(testInfo, scenario, {
      browser: browser.version(),
      os: release(),
      cpu: cpus()[0]?.model.trim(),
      ramGiB: Number((totalmem() / 1024 ** 3).toFixed(2)),
      ...result,
    })
    expect(result).toMatchObject({ width: 1920, height: 1080, dpr: 1, antialias: true })
    expect('station' in result ? result.station : result.type).toBe(scenario)
    expect(result.calls).toBeGreaterThan(0)
    if (hardware) {
      expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
      expect(result.fps).toBeGreaterThanOrEqual(30)
    }
  })
}

for (const [method, totals] of [
  [
    'cycleEnergyEquipment',
    {
      'solar-combiner': 20,
      'compact-substation': 20,
      'battery-container': 20,
      'storage-converter': 20,
      'dc-charger': 20,
    },
  ],
  ['cycleEnergyStations', { 'scene-json': 12 }],
] as const) {
  const label = method === 'cycleEnergyEquipment' ? 'energy-equipment' : 'energy-stations'
  test(
    'v0.4 releases GPU resources after repeated ' + label + ' renders',
    async ({ page }, testInfo) => {
      test.setTimeout(180_000)
      await page.goto('/qa/release-audit.html')
      await page.waitForFunction(() => Boolean(window.industrial3dReleaseAudit))
      const result = await page.evaluate((name) => window.industrial3dReleaseAudit[name](), method)
      await attachEvidence(testInfo, label + '-lifecycle', result)
      expect(result.totals).toEqual(totals)
      expect(result.final).toEqual(result.baseline)
      expect(result.afterSentinelDisposal).toEqual(result.rendererBaseline)
    },
  )
}

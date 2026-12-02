import { expect, test } from '@playwright/test'
import { cpus, platform, release } from 'node:os'
import { env } from 'node:process'

const hardware = env.INDUSTRIAL3D_GPU === '1'

for (const model of [
  { name: '50 modules', query: 'model=solar-array', count: 50, maxCalls: 15 },
  {
    name: '10,000 modules',
    query: 'model=solar-array&example=large-array',
    count: 10_000,
    maxCalls: 15,
  },
  { name: 'Industrial solar park', query: 'model=industrial-park', count: 427, maxCalls: 125 },
  { name: 'Logistics campus', query: 'model=logistics-campus', count: 0, maxCalls: 100 },
]) {
  test('measure ' + model.name, async ({ page, browser }) => {
    await page.goto('/?capture=visual&' + model.query)
    await expect(page.getByTestId('viewport')).toHaveAttribute('data-ready', 'true')
    test.setTimeout(120_000)
    const result = await page.evaluate(
      async (frames) => {
        const harness = (
          window as Window & {
            industrial3dCapture?: {
              benchmark: (
                frames: number,
              ) => Promise<{ calls: number; triangles: number; fps: number; renderer: string }>
            }
          }
        ).industrial3dCapture
        if (!harness) throw new Error('Benchmark harness did not load')
        return harness.benchmark(frames)
      },
      hardware ? 60 : model.count === 10_000 ? 12 : 45,
    )
    console.log(
      JSON.stringify({
        model: model.name,
        modules: model.count,
        os: platform() + ' ' + release(),
        cpu: cpus()[0]?.model,
        chromium: browser.version(),
        ...result,
      }),
    )
    expect(result.fps).toBeGreaterThan(0)
    expect(result.calls).toBeLessThan(model.maxCalls)
    if (hardware) expect(result.renderer).not.toMatch(/swiftshader|llvmpipe|basic render|software/i)
  })
}

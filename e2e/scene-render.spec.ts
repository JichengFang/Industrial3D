import { expect, test } from '@playwright/test'
import serviceYard from '../examples/scenes/service-yard.json' with { type: 'json' }
import rooftopWorkshop from '../examples/scenes/rooftop-workshop.json' with { type: 'json' }

test('renders different scene files in order after an invalid batch input', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.goto('/qa/scene-render.html')
  await page.waitForFunction(() => Boolean(window.industrial3dSceneRender))
  const render = (text: string) =>
    page.evaluate((json) => window.industrial3dSceneRender(json), text)
  const canvas = page.locator('#stage canvas')

  const first = await render(JSON.stringify(serviceYard))
  expect(first.id).toBe('equipment-service-yard')
  expect(first.triangles).toBeGreaterThan(0)
  const firstImage = await canvas.screenshot()

  await expect(render('{')).rejects.toThrow('configuration: Invalid JSON')
  await expect(render('{"version":1,"id":"empty","models":[]}')).rejects.toThrow(
    'The scene has no renderable geometry',
  )
  const next = await render(JSON.stringify(rooftopWorkshop))
  expect(next.id).toBe('rooftop-workshop')
  expect(next.triangles).toBeGreaterThan(0)
  expect(firstImage.equals(await canvas.screenshot())).toBe(false)
  expect(errors).toEqual([])
})

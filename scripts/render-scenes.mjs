import console from 'node:console'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

async function renderScenes(output, sources) {
  await mkdir(output, { recursive: true })
  const server = await createServer({
    root: fileURLToPath(new URL('../apps/playground', import.meta.url)),
    logLevel: 'error',
    server: { host: '127.0.0.1', hmr: false },
  })
  try {
    await server.listen(0)
    const address = server.httpServer?.address()
    if (!address || typeof address === 'string') throw new Error('Scene renderer has no HTTP port')
    const browser = await chromium.launch({
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    try {
      const page = await browser.newPage({
        viewport: { width: 1100, height: 720 },
        deviceScaleFactor: 1,
      })
      await page.goto(`http://127.0.0.1:${address.port}/qa/scene-render.html`)
      await page.waitForFunction(() => Boolean(globalThis.industrial3dSceneRender))
      const canvas = page.locator('#stage canvas')
      for (const [index, source] of sources.entries()) {
        try {
          const text = await readFile(source, 'utf8')
          const result = await page.evaluate(
            (json) => globalThis.industrial3dSceneRender(json),
            text.replace(/^\uFEFF/, ''),
          )
          const sequence = String(index + 1).padStart(String(sources.length).length, '0')
          const file = join(output, `${sequence}-${result.id}.png`)
          await writeFile(file, await canvas.screenshot(), { flag: 'wx' })
          console.log(file)
        } catch (error) {
          const message = error instanceof Error ? error.message.split('\n', 1)[0] : String(error)
          console.error(`${source}: ${message}`)
          process.exitCode = 1
        }
      }
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

const [output, ...sources] = process.argv.slice(2)
if (!output || sources.length === 0) {
  console.error('Usage: pnpm render:scenes <output-directory> <scene.json> [<scene.json> ...]')
  process.exitCode = 1
} else {
  await renderScenes(output, sources)
}

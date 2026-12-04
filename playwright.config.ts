import { defineConfig } from '@playwright/test'
import { env, platform } from 'node:process'

const hardwarePerformance = env.INDUSTRIAL3D_GPU === '1'
const hardwareOptions = hardwarePerformance
  ? {
      channel: 'chromium',
      launchOptions: {
        args: platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : ['--enable-gpu'],
      },
    }
  : {}

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 45_000,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    browserName: 'chromium',
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    trace: 'retain-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'pnpm --filter @industrial3d/playground dev --port 5173 --strictPort',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !env.CI,
  },
  projects: [
    { name: 'browser', testMatch: ['lab.spec.ts', 'scene-render.spec.ts'] },
    {
      name: 'visual',
      testMatch: 'visual.spec.ts',
      snapshotPathTemplate: '{testDir}/../apps/docs/public/models/{arg}{ext}',
      use: { viewport: { width: 1100, height: 720 } },
    },
    {
      name: 'performance',
      testMatch: 'performance.spec.ts',
      use: {
        viewport: { width: 1100, height: 720 },
        ...hardwareOptions,
      },
    },
    {
      name: 'release-audit',
      testMatch: 'release-audit.spec.ts',
      use: { viewport: { width: 1920, height: 1080 }, ...hardwareOptions },
    },
  ],
})

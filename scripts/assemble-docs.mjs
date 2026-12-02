import { cp } from 'node:fs/promises'
import { URL } from 'node:url'

const root = new URL('../', import.meta.url)
const dist = new URL('apps/playground/dist/', root)

await cp(new URL('apps/docs/.vitepress/dist/', root), new URL('docs/', dist), { recursive: true })
await Promise.all(
  ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'licenses/'].map((path) =>
    cp(new URL(path, root), new URL(path, dist), { recursive: true }),
  ),
)

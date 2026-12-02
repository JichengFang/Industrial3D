import { BoxGeometry, type Texture } from 'three'

interface Disposable {
  dispose(): void
}
interface CacheEntry {
  resource: Disposable
  references: number
}
const shared = new Map<string, CacheEntry>()

/** Owns disposables and leases cached objects across live models. */
export class ModelResources {
  private readonly owned = new Set<Disposable>()
  private readonly leases = new Map<string, CacheEntry>()
  private disposed = false

  own<T extends Disposable>(resource: T): T {
    this.assertLive()
    this.owned.add(resource)
    return resource
  }

  box(): BoxGeometry {
    return this.cache('geometry:unit-box', () => new BoxGeometry(1, 1, 1))
  }

  texture<T extends Texture>(key: string, create: () => T): T {
    return this.cache('texture:' + key, create)
  }

  private cache<T extends Disposable>(key: string, create: () => T): T {
    this.assertLive()
    let entry = this.leases.get(key)
    if (!entry) {
      entry = shared.get(key) ?? { resource: create(), references: 0 }
      entry.references += 1
      shared.set(key, entry)
      this.leases.set(key, entry)
    }
    return entry.resource as T
  }

  private assertLive() {
    if (this.disposed) throw new Error('Model resources have already been disposed')
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    for (const resource of this.owned) resource.dispose()
    for (const [key, entry] of this.leases) {
      entry.references -= 1
      if (entry.references === 0) {
        shared.delete(key)
        entry.resource.dispose()
      }
    }
    this.owned.clear()
    this.leases.clear()
  }
}

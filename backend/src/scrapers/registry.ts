import type { ISourceAdapter } from './base/ISourceAdapter'
import { XinbiqugeAdapter } from './sources/xinbiquge'

export const adapterRegistry = new Map<string, ISourceAdapter>([
  ['xinbiquge', new XinbiqugeAdapter()],
])

/**
 * Get a single adapter by sourceId.
 * Returns undefined if not found.
 */
export function getAdapter(sourceId: string): ISourceAdapter | undefined {
  return adapterRegistry.get(sourceId)
}

/**
 * Get all registered adapters as an array.
 */
export function getAllAdapters(): ISourceAdapter[] {
  return Array.from(adapterRegistry.values())
}

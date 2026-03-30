import { http } from './http'
import type { ShelfItem, AddShelfParams } from '@shared/shelf'

export function getShelf(): Promise<ShelfItem[]> {
  return http.get('/shelf') as unknown as Promise<ShelfItem[]>
}

export function addToShelf(params: AddShelfParams): Promise<ShelfItem> {
  return http.post('/shelf', params) as unknown as Promise<ShelfItem>
}

export function removeFromShelf(sourceId: string, bookId: string): Promise<void> {
  return http.delete(`/shelf/${sourceId}/${bookId}`) as unknown as Promise<void>
}

export function checkInShelf(sourceId: string, bookId: string): Promise<boolean> {
  return http.get(`/shelf/${sourceId}/${bookId}/check`) as unknown as Promise<boolean>
}

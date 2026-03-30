import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { z } from 'zod'
import type { ApiResponse, PageData } from '@shared/api'
import type { SearchBookItem } from '@shared/search'
import { searchBooks } from '../services/searchService'
import { get, set } from '../cache/cacheHelper'
import { ScraperError } from '../scrapers/base/ISourceAdapter'

const searchQuerySchema = z.object({
  q: z.string().min(1, 'Search keyword cannot be empty'),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(20),
  sources: z.string().optional(),
})

const SEARCH_CACHE_TTL = 600  // 10 minutes

export async function searchRoutes(
  fastify: FastifyInstance,
  _opts: FastifyPluginOptions,
) {
  fastify.get('/search', async (request, reply) => {
    const parseResult = searchQuerySchema.safeParse(request.query)
    if (!parseResult.success) {
      const response: ApiResponse<null> = {
        code: 400,
        message: parseResult.error.errors.map((e) => e.message).join('; '),
        data: null,
        timestamp: Date.now(),
      }
      return reply.status(400).send(response)
    }

    const { q, page, pageSize } = parseResult.data
    const cacheKey = `search:${encodeURIComponent(q)}:${page}`

    const cached = await get<PageData<SearchBookItem>>(fastify.redis, cacheKey)
    if (cached !== null) {
      const response: ApiResponse<PageData<SearchBookItem>> = {
        code: 0,
        message: 'ok',
        data: cached,
        timestamp: Date.now(),
      }
      return reply.send(response)
    }

    try {
      const results = await searchBooks(q, page)
      const list = results.slice(0, pageSize)
      const pageData: PageData<SearchBookItem> = {
        list,
        total: results.length,
        page,
        pageSize,
        hasMore: results.length >= pageSize,
      }

      await set(fastify.redis, cacheKey, pageData, SEARCH_CACHE_TTL)

      const response: ApiResponse<PageData<SearchBookItem>> = {
        code: 0,
        message: 'ok',
        data: pageData,
        timestamp: Date.now(),
      }
      return reply.send(response)
    } catch (err) {
      if (err instanceof ScraperError) {
        const response: ApiResponse<null> = {
          code: 502,
          message: `Data source fetch failed: ${err.message}`,
          data: null,
          timestamp: Date.now(),
        }
        return reply.status(502).send(response)
      }
      throw err
    }
  })
}

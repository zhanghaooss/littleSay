import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { z } from 'zod'
import type { ApiResponse } from '@shared/api'
import type { BookDetail } from '@shared/book'
import type { ChapterItem } from '@shared/chapter'
import { getBookDetail, getTableOfContents } from '../services/bookService'
import { ScraperError } from '../scrapers/base/ISourceAdapter'

const tocQuerySchema = z.object({
  order: z.enum(['asc', 'desc']).optional().default('asc'),
})

export async function bookRoutes(
  fastify: FastifyInstance,
  _opts: FastifyPluginOptions,
) {
  // GET /api/book/:sourceId/:bookId
  fastify.get<{ Params: { sourceId: string; bookId: string } }>(
    '/book/:sourceId/:bookId',
    async (request, reply) => {
      const { sourceId, bookId } = request.params

      try {
        const detail = await getBookDetail(fastify.redis, sourceId, bookId)
        const response: ApiResponse<BookDetail> = {
          code: 0,
          message: 'ok',
          data: detail,
          timestamp: Date.now(),
        }
        return reply.send(response)
      } catch (err) {
        if (err instanceof ScraperError) {
          const isNotFound = err.message.includes('not found')
          const code = isNotFound ? 404 : 502
          const status = isNotFound ? 404 : 502
          const response: ApiResponse<null> = {
            code,
            message: err.message,
            data: null,
            timestamp: Date.now(),
          }
          return reply.status(status).send(response)
        }
        throw err
      }
    },
  )

  // GET /api/book/:sourceId/:bookId/toc
  fastify.get<{ Params: { sourceId: string; bookId: string } }>(
    '/book/:sourceId/:bookId/toc',
    async (request, reply) => {
      const { sourceId, bookId } = request.params

      const parseResult = tocQuerySchema.safeParse(request.query)
      if (!parseResult.success) {
        const response: ApiResponse<null> = {
          code: 400,
          message: parseResult.error.errors.map((e) => e.message).join('; '),
          data: null,
          timestamp: Date.now(),
        }
        return reply.status(400).send(response)
      }

      const { order } = parseResult.data

      try {
        const chapters = await getTableOfContents(
          fastify.redis,
          sourceId,
          bookId,
          order,
        )
        const response: ApiResponse<ChapterItem[]> = {
          code: 0,
          message: 'ok',
          data: chapters,
          timestamp: Date.now(),
        }
        return reply.send(response)
      } catch (err) {
        if (err instanceof ScraperError) {
          const isNotFound = err.message.includes('not found')
          const code = isNotFound ? 404 : 502
          const status = isNotFound ? 404 : 502
          const response: ApiResponse<null> = {
            code,
            message: err.message,
            data: null,
            timestamp: Date.now(),
          }
          return reply.status(status).send(response)
        }
        throw err
      }
    },
  )
}

import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { z } from 'zod'
import type { ApiResponse } from '@shared/api'
import type { ChapterContent } from '@shared/chapter'
import { getChapterContent } from '../services/chapterService'
import { ScraperError } from '../scrapers/base/ISourceAdapter'

const chapterQuerySchema = z.object({
  bookId: z.string().min(1, 'bookId is required'),
})

export async function chapterRoutes(
  fastify: FastifyInstance,
  _opts: FastifyPluginOptions,
) {
  // GET /api/chapter/:sourceId/:chapterId?bookId=...
  fastify.get<{ Params: { sourceId: string; chapterId: string } }>(
    '/chapter/:sourceId/:chapterId',
    async (request, reply) => {
      const { sourceId, chapterId } = request.params

      const parseResult = chapterQuerySchema.safeParse(request.query)
      if (!parseResult.success) {
        const response: ApiResponse<null> = {
          code: 400,
          message: parseResult.error.errors.map((e) => e.message).join('; '),
          data: null,
          timestamp: Date.now(),
        }
        return reply.status(400).send(response)
      }

      const { bookId } = parseResult.data

      try {
        const content = await getChapterContent(
          fastify.redis,
          sourceId,
          chapterId,
          bookId,
        )
        const response: ApiResponse<ChapterContent> = {
          code: 0,
          message: 'ok',
          data: content,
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

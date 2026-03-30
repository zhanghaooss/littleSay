import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { z } from 'zod'
import type { ApiResponse } from '@shared/api'
import type { ReadingProgress } from '@shared/progress'
import { findOne, upsert } from '../db/repositories/progressRepo'

const updateProgressBodySchema = z.object({
  sourceId: z.string().min(1),
  bookId: z.string().min(1),
  chapterId: z.string().min(1),
  chapterTitle: z.string().optional().default(''),
  chapterIndex: z.number().int().min(0),
  scrollPercent: z.number().min(0).max(100),
})

export async function progressRoutes(
  fastify: FastifyInstance,
  _opts: FastifyPluginOptions,
) {
  // PATCH /api/progress
  fastify.patch('/progress', async (request, reply) => {
    const parseResult = updateProgressBodySchema.safeParse(request.body)
    if (!parseResult.success) {
      const response: ApiResponse<null> = {
        code: 400,
        message: parseResult.error.errors.map((e) => e.message).join('; '),
        data: null,
        timestamp: Date.now(),
      }
      return reply.status(400).send(response)
    }

    upsert(fastify.db, parseResult.data)
    const updated = findOne(fastify.db, parseResult.data.sourceId, parseResult.data.bookId)

    const response: ApiResponse<ReadingProgress | null> = {
      code: 0,
      message: 'ok',
      data: updated,
      timestamp: Date.now(),
    }
    return reply.send(response)
  })

  // GET /api/progress/:sourceId/:bookId
  fastify.get<{ Params: { sourceId: string; bookId: string } }>(
    '/progress/:sourceId/:bookId',
    async (request, reply) => {
      const { sourceId, bookId } = request.params
      const progress = findOne(fastify.db, sourceId, bookId)

      if (!progress) {
        const response: ApiResponse<null> = {
          code: 404,
          message: 'No reading progress found',
          data: null,
          timestamp: Date.now(),
        }
        return reply.status(404).send(response)
      }

      const response: ApiResponse<ReadingProgress> = {
        code: 0,
        message: 'ok',
        data: progress,
        timestamp: Date.now(),
      }
      return reply.send(response)
    },
  )
}

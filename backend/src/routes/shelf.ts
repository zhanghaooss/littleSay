import type { FastifyInstance, FastifyPluginOptions } from 'fastify'
import { z } from 'zod'
import type { ApiResponse } from '@shared/api'
import type { ShelfItem } from '@shared/shelf'
import { findAll, findOne, insert, remove } from '../db/repositories/shelfRepo'

const addShelfBodySchema = z.object({
  sourceId: z.string().min(1),
  bookId: z.string().min(1),
  title: z.string().min(1),
  author: z.string().optional().default(''),
  cover: z.string().optional().default(''),
})

export async function shelfRoutes(
  fastify: FastifyInstance,
  _opts: FastifyPluginOptions,
) {
  // GET /api/shelf
  fastify.get('/shelf', async (_request, reply) => {
    const items = findAll(fastify.db)
    const response: ApiResponse<ShelfItem[]> = {
      code: 0,
      message: 'ok',
      data: items,
      timestamp: Date.now(),
    }
    return reply.send(response)
  })

  // POST /api/shelf
  fastify.post('/shelf', async (request, reply) => {
    const parseResult = addShelfBodySchema.safeParse(request.body)
    if (!parseResult.success) {
      const response: ApiResponse<null> = {
        code: 400,
        message: parseResult.error.errors.map((e) => e.message).join('; '),
        data: null,
        timestamp: Date.now(),
      }
      return reply.status(400).send(response)
    }

    const params = parseResult.data
    const item = insert(fastify.db, params)
    const response: ApiResponse<ShelfItem> = {
      code: 0,
      message: 'ok',
      data: item,
      timestamp: Date.now(),
    }
    return reply.status(201).send(response)
  })

  // DELETE /api/shelf/:sourceId/:bookId
  fastify.delete<{ Params: { sourceId: string; bookId: string } }>(
    '/shelf/:sourceId/:bookId',
    async (request, reply) => {
      const { sourceId, bookId } = request.params
      const existing = findOne(fastify.db, sourceId, bookId)
      if (!existing) {
        const response: ApiResponse<null> = {
          code: 404,
          message: 'Book not found in shelf',
          data: null,
          timestamp: Date.now(),
        }
        return reply.status(404).send(response)
      }

      remove(fastify.db, sourceId, bookId)
      const response: ApiResponse<null> = {
        code: 0,
        message: 'ok',
        data: null,
        timestamp: Date.now(),
      }
      return reply.send(response)
    },
  )

  // GET /api/shelf/check/:sourceId/:bookId
  fastify.get<{ Params: { sourceId: string; bookId: string } }>(
    '/shelf/check/:sourceId/:bookId',
    async (request, reply) => {
      const { sourceId, bookId } = request.params
      const item = findOne(fastify.db, sourceId, bookId)
      const response: ApiResponse<{ saved: boolean; item: ShelfItem | null }> = {
        code: 0,
        message: 'ok',
        data: { saved: item !== null, item },
        timestamp: Date.now(),
      }
      return reply.send(response)
    },
  )
}

import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import compress from '@fastify/compress'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import type { FastifyInstance } from 'fastify'
import type { ApiResponse } from '@shared/api'
import { config } from './config/index'
import { redisPlugin } from './plugins/redis'
import { sqlitePlugin } from './plugins/sqlite'
import { searchRoutes } from './routes/search'
import { bookRoutes } from './routes/book'
import { chapterRoutes } from './routes/chapter'
import { shelfRoutes } from './routes/shelf'
import { progressRoutes } from './routes/progress'

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.isDev ? 'debug' : 'info',
      transport: config.isDev
        ? {
            target: 'pino-pretty',
            options: {
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
    },
  })

  // Security middleware
  await app.register(helmet, {
    contentSecurityPolicy: false,
  })

  await app.register(compress, {
    global: true,
    encodings: ['gzip', 'deflate'],
    threshold: 1024,
  })

  await app.register(cors, {
    origin: config.isDev ? true : false,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  })

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    errorResponseBuilder: (_req, context) => {
      const response: ApiResponse<null> = {
        code: 429,
        message: `Too many requests. Please retry after ${context.after}`,
        data: null,
        timestamp: Date.now(),
      }
      return response
    },
  })

  // Plugins (Redis + SQLite)
  await app.register(redisPlugin)
  await app.register(sqlitePlugin)

  // Routes
  await app.register(searchRoutes, { prefix: '/api' })
  await app.register(bookRoutes, { prefix: '/api' })
  await app.register(chapterRoutes, { prefix: '/api' })
  await app.register(shelfRoutes, { prefix: '/api' })
  await app.register(progressRoutes, { prefix: '/api' })

  // Global error handler
  app.setErrorHandler((error, _req, reply) => {
    app.log.error(error)

    const statusCode = error.statusCode ?? 500
    let code = 500
    let message = 'Internal server error'

    if (statusCode === 400) {
      code = 400
      message = error.message || 'Bad request'
    } else if (statusCode === 404) {
      code = 404
      message = error.message || 'Not found'
    } else if (statusCode === 429) {
      code = 429
      message = 'Too many requests'
    } else if (statusCode >= 500) {
      // Do not expose internal error details in production
      message = config.isProd ? 'Internal server error' : (error.message || 'Internal server error')
    }

    const response: ApiResponse<null> = {
      code,
      message,
      data: null,
      timestamp: Date.now(),
    }

    reply.status(statusCode).send(response)
  })

  // 404 handler
  app.setNotFoundHandler((_req, reply) => {
    const response: ApiResponse<null> = {
      code: 404,
      message: 'Route not found',
      data: null,
      timestamp: Date.now(),
    }
    reply.status(404).send(response)
  })

  return app
}

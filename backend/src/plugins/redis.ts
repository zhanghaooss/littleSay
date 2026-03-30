import fp from 'fastify-plugin'
import { Redis } from 'ioredis'
import type { FastifyInstance } from 'fastify'
import { config } from '../config/index'

declare module 'fastify' {
  interface FastifyInstance {
    redis: Redis | null
  }
}

async function plugin(fastify: FastifyInstance) {
  const redis = new Redis(config.redisUrl, {
    lazyConnect: true,
    enableReadyCheck: false,
    maxRetriesPerRequest: 0,
    connectTimeout: 3000,
  })

  redis.on('error', () => {
    // 静默处理，避免重复报错
  })

  try {
    await redis.connect()
    fastify.log.info('Redis connected')
    fastify.decorate('redis', redis)

    fastify.addHook('onClose', async () => {
      await redis.quit()
    })
  } catch {
    fastify.log.warn('Redis unavailable — caching disabled. Start Redis to enable caching.')
    redis.disconnect()
    fastify.decorate('redis', null)
  }
}

export const redisPlugin = fp(plugin, { name: 'redis' })

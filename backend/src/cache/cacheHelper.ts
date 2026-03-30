import type { Redis } from 'ioredis'

type RedisOrNull = Redis | null

export async function get<T>(redis: RedisOrNull, key: string): Promise<T | null> {
  if (!redis) return null
  try {
    const raw = await redis.get(key)
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export async function set(
  redis: RedisOrNull,
  key: string,
  value: unknown,
  ttlSeconds: number,
): Promise<void> {
  if (!redis) return
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds)
  } catch {
    // 忽略写缓存失败
  }
}

export async function del(redis: RedisOrNull, key: string): Promise<void> {
  if (!redis) return
  try {
    await redis.del(key)
  } catch {
    // 忽略
  }
}

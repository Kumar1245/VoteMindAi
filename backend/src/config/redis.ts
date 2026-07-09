import { Redis } from 'ioredis';
import { env } from './env.js';

let client: Redis | null = null;

export async function connectRedis(): Promise<boolean> {
  if (!env.REDIS_URL) {
    console.warn('[redis] REDIS_URL not set; caching and queues are disabled');
    return false;
  }

  client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });
  await client.connect();
  await client.ping();
  console.info('[redis] Redis connected');
  return true;
}

export function getRedisClient(): Redis | null {
  return client;
}

export async function disconnectRedis(): Promise<void> {
  if (client) await client.quit();
}

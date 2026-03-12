import Redis from 'ioredis';
import dotenv from 'dotenv';
dotenv.config();

export const redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    if (times > 5) return null;
    return Math.min(times * 200, 2000);
  },
  lazyConnect: true,
});

redisClient.on('error', (err) => console.error('[Redis] Error:', err.message));

// ── Room State Keys ───────────────────────────────────────────────────────────
export const roomKey = (code: string) => `room:${code}`;
export const roomPlayersKey = (code: string) => `room:${code}:players`;
export const roomSpectatorsKey = (code: string) => `room:${code}:spectators`;
export const matchProgressKey = (matchId: string) => `match:${matchId}:progress`;

// ── TTL Constants (seconds) ───────────────────────────────────────────────────
export const ROOM_TTL = 60 * 60; // 1 hour
export const MATCH_TTL = 60 * 90; // 90 minutes

export async function setRoomState(code: string, data: object): Promise<void> {
  await redisClient.setex(roomKey(code), ROOM_TTL, JSON.stringify(data));
}

export async function getRoomState(code: string): Promise<Record<string, unknown> | null> {
  const raw = await redisClient.get(roomKey(code));
  return raw ? JSON.parse(raw) : null;
}

export async function deleteRoomState(code: string): Promise<void> {
  await redisClient.del(roomKey(code));
}

export async function setMatchProgress(matchId: string, progress: object): Promise<void> {
  await redisClient.setex(matchProgressKey(matchId), MATCH_TTL, JSON.stringify(progress));
}

export async function getMatchProgress(matchId: string): Promise<Record<string, unknown> | null> {
  const raw = await redisClient.get(matchProgressKey(matchId));
  return raw ? JSON.parse(raw) : null;
}

type CacheEntry = {
  data: any;
  timestamp: number;
};

const CACHE_TTL = 1000 * 60 * 10; // 10 minutes
const quizCache = new Map<string, CacheEntry>();

export function getCachedQuiz(key: string) {
  const entry = quizCache.get(key);
  if (!entry) return null;

  if (Date.now() - entry.timestamp > CACHE_TTL) {
    quizCache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCachedQuiz(key: string, data: any) {
  quizCache.set(key, { data, timestamp: Date.now() });
}

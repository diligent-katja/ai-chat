import { Injectable, Logger } from '@nestjs/common';

type CachedAnswer<TSource> = {
  text: string;
  sources: TSource[];
  createdAt: number;
};

@Injectable()
export class AnswerCacheService<TSource = unknown> {
  private readonly logger = new Logger(AnswerCacheService.name);
  private readonly cache = new Map<string, CachedAnswer<TSource>>();
  private readonly ttlMs = 60 * 60 * 1000; // 1 hour
  private readonly maxEntries = 500;

  get(question: string): CachedAnswer<TSource> | null {
    const key = this.normalize(question);
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.cache.delete(key);
      return null;
    }
    this.logger.log(`Cache hit: ${key}`);
    return entry;
  }

  set(question: string, text: string, sources: TSource[]): void {
    if (this.cache.size >= this.maxEntries) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(this.normalize(question), {
      text,
      sources,
      createdAt: Date.now(),
    });
  }

  private normalize(question: string): string {
    return question
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[?!.]+$/, '');
  }
}

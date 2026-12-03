import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { AiService } from '../ai/ai.service';
import { DB_POOL } from '../db/db.module';

export type Source = {
  content: string;
  section: string | null;
  source: string | null;
  similarity: number;
};

@Injectable()
export class KnowledgeService {
  constructor(
    @Inject(DB_POOL) private readonly db: Pool,
    private readonly ai: AiService,
  ) {}

  async search(query: string, limit = 4): Promise<Source[]> {
    const [vector] = await this.ai.embed([query]);
    const { rows } = await this.db.query(
      `select content, section, source, 1 - (embedding <=> $1) as similarity
       from documents
       order by embedding <=> $1
       limit $2`,
      [JSON.stringify(vector), limit],
    );
    return rows.map((row) => ({
      content: row.content,
      section: row.section,
      source: row.source,
      similarity: Number(row.similarity),
    }));
  }
}

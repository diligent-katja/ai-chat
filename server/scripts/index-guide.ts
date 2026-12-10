import { readFile } from 'node:fs/promises';
import OpenAI from 'openai';
import { Pool } from 'pg';
import { chunkMarkdown } from './chunker';

const SOURCE = 'hotel-guide.md';
const EMBEDDING_MODEL = 'text-embedding-3-small';
const CHUNK_SIZE = Number(process.env.CHUNK_SIZE ?? 400);

async function main() {
  const ai = new OpenAI();
  const db = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  const text = await readFile(`data/${SOURCE}`, 'utf-8');
  const chunks = chunkMarkdown(text, CHUNK_SIZE);
  console.log(`Chunk size: ${CHUNK_SIZE}, chunks: ${chunks.length}`);
  chunks.forEach((c, i) =>
    console.log(`${i + 1}. [${c.section}] ${c.content.length} chars`),
  );

  const response = await ai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: chunks.map((c) => `${c.section}\n${c.content}`),
  });
  const vectors = response.data.map((item) => item.embedding);

  const client = await db.connect();
  try {
    await client.query('begin');
    await client.query('delete from documents where source = $1', [SOURCE]);
    for (let i = 0; i < chunks.length; i++) {
      await client.query(
        'insert into documents (content, source, section, embedding) values ($1, $2, $3, $4)',
        [
          chunks[i].content,
          SOURCE,
          chunks[i].section,
          JSON.stringify(vectors[i]),
        ],
      );
    }
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
    await db.end();
  }

  console.log(`\nIndexed ${chunks.length} chunks from ${SOURCE}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

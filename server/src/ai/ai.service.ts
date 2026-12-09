import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

@Injectable()
export class AiService {
  private readonly client: OpenAI;
  private readonly model: string;
  private readonly instructions =
    'You are a friendly assistant. Answer briefly, in Croatian.';
  private readonly maxHistory = 20;
  private readonly embeddingModel = 'text-embedding-3-small';

  constructor(config: ConfigService) {
    this.client = new OpenAI({
      apiKey: config.getOrThrow<string>('OPENAI_API_KEY'),
      maxRetries: 3,
    });
    this.model = config.get<string>('OPENAI_MODEL') ?? 'gpt-6-luna';
  }

  async embed(texts: string[]): Promise<number[][]> {
    const response = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: texts,
    });
    return response.data.map((item) => item.embedding);
  }

  async complete(
    messages: ChatMessage[],
    options: { instructions?: string } = {},
  ): Promise<string> {
    const response = await this.client.responses.create({
      model: this.model,
      instructions: options.instructions ?? this.instructions,
      input: messages.slice(-this.maxHistory),
      reasoning: { effort: 'low' },
    });
    return response.output_text;
  }

  async *stream(
    messages: ChatMessage[],
    options: { instructions?: string; signal?: AbortSignal } = {},
  ): AsyncGenerator<string> {
    const stream = await this.client.responses.create(
      {
        model: this.model,
        instructions: options.instructions ?? this.instructions,
        input: messages.slice(-this.maxHistory),
        reasoning: { effort: 'low' },
        stream: true,
      },
      { signal: options.signal },
    );

    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') {
        yield event.delta;
      }
    }
  }

  async *streamWithTools(
    input: OpenAI.Responses.ResponseInput,
    options: { instructions: string; tools: OpenAI.Responses.Tool[]; signal?: AbortSignal },
  ): AsyncGenerator<
    | { type: 'delta'; delta: string }
    | { type: 'done'; output: OpenAI.Responses.ResponseOutputItem[] }
  > {
    const stream = await this.client.responses.create(
      {
        model: this.model,
        instructions: options.instructions,
        input,
        tools: options.tools,
        reasoning: { effort: 'low' },
        stream: true,
      },
      { signal: options.signal },
    );

    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') {
        yield { type: 'delta', delta: event.delta };
      }
      if (event.type === 'response.completed') {
        yield { type: 'done', output: event.response.output };
      }
    }
  }

  async extract<T extends z.ZodType>(
    schema: T,
    name: string,
    instructions: string,
    text: string,
  ) {
    const response = await this.client.responses.parse({
      model: this.model,
      instructions,
      input: `<text>\n${text}\n</text>`,
      text: { format: zodTextFormat(schema, name) },
      reasoning: { effort: 'low' },
    });
    return response.output_parsed;
  }
}

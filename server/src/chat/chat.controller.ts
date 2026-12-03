import { BadRequestException, Body, Controller, Post, Res } from '@nestjs/common';
import { AiService, ChatMessage } from '../ai/ai.service';
import type { Response } from 'express';
import { ChatRequestDto } from './dto/chat-request.dto';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly ai: AiService,
              private readonly chatService: ChatService) {}

  @Post()
  async chat(@Body() body: ChatRequestDto) {
    const answer = await this.ai.complete(body.messages);
    return { answer };
  }

  @Post('stream')
  async chatStream(@Body() body: ChatRequestDto, @Res() res: Response) {
    if (body.messages[body.messages.length - 1].role !== 'user') {
      throw new BadRequestException('Last message must be from the user');
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const abortController = new AbortController();
    res.on('close', () => abortController.abort());

    const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);

    try {
      for await (const event of this.chatService.streamAnswer(body.messages, abortController.signal)) {
        send(event);
      }
      send({ done: true });
    } catch (err) {
      if (!abortController.signal.aborted) {
        console.error('Stream error:', err);
        send({ error: 'Something went wrong. Please try again.' });
      }
    } finally {
      res.end();
    }
  }
}

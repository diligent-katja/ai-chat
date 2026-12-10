import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { BookingModule } from '../booking/booking.module';
import { AnswerCacheService } from './answer-cache.service';

@Module({
  imports: [AiModule, KnowledgeModule, BookingModule],
  controllers: [ChatController],
  providers: [ChatService, AnswerCacheService],
})
export class ChatModule {}

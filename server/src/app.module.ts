import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from './ai/ai.module';
import { ChatModule } from './chat/chat.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ReservationsModule } from './reservations/reservations.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }),
    AiModule,
    ChatModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 10 }]),
    ReservationsModule,
  ],
  controllers: [AppController],
  providers: [AppService,{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { MessagingService } from './messaging.service';
import { MessagingController } from './messaging.controller';
import { AgentsModule } from '../agents/agents.module';
import { ChannelsModule } from '../channels/channels.module';
import { ProvidersModule } from '../providers/providers.module';

@Module({
  imports: [AgentsModule, ChannelsModule, ProvidersModule],
  providers: [MessagingService],
  controllers: [MessagingController],
})
export class MessagingModule {}

import { Module } from '@nestjs/common';
import { ChannelsService } from './channels.service';
import { ChannelsController } from './channels.controller';
import { WebsiteAdapter } from './adapters/website.adapter';
import { TelegramAdapter } from './adapters/telegram.adapter';

@Module({
  providers: [ChannelsService, WebsiteAdapter, TelegramAdapter],
  controllers: [ChannelsController],
  exports: [ChannelsService],
})
export class ChannelsModule {}

import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ChannelAdapter } from './interfaces/channel-adapter.interface';
import { WebsiteAdapter } from './adapters/website.adapter';
import { TelegramAdapter } from './adapters/telegram.adapter';

@Injectable()
export class ChannelsService {
  private readonly adapters: Map<string, ChannelAdapter> = new Map();

  constructor(
    private readonly database: DatabaseService,
    private readonly websiteAdapter: WebsiteAdapter,
    private readonly telegramAdapter: TelegramAdapter,
  ) {
    this.registerAdapter(this.websiteAdapter);
    this.registerAdapter(this.telegramAdapter);
  }

  private registerAdapter(adapter: ChannelAdapter) {
    this.adapters.set(adapter.type, adapter);
  }

  getAdapter(type: string): ChannelAdapter {
    const adapter = this.adapters.get(type);
    if (!adapter) {
      throw new NotFoundException(`Channel adapter '${type}' not found or not supported.`);
    }
    return adapter;
  }

  async findAll() {
    const channels = await this.database.findAllChannels();
    return channels.map(this.mapChannel);
  }

  async findById(id: string) {
    const channel = await this.database.findChannelById(id);
    if (!channel) throw new NotFoundException('Channel not found');
    return this.mapChannel(channel);
  }

  async create(data: { name: string; type: string; config?: Record<string, any>; enabled?: boolean }) {
    const channel = await this.database.createChannel(data);
    return this.mapChannel(channel);
  }

  async update(id: string, data: { name?: string; config?: Record<string, any>; enabled?: boolean }) {
    const channel = await this.database.findChannelById(id);
    if (!channel) throw new NotFoundException('Channel not found');

    return this.mapChannel(await this.database.updateChannel(id, data));
  }

  async toggle(id: string, enabled: boolean) {
    const channel = await this.database.findChannelById(id);
    if (!channel) throw new NotFoundException('Channel not found');

    return this.mapChannel(await this.database.updateChannel(id, { enabled }));
  }

  private mapChannel(channel: any) {
    if (!channel) return null;
    return {
      id: channel.id,
      name: channel.name,
      type: channel.type,
      config: typeof channel.config === 'string' ? JSON.parse(channel.config) : channel.config,
      enabled: channel.enabled ?? true,
      createdAt: channel.created_at,
    };
  }
}

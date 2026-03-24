import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { ProvidersService } from '../providers/providers.service';

@Injectable()
export class ModelsService {
  private readonly logger = new Logger(ModelsService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly providersService: ProvidersService,
  ) {}

  async fetchModels(providerName: string) {
    // 1. Check DB cache first
    const cachedModels = await this.database.findModelsByProvider(providerName);

    if (cachedModels.length > 0) {
      // Trigger background refresh but return cached immediately
      this.refreshModels(providerName).catch(e => 
        this.logger.error(`Background refresh failed for ${providerName}`, e)
      );
      return cachedModels.map(this.mapModel);
    }

    // 2. No cache, fetch from API synchronously
    return this.refreshModels(providerName);
  }

  private async refreshModels(providerName: string) {
    const provider = this.providersService.getProvider(providerName);
    const models = await provider.fetchModels();

    if (models.length === 0) return [];

    // UPSERT all fetched models
    const upsertPromises = models.map((model) =>
      this.database.upsertModel({
        name: model.id,
        provider: model.provider,
        metadata: model.metadata || {},
      }),
    );

    await Promise.all(upsertPromises);

    const result = await this.database.findModelsByProvider(providerName);
    return result.map(this.mapModel);
  }

  private mapModel(model: any) {
    return {
      id: model.id,
      name: model.name,
      provider: model.provider,
      metadata: typeof model.metadata === 'string' ? JSON.parse(model.metadata) : model.metadata,
      createdAt: model.created_at,
    };
  }
}

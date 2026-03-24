import { Controller, Get, Query, UseGuards, BadRequestException } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ModelsService } from './models.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('models')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('models')
export class ModelsController {
  constructor(private readonly modelsService: ModelsService) {}

  @ApiOperation({ summary: 'Fetch available models for a specific AI provider' })
  @ApiQuery({ name: 'provider', required: true, example: 'openrouter' })
  @Get()
  async getModels(@Query('provider') provider: string) {
    if (!provider) {
      throw new BadRequestException('Provider query parameter is required');
    }
    return this.modelsService.fetchModels(provider);
  }
}

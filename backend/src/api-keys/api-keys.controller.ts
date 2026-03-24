import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiKeysService, CreateApiKeyDto, AVAILABLE_PERMISSIONS } from './api-keys.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('api-keys')
@UseGuards(JwtAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  /**
   * List all API keys for the authenticated user
   */
  @Get()
  async findAll(@Request() req: any) {
    return this.apiKeysService.findAll(req.user.id);
  }

  /**
   * Get a single API key by ID
   */
  @Get(':id')
  async findOne(@Request() req: any, @Param('id') id: string) {
    return this.apiKeysService.findOne(req.user.id, id);
  }

  /**
   * Create a new API key
   * Returns the full key only once - must be displayed to user
   */
  @Post()
  async create(@Request() req: any, @Body() createDto: CreateApiKeyDto) {
    return this.apiKeysService.create(req.user.id, createDto);
  }

  /**
   * Update an API key
   */
  @Patch(':id')
  async update(
    @Request() req: any,
    @Param('id') id: string,
    @Body() updateDto: Partial<CreateApiKeyDto>,
  ) {
    return this.apiKeysService.update(req.user.id, id, updateDto);
  }

  /**
   * Delete an API key
   */
  @Delete(':id')
  async delete(@Request() req: any, @Param('id') id: string) {
    await this.apiKeysService.delete(req.user.id, id);
    return { success: true };
  }

  /**
   * Get available permissions (for frontend display)
   */
  @Get('permissions/list')
  async getPermissions() {
    return AVAILABLE_PERMISSIONS.map((permission) => ({
      name: permission,
      description: getPermissionDescription(permission),
    }));
  }
}

function getPermissionDescription(permission: string): string {
  const descriptions: Record<string, string> = {
    'agents:read': 'View all agents',
    'agents:write': 'Create and update agents',
    'agents:delete': 'Delete agents',
    'messages:send': 'Send messages via API',
    'messages:read': 'View message history',
    'conversations:read': 'View conversations',
    'channels:read': 'View channel configurations',
    'channels:write': 'Create and update channels',
    'webhooks:read': 'View webhook configurations',
    'webhooks:write': 'Create and update webhooks',
    'analytics:read': 'View analytics data',
    'billing:read': 'View billing information',
  };
  return descriptions[permission] || permission;
}
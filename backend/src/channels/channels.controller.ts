import { Controller, Get, Post, Patch, Param, Body, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ChannelsService } from './channels.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('channels')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('channels')
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @ApiOperation({ summary: 'Get all available channels' })
  @Get()
  findAll() {
    return this.channelsService.findAll();
  }

  @ApiOperation({ summary: 'Create a new channel' })
  @Post()
  create(@Body() createChannelDto: { name: string; type: string; config?: Record<string, any>; enabled?: boolean }) {
    return this.channelsService.create(createChannelDto);
  }

  @ApiOperation({ summary: 'Update a channel configuration' })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateChannelDto: { name?: string; config?: Record<string, any>; enabled?: boolean },
  ) {
    return this.channelsService.update(id, updateChannelDto);
  }

  @ApiOperation({ summary: 'Toggle a channel enabled/disabled' })
  @Patch(':id/toggle')
  toggle(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { enabled: boolean },
  ) {
    return this.channelsService.toggle(id, body.enabled);
  }
}

import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ConversationsService } from './conversations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @ApiOperation({ summary: 'Get all conversations for the current user' })
  @Get()
  findByUser(@CurrentUser('id') userId: string) {
    return this.conversationsService.findByUser(userId);
  }

  @ApiOperation({ summary: 'Get a specific conversation with its messages' })
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.conversationsService.findById(id);
  }

  @ApiOperation({ summary: 'Get all messages for a conversation' })
  @Get(':id/messages')
  getMessages(@Param('id') id: string) {
    return this.conversationsService.getMessages(id);
  }
}

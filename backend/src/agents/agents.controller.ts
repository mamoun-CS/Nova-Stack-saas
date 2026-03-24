import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AgentsService } from './agents.service';
import { CreateAgentDto, UpdateAgentDto } from './dto/agent.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('agents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @ApiOperation({ summary: 'Create a new agent' })
  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateAgentDto) {
    return this.agentsService.create(userId, dto);
  }

  @ApiOperation({ summary: 'Get all agents for current user' })
  @Get()
  findAll(@CurrentUser('id') userId: string) {
    return this.agentsService.findAll(userId);
  }

  @ApiOperation({ summary: 'Get all agents for testing (including demo agents)' })
  @Get('all-for-test')
  findAllForTest(@CurrentUser('id') userId: string) {
    return this.agentsService.findAllForTest(userId);
  }

  @ApiOperation({ summary: 'Get a specific agent by ID' })
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.agentsService.findOne(id, userId);
  }

  @ApiOperation({ summary: 'Update an agent' })
  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAgentDto,
  ) {
    return this.agentsService.update(id, userId, dto);
  }

  @ApiOperation({ summary: 'Delete an agent' })
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.agentsService.remove(id, userId);
  }

  @ApiOperation({ summary: 'Generate a unique token for an agent' })
  @Post(':id/generate-token')
  generateToken(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.agentsService.generateToken(id, userId);
  }
}

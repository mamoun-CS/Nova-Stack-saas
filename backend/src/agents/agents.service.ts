import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateAgentDto, UpdateAgentDto } from './dto/agent.dto';
import { randomUUID } from 'crypto';

@Injectable()
export class AgentsService {
  constructor(private readonly database: DatabaseService) {}

  async create(userId: string, dto: CreateAgentDto) {
    // Generate a unique token for the agent
    const token = randomUUID();
    
    const agent = await this.database.createAgent({
      userId,
      name: dto.name,
      description: dto.description,
      purpose: dto.purpose,
      systemPrompt: dto.systemPrompt,
      provider: dto.provider,
      modelId: dto.modelId,
      config: dto.config,
      token,
    });
    return this.mapAgent(agent);
  }

  async findAll(userId: string) {
    const agents = await this.database.findAllAgents(userId);
    return agents.map(this.mapAgent);
  }

  async findAllForTest(userId: string) {
    // Get user's agents
    const userAgents = await this.database.findAllAgents(userId);
    // Get demo agents (admin agents for testing)
    const demoAgents = await this.database.findDemoAgents();
    // Combine both and remove duplicates by id
    const allAgents = [...userAgents, ...demoAgents];
    const uniqueAgents = allAgents.filter((agent, index, self) => 
      index === self.findIndex((a) => a.id === agent.id)
    );
    return uniqueAgents.map(this.mapAgent);
  }

  async findOne(id: string, userId: string) {
    const agent = await this.database.findAgentById(id);
    if (!agent) throw new NotFoundException('Agent not found');
    if (agent.user_id !== userId) throw new ForbiddenException('Access denied');
    return this.mapAgent(agent);
  }

  async update(id: string, userId: string, dto: UpdateAgentDto) {
    await this.findOne(id, userId); // validates ownership
    const agent = await this.database.updateAgent(id, {
      name: dto.name,
      description: dto.description,
      purpose: dto.purpose,
      systemPrompt: dto.systemPrompt,
      provider: dto.provider,
      modelId: dto.modelId,
      config: dto.config,
    });
    return this.mapAgent(agent);
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId); // validates ownership
    await this.database.deleteAgent(id);
    return { message: 'Agent deleted successfully' };
  }

  // Generate a new token for an agent
  async generateToken(id: string, userId: string) {
    const agent = await this.findOne(id, userId); // validates ownership
    const newToken = randomUUID();
    
    await this.database.updateAgent(id, { token: newToken });
    
    return { token: newToken };
  }

  // Used internally by messaging without ownership check
  async findById(id: string) {
    const agent = await this.database.findAgentById(id);
    if (!agent) throw new NotFoundException('Agent not found');
    return this.mapAgent(agent);
  }

  private mapAgent(agent: any) {
    if (!agent) return null;
    return {
      id: agent.id,
      userId: agent.user_id,
      name: agent.name,
      description: agent.description,
      purpose: agent.purpose,
      systemPrompt: agent.system_prompt,
      provider: agent.provider,
      modelId: agent.model_id,
      config: typeof agent.config === 'string' ? JSON.parse(agent.config) : agent.config,
      token: agent.token,
      createdAt: agent.created_at,
      updatedAt: agent.updated_at,
    };
  }
}

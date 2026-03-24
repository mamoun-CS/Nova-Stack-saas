import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly database: DatabaseService) {}

  async getOverview(userId: string) {
    // Get total messages (runs)
    const messagesResult = await this.database.query(
      'SELECT COUNT(*) as count FROM messages WHERE user_id = $1',
      [userId],
    );
    const totalRuns = parseInt(messagesResult.rows[0]?.count || '0');

    // Get active agents count (agents created by user)
    const agentsResult = await this.database.query(
      'SELECT COUNT(*) as count FROM agents WHERE user_id = $1',
      [userId],
    );
    const activeAgents = parseInt(agentsResult.rows[0]?.count || '0');

    // Get total users
    const usersResult = await this.database.query(
      'SELECT COUNT(*) as count FROM users',
      [],
    );
    const totalUsers = parseInt(usersResult.rows[0]?.count || '0');

    // Get recent agents (last 3)
    const recentAgentsResult = await this.database.query(
      `SELECT a.id, a.name, a.description, a.provider, a.model_id, a.created_at
       FROM agents a
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC
       LIMIT 3`,
      [userId],
    );

    const recentAgents = recentAgentsResult.rows.map((agent: any) => ({
      id: agent.id,
      name: agent.name,
      description: agent.description,
      status: 'ACTIVE' as const,
      provider: { name: agent.provider },
      model: { name: agent.model_id },
      createdAt: agent.created_at,
    }));

    // Calculate mock growth rates (in a real app, compare to previous period)
    const growthRate = Math.floor(Math.random() * 20) + 5; // 5-25% random

    return {
      stats: {
        totalRuns,
        activeAgents,
        totalUsers,
        growthRate,
      },
      recentAgents,
    };
  }
}

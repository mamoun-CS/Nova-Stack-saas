import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly database: DatabaseService) {}

  async getAnalytics(
    userId: string,
    options: {
      agentId?: string;
      period?: string;
      startDate?: string;
      endDate?: string;
    } = {},
  ) {
    const { agentId, period = 'week', startDate, endDate } = options;

    // Calculate date range based on period
    let start: Date;
    let end: Date = new Date();

    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
    } else {
      switch (period) {
        case 'day':
          start = new Date(end.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        default:
          start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
      }
    }

    // Build the base query conditions
    let whereConditions = `WHERE m.created_at >= $1 AND m.created_at <= $2`;
    const params: any[] = [start, end];
    let paramIndex = 3;

    // Add agent filter if provided
    if (agentId) {
      whereConditions += ` AND m.agent_id = $${paramIndex}`;
      params.push(agentId);
      paramIndex++;
    }

    // Add user filter (only for user's own data or org data)
    whereConditions += ` AND (a.user_id = $${paramIndex} OR a.organization_id IN 
      (SELECT organization_id FROM organization_members WHERE user_id = $${paramIndex}))`;
    params.push(userId);

    // Get total messages
    const totalMessagesResult = await this.database.query(
      `SELECT COUNT(*) as count FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions}`,
      params,
    );
    const totalMessages = parseInt(totalMessagesResult.rows[0]?.count || '0', 10);

    // Get average response time
    const avgResponseTimeResult = await this.database.query(
      `SELECT AVG(response_time_ms) as avg_time FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions} AND response_time_ms IS NOT NULL`,
      params,
    );
    const avgResponseTime = Math.round(
      parseFloat(avgResponseTimeResult.rows[0]?.avg_time || '0'),
    );

    // Get user satisfaction (average rating)
    const satisfactionResult = await this.database.query(
      `SELECT AVG(satisfaction_rating) as avg_satisfaction, 
              COUNT(CASE WHEN satisfaction_rating IS NOT NULL THEN 1 END) as rated_count
       FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions} AND satisfaction_rating IS NOT NULL`,
      params,
    );
    const satisfaction = satisfactionResult.rows[0]?.avg_satisfaction
      ? parseFloat(satisfactionResult.rows[0].avg_satisfaction).toFixed(1)
      : null;
    const ratedCount = parseInt(satisfactionResult.rows[0]?.rated_count || '0', 10);

    // Get error rate (messages with errors or failed)
    const errorRateResult = await this.database.query(
      `SELECT COUNT(CASE WHEN status = 'error' OR status = 'failed' THEN 1 END) as error_count
       FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions}`,
      params,
    );
    const errorCount = parseInt(errorRateResult.rows[0]?.error_count || '0', 10);
    const errorRate = totalMessages > 0 ? ((errorCount / totalMessages) * 100).toFixed(1) : '0';

    // Get messages over time (daily breakdown)
    const messagesOverTimeResult = await this.database.query(
      `SELECT DATE(m.created_at) as date, COUNT(*) as count
       FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions}
       GROUP BY DATE(m.created_at)
       ORDER BY date`,
      params,
    );

    // Get response time over time
    const responseTimeOverTimeResult = await this.database.query(
      `SELECT DATE(m.created_at) as date, AVG(response_time_ms) as avg_time
       FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions} AND response_time_ms IS NOT NULL
       GROUP BY DATE(m.created_at)
       ORDER BY date`,
      params,
    );

    // Get top user queries (most common user messages)
    const topQueriesResult = await this.database.query(
      `SELECT m.user_message as query, COUNT(*) as count
       FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions} AND m.user_message IS NOT NULL AND LENGTH(m.user_message) > 0
       GROUP BY m.user_message
       ORDER BY count DESC
       LIMIT 10`,
      params,
    );

    // Get messages by status
    const messagesByStatusResult = await this.database.query(
      `SELECT m.status, COUNT(*) as count
       FROM messages m
       JOIN agents a ON m.agent_id = a.id
       ${whereConditions}
       GROUP BY m.status`,
      params,
    );

    // Get agent performance if no specific agent selected
    let agentPerformance: any[] = [];
    if (!agentId) {
      const agentPerfResult = await this.database.query(
        `SELECT a.id, a.name, 
                COUNT(m.id) as message_count,
                AVG(m.response_time_ms) as avg_response_time,
                AVG(m.satisfaction_rating) as avg_satisfaction
         FROM agents a
         LEFT JOIN messages m ON m.agent_id = a.id AND m.created_at >= $1 AND m.created_at <= $2
         WHERE a.user_id = $3 OR a.organization_id IN 
           (SELECT organization_id FROM organization_members WHERE user_id = $3)
         GROUP BY a.id, a.name
         ORDER BY message_count DESC
         LIMIT 10`,
        [start, end, userId],
      );
      agentPerformance = agentPerfResult.rows;
    }

    return {
      summary: {
        totalMessages,
        avgResponseTime,
        satisfaction,
        ratedCount,
        errorRate,
        errorCount,
      },
      messagesOverTime: messagesOverTimeResult.rows,
      responseTimeOverTime: responseTimeOverTimeResult.rows,
      topQueries: topQueriesResult.rows,
      messagesByStatus: messagesByStatusResult.rows,
      agentPerformance,
      period: {
        start: start.toISOString(),
        end: end.toISOString(),
      },
    };
  }

  async getUserAnalytics(userId: string) {
    // Get overall user statistics
    const result = await this.database.query(
      `SELECT 
        COUNT(DISTINCT a.id) as total_agents,
        COUNT(m.id) as total_messages,
        COUNT(DISTINCT c.id) as total_conversations,
        COUNT(DISTINCT ch.id) as total_channels
       FROM agents a
       LEFT JOIN messages m ON m.agent_id = a.id
       LEFT JOIN conversations c ON c.agent_id = a.id
       LEFT JOIN channels ch ON ch.agent_id = a.id
       WHERE a.user_id = $1`,
      [userId],
    );

    return result.rows[0];
  }
}
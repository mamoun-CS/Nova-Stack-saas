import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Get analytics data with optional filters
   * GET /api/analytics?agentId=xxx&period=week&startDate=xxx&endDate=xxx
   */
  @Get()
  async getAnalytics(
    @Req() req: any,
    @Query('agentId') agentId?: string,
    @Query('period') period?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const userId = req.user.id;
    return this.analyticsService.getAnalytics(userId, {
      agentId,
      period,
      startDate,
      endDate,
    });
  }

  /**
   * Get user's overall statistics
   * GET /api/analytics/user
   */
  @Get('user')
  async getUserAnalytics(@Req() req: any) {
    return this.analyticsService.getUserAnalytics(req.user.id);
  }
}
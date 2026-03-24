import { Controller, Get, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { MetricsService } from './metrics.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Metrics')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @ApiOperation({ summary: 'Get application metrics' })
  @ApiResponse({ status: 200, description: 'Returns detailed metrics' })
  getMetrics(@Res() res: Response) {
    const metrics = this.metricsService.getMetrics();
    return res.status(200).json(metrics);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get metrics summary' })
  @ApiResponse({ status: 200, description: 'Returns metrics summary' })
  getMetricsSummary(@Res() res: Response) {
    const summary = this.metricsService.getMetricsSummary();
    return res.status(200).json(summary);
  }

  @Post('reset')
  @ApiOperation({ summary: 'Reset metrics' })
  @ApiResponse({ status: 200, description: 'Metrics reset successfully' })
  resetMetrics(@Res() res: Response) {
    this.metricsService.resetMetrics();
    return res.status(200).json({ message: 'Metrics reset successfully' });
  }
}

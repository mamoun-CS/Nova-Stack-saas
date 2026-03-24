import { Injectable } from '@nestjs/common';
import { LoggerService } from '../logging/logger.service';

export interface MetricsData {
  requests: {
    total: number;
    success: number;
    errors: number;
    byEndpoint: Record<string, { total: number; success: number; errors: number }>;
  };
  performance: {
    avgResponseTime: number;
    maxResponseTime: number;
    minResponseTime: number;
    responseTimes: number[];
  };
  system: {
    uptime: number;
    memoryUsage: NodeJS.MemoryUsage;
    cpuUsage: NodeJS.CpuUsage;
  };
}

@Injectable()
export class MetricsService {
  private metrics: MetricsData = {
    requests: {
      total: 0,
      success: 0,
      errors: 0,
      byEndpoint: {},
    },
    performance: {
      avgResponseTime: 0,
      maxResponseTime: 0,
      minResponseTime: 0,
      responseTimes: [],
    },
    system: {
      uptime: 0,
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage(),
    },
  };

  private readonly startTime: number;
  private readonly maxResponseTimes = 1000; // Keep last 1000 response times

  constructor(private readonly logger: LoggerService) {
    this.startTime = Date.now();
    this.updateSystemMetrics();
  }

  /**
   * Record a request metric
   */
  recordRequest(endpoint: string, statusCode: number, responseTime: number): void {
    this.metrics.requests.total++;
    
    if (statusCode >= 200 && statusCode < 400) {
      this.metrics.requests.success++;
    } else {
      this.metrics.requests.errors++;
    }

    // Track by endpoint
    if (!this.metrics.requests.byEndpoint[endpoint]) {
      this.metrics.requests.byEndpoint[endpoint] = { total: 0, success: 0, errors: 0 };
    }
    this.metrics.requests.byEndpoint[endpoint].total++;
    if (statusCode >= 200 && statusCode < 400) {
      this.metrics.requests.byEndpoint[endpoint].success++;
    } else {
      this.metrics.requests.byEndpoint[endpoint].errors++;
    }

    // Track response times
    this.metrics.performance.responseTimes.push(responseTime);
    if (this.metrics.performance.responseTimes.length > this.maxResponseTimes) {
      this.metrics.performance.responseTimes.shift();
    }

    // Update performance metrics
    this.updatePerformanceMetrics();
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(): void {
    const times = this.metrics.performance.responseTimes;
    if (times.length === 0) return;

    this.metrics.performance.minResponseTime = Math.min(...times);
    this.metrics.performance.maxResponseTime = Math.max(...times);
    this.metrics.performance.avgResponseTime = times.reduce((a, b) => a + b, 0) / times.length;
  }

  /**
   * Update system metrics
   */
  private updateSystemMetrics(): void {
    this.metrics.system.uptime = Math.floor((Date.now() - this.startTime) / 1000);
    this.metrics.system.memoryUsage = process.memoryUsage();
    this.metrics.system.cpuUsage = process.cpuUsage(this.metrics.system.cpuUsage);
  }

  /**
   * Get current metrics
   */
  getMetrics(): MetricsData {
    this.updateSystemMetrics();
    return { ...this.metrics };
  }

  /**
   * Get metrics summary
   */
  getMetricsSummary(): {
    uptime: string;
    requests: { total: number; success: number; errors: number };
    performance: { avgResponseTime: string; maxResponseTime: string };
    memory: { heapUsed: string; heapTotal: string; rss: string };
  } {
    this.updateSystemMetrics();

    const formatUptime = (seconds: number): string => {
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return `${days}d ${hours}h ${minutes}m`;
    };

    const formatBytes = (bytes: number): string => {
      const mb = bytes / 1024 / 1024;
      return `${mb.toFixed(2)} MB`;
    };

    return {
      uptime: formatUptime(this.metrics.system.uptime),
      requests: {
        total: this.metrics.requests.total,
        success: this.metrics.requests.success,
        errors: this.metrics.requests.errors,
      },
      performance: {
        avgResponseTime: `${this.metrics.performance.avgResponseTime.toFixed(2)}ms`,
        maxResponseTime: `${this.metrics.performance.maxResponseTime.toFixed(2)}ms`,
      },
      memory: {
        heapUsed: formatBytes(this.metrics.system.memoryUsage.heapUsed),
        heapTotal: formatBytes(this.metrics.system.memoryUsage.heapTotal),
        rss: formatBytes(this.metrics.system.memoryUsage.rss),
      },
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      requests: {
        total: 0,
        success: 0,
        errors: 0,
        byEndpoint: {},
      },
      performance: {
        avgResponseTime: 0,
        maxResponseTime: 0,
        minResponseTime: 0,
        responseTimes: [],
      },
      system: {
        uptime: Math.floor((Date.now() - this.startTime) / 1000),
        memoryUsage: process.memoryUsage(),
        cpuUsage: process.cpuUsage(),
      },
    };
    this.logger.log('Metrics reset', 'Metrics');
  }
}

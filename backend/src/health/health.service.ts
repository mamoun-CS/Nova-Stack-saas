import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CacheService } from '../cache/cache.service';

export interface HealthStatus {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  checks: {
    [key: string]: {
      status: 'ok' | 'error';
      message?: string;
      responseTime?: number;
    };
  };
}

@Injectable()
export class HealthService {
  private readonly startTime: number;

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly cacheService: CacheService,
  ) {
    this.startTime = Date.now();
  }

  async check(): Promise<HealthStatus> {
    const dbHealth = await this.checkDatabase();
    const redisHealth = await this.checkRedis();

    const allOk = dbHealth.status === 'ok' && redisHealth.status === 'ok';

    return {
      status: allOk ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      checks: {
        database: dbHealth.checks.database,
        redis: redisHealth.checks.redis,
      },
    };
  }

  async checkDatabase(): Promise<HealthStatus> {
    const startTime = Date.now();
    try {
      const result = await this.databaseService.query('SELECT 1 as health');
      const responseTime = Date.now() - startTime;

      return {
        status: result.rows?.length > 0 ? 'ok' : 'error',
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - this.startTime) / 1000),
        checks: {
          database: {
            status: 'ok',
            message: 'Database connection successful',
            responseTime,
          },
        },
      };
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - this.startTime) / 1000),
        checks: {
          database: {
            status: 'error',
            message: `Database connection failed: ${error.message}`,
          },
        },
      };
    }
  }

  async checkRedis(): Promise<HealthStatus> {
    const startTime = Date.now();
    try {
      await this.cacheService.get('health-check');
      const responseTime = Date.now() - startTime;

      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - this.startTime) / 1000),
        checks: {
          redis: {
            status: 'ok',
            message: 'Redis connection successful',
            responseTime,
          },
        },
      };
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date().toISOString(),
        uptime: Math.floor((Date.now() - this.startTime) / 1000),
        checks: {
          redis: {
            status: 'error',
            message: `Redis connection failed: ${error.message}`,
          },
        },
      };
    }
  }

  async checkReadiness(): Promise<HealthStatus> {
    const dbHealth = await this.checkDatabase();
    const redisHealth = await this.checkRedis();

    const isReady = dbHealth.status === 'ok' && redisHealth.status === 'ok';

    return {
      status: isReady ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      checks: {
        database: dbHealth.checks.database,
        redis: redisHealth.checks.redis,
      },
    };
  }
}

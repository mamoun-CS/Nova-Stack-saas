import { Module, Global, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { CacheService } from './cache.service';
import { CacheInterceptor } from './cache.interceptor';

export const REDIS_CLIENT = 'REDIS_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const redisHost = configService.get<string>('REDIS_HOST', 'localhost');
        const redisPort = configService.get<number>('REDIS_PORT', 6379);
        const redisPassword = configService.get<string>('REDIS_PASSWORD');

        const client = new Redis({
          host: redisHost,
          port: redisPort,
          password: redisPassword,
          lazyConnect: true,
          retryStrategy: (times) => {
            const delay = Math.min(times * 50, 2000);
            return delay;
          },
          maxRetriesPerRequest: 3,
        });

        client.on('connect', () => {
          console.log('[CacheModule] Redis connected successfully');
        });

        client.on('error', (err) => {
          console.error('[CacheModule] Redis connection error:', err.message);
        });

        return client;
      },
      inject: [ConfigService],
    },
    CacheService,
    CacheInterceptor,
  ],
  exports: [CacheService, CacheInterceptor, REDIS_CLIENT],
})
export class CacheModule {}

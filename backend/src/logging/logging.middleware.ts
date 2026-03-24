import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { LoggerService } from './logger.service';

@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  constructor(private readonly logger: LoggerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';

    // Log incoming request
    this.logger.log(`Incoming ${method} ${originalUrl}`, 'HTTP');

    // Capture response
    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - startTime;
      const durationSeconds = duration / 1000;

      // Log response with performance metrics
      this.logger.logHttpRequest(
        method,
        originalUrl,
        statusCode,
        duration,
        ip || 'unknown',
        userAgent,
      );

      // Log slow requests (more than 3 seconds)
      if (duration > 3000) {
        this.logger.warn(
          `Slow request detected: ${method} ${originalUrl} took ${duration}ms`,
          'Performance',
        );
      }
    });

    next();
  }
}

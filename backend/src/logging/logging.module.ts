import { Module, Global, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { LoggerService } from './logger.service';
import { LoggingMiddleware } from './logging.middleware';

@Global()
@Module({
  providers: [LoggerService],
  exports: [LoggerService],
})
export class LoggingModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggingMiddleware).forRoutes('*');
  }
}

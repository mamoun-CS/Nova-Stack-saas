import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { CacheService } from './cache.service';

export const CACHE_KEY_METADATA = 'cache:key';
export const CACHE_TTL_METADATA = 'cache:ttl';
export const CACHE_SKIP_METADATA = 'cache:skip';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly cacheService: CacheService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    // Only cache GET requests
    if (method !== 'GET') {
      return next.handle();
    }

    // Check if caching should be skipped
    const skipCache = this.reflector.get<boolean>(
      CACHE_SKIP_METADATA,
      context.getHandler(),
    );
    if (skipCache) {
      return next.handle();
    }

    // Get cache key
    const cacheKey = this.reflector.get<string>(
      CACHE_KEY_METADATA,
      context.getHandler(),
    );
    const ttl = this.reflector.get<number>(
      CACHE_TTL_METADATA,
      context.getHandler(),
    );

    // Build cache key from request
    const key = this.buildCacheKey(cacheKey, request);

    return of(null).pipe(
      tap(async () => {
        try {
          const cached = await this.cacheService.get(key);
          if (cached) {
            this.logger.debug(`Cache hit for key: ${key}`);
            // Store cached response in request for later retrieval
            request.cachedResponse = cached;
          }
        } catch (error) {
          this.logger.error(`Error checking cache: ${error}`);
        }
      }),
    );
  }

  private buildCacheKey(prefix: string | undefined, request: any): string {
    const url = request.url;
    const query = JSON.stringify(request.query);
    
    if (prefix) {
      return `${prefix}:${url}:${query}`;
    }
    
    return `cache:${url}:${query}`;
  }
}

// Decorator to set cache key
export function CacheKey(key: string): MethodDecorator {
  return (target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(CACHE_KEY_METADATA, key, descriptor.value);
    return descriptor;
  };
}

// Decorator to set cache TTL in seconds
export function CacheTTL(ttl: number): MethodDecorator {
  return (target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(CACHE_TTL_METADATA, ttl, descriptor.value);
    return descriptor;
  };
}

// Decorator to skip cache for a specific endpoint
export function CacheSkip(): MethodDecorator {
  return (target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(CACHE_SKIP_METADATA, true, descriptor.value);
    return descriptor;
  };
}

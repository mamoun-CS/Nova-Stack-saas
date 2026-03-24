import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BillingService } from '../billing.service';

export const SUBSCRIPTION_LIMIT_KEY = 'subscription_limit';

export interface SubscriptionLimit {
  type: 'agents' | 'messages' | 'tokens';
  limit: number; // -1 for unlimited
}

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private billingService: BillingService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Get subscription limits from decorator
    const limits = this.reflector.getAllAndOverride<SubscriptionLimit[]>(
      SUBSCRIPTION_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!limits || limits.length === 0) {
      // No limits required, allow access
      return true;
    }

    // Check each limit
    for (const limit of limits) {
      const limitType = `${limit.type}_per_month`;
      const result = await this.billingService.checkLimit(user.id, limitType);

      if (!result.allowed) {
        throw new ForbiddenException({
          message: `You've reached your ${limit.type} limit`,
          code: 'LIMIT_EXCEEDED',
          current: result.current,
          limit: result.limit,
          upgradeUrl: '/dashboard/billing',
        });
      }
    }

    return true;
  }
}

// Decorator for setting subscription limits
export function RequiresSubscription(...limits: SubscriptionLimit[]) {
  return (target: any, key: string | symbol, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata(SUBSCRIPTION_LIMIT_KEY, limits, descriptor.value);
    return descriptor;
  };
}

// Decorator for checking agent creation limit
export const RequiresAgentsLimit = (maxAgents: number) =>
  RequiresSubscription({ type: 'agents', limit: maxAgents });

// Decorator for checking message limit
export const RequiresMessagesLimit = () =>
  RequiresSubscription({ type: 'messages', limit: -1 });

// Decorator for checking token limit
export const RequiresTokensLimit = () =>
  RequiresSubscription({ type: 'tokens', limit: -1 });
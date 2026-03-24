import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  RawBodyRequest,
  Req as Request,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BillingService } from './billing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('billing')
export class BillingController {
  constructor(
    private readonly billingService: BillingService,
    private readonly configService: ConfigService,
  ) {}

  // ==================== PUBLIC ENDPOINTS ====================

  @Get('plans')
  async getPlans() {
    const plans = await this.billingService.getPlans();
    return { plans };
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ received: boolean }> {
    const signature = req.headers['stripe-signature'] as string;
    const payload = req.rawBody?.toString() || '';
    
    return this.billingService.handleWebhook(payload, signature);
  }

  // ==================== PROTECTED ENDPOINTS ====================

  @UseGuards(JwtAuthGuard)
  @Get('subscription')
  async getSubscription(@Req() req: any) {
    const userId = req.user.id;
    const subscription = await this.billingService.getUserSubscription(userId);
    
    if (!subscription) {
      return { 
        subscription: null, 
        plan: null,
        usage: null 
      };
    }

    const plan = await this.billingService.getPlanById(subscription.plan_id);
    const currentUsage = await this.billingService.getCurrentMonthUsage(userId);

    return {
      subscription,
      plan,
      usage: currentUsage,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('create-checkout-session')
  async createCheckoutSession(
    @Req() req: any,
    @Body() body: { planId: string },
  ) {
    const userId = req.user.id;
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    
    const result = await this.billingService.createCheckoutSession(
      userId,
      body.planId,
      `${frontendUrl}/dashboard/billing?success=true`,
      `${frontendUrl}/dashboard/billing?canceled=true`,
    );

    if ('error' in result) {
      return { error: result.error };
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post('create-portal-session')
  async createPortalSession(@Req() req: any) {
    const userId = req.user.id;
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    
    const result = await this.billingService.createBillingPortalSession(
      userId,
      `${frontendUrl}/dashboard/billing`,
    );

    if ('error' in result) {
      return { error: result.error };
    }

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post('cancel-subscription')
  async cancelSubscription(@Req() req: any) {
    const userId = req.user.id;
    const subscription = await this.billingService.getUserSubscription(userId);
    
    if (!subscription) {
      return { error: 'No active subscription found' };
    }

    await this.billingService.cancelSubscription(subscription.id);
    return { success: true, message: 'Subscription will be canceled at the end of billing period' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('invoices')
  async getInvoices(@Req() req: any) {
    const userId = req.user.id;
    const invoices = await this.billingService.getUserInvoices(userId);
    return { invoices };
  }

  @UseGuards(JwtAuthGuard)
  @Get('usage')
  async getUsage(
    @Req() req: any,
    @Body() body?: { startDate?: string; endDate?: string },
  ) {
    const userId = req.user.id;
    const usage = await this.billingService.getUsage(
      userId,
      body?.startDate,
      body?.endDate,
    );
    const currentMonthUsage = await this.billingService.getCurrentMonthUsage(userId);
    
    // Get subscription for limits
    const subscription = await this.billingService.getUserSubscription(userId);
    let plan = null;
    if (subscription) {
      plan = await this.billingService.getPlanById(subscription.plan_id);
    }

    return {
      usage,
      currentMonth: currentMonthUsage,
      limits: plan?.limits || {
        max_agents: 3,
        messages_per_month: 100,
        tokens_per_month: 10000,
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get('limits/:type')
  async checkLimit(
    @Req() req: any,
    @Param('type') limitType: string,
  ) {
    const userId = req.user.id;
    const result = await this.billingService.checkLimit(userId, limitType);
    return result;
  }
}
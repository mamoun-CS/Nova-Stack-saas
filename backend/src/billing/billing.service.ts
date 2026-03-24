import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { DatabaseService } from '../database/database.service';

export interface Plan {
  id: string;
  name: string;
  stripe_price_id: string;
  stripe_product_id: string | null;
  features: string[];
  price: number;
  currency: string;
  interval: string;
  limits: Record<string, any>;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_id: string;
  stripe_subscription_id: string;
  stripe_customer_id: string | null;
  status: string;
  current_period_start: Date | null;
  current_period_end: Date | null;
  cancel_at_period_end: boolean;
  canceled_at: Date | null;
  trial_start: Date | null;
  trial_end: Date | null;
}

export interface Invoice {
  id: string;
  user_id: string;
  subscription_id: string | null;
  stripe_invoice_id: string;
  stripe_invoice_url: string | null;
  amount: number;
  currency: string;
  status: string;
  paid_at: Date | null;
  due_date: Date | null;
  period_start: Date | null;
  period_end: Date | null;
}

export interface Usage {
  id: string;
  user_id: string;
  agent_id: string | null;
  plan_id: string | null;
  date: string;
  messages_count: number;
  tokens_used: number;
  api_calls: number;
}

@Injectable()
export class BillingService implements OnModuleInit {
  private readonly logger = new Logger(BillingService.name);
  private stripe: Stripe;

  constructor(
    private configService: ConfigService,
    private databaseService: DatabaseService,
  ) {}

  async onModuleInit() {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (secretKey && secretKey.startsWith('sk_')) {
      this.stripe = new Stripe(secretKey);
      this.logger.log('Stripe initialized successfully');
    } else {
      this.logger.warn('Stripe not configured - using mock mode');
    }
  }

  // ==================== PLANS ====================

  async getPlans(): Promise<Plan[]> {
    const result = await this.databaseService.query(
      'SELECT * FROM plans WHERE is_active = true ORDER BY price ASC',
    );
    return result.rows.map((row) => ({
      ...row,
      features: Array.isArray(row.features) ? row.features : [],
      limits: typeof row.limits === 'object' ? row.limits : {},
    }));
  }

  async getPlanById(planId: string): Promise<Plan | null> {
    const result = await this.databaseService.query(
      'SELECT * FROM plans WHERE id = $1',
      [planId],
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      ...row,
      features: Array.isArray(row.features) ? row.features : [],
      limits: typeof row.limits === 'object' ? row.limits : {},
    };
  }

  async getPlanByPriceId(priceId: string): Promise<Plan | null> {
    const result = await this.databaseService.query(
      'SELECT * FROM plans WHERE stripe_price_id = $1',
      [priceId],
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      ...row,
      features: Array.isArray(row.features) ? row.features : [],
      limits: typeof row.limits === 'object' ? row.limits : {},
    };
  }

  // ==================== SUBSCRIPTIONS ====================

  async getUserSubscription(userId: string): Promise<Subscription | null> {
    const result = await this.databaseService.query(
      `SELECT * FROM subscriptions 
       WHERE user_id = $1 AND status IN ('active', 'trialing') 
       ORDER BY created_at DESC LIMIT 1`,
      [userId],
    );
    return result.rows[0] || null;
  }

  async createSubscription(
    userId: string,
    planId: string,
    stripeSubscriptionId: string,
    stripeCustomerId?: string,
  ): Promise<Subscription> {
    const plan = await this.getPlanById(planId);
    if (!plan) throw new Error('Plan not found');

    // Get current period from Stripe
    let currentPeriodStart = new Date();
    let currentPeriodEnd = new Date();
    let trialStart = null;
    let trialEnd = null;

    if (this.stripe) {
      try {
        const subscription = await this.stripe.subscriptions.retrieve(
          stripeSubscriptionId,
        ) as any;
        currentPeriodStart = new Date(subscription.current_period_start * 1000);
        currentPeriodEnd = new Date(subscription.current_period_end * 1000);
        if (subscription.trial_start && subscription.trial_end) {
          trialStart = new Date(subscription.trial_start * 1000);
          trialEnd = new Date(subscription.trial_end * 1000);
        }
      } catch (e) {
        this.logger.warn('Failed to retrieve Stripe subscription', e);
      }
    }

    const result = await this.databaseService.query(
      `INSERT INTO subscriptions 
       (user_id, plan_id, stripe_subscription_id, stripe_customer_id, status, 
        current_period_start, current_period_end, trial_start, trial_end) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
       RETURNING *`,
      [
        userId,
        planId,
        stripeSubscriptionId,
        stripeCustomerId || null,
        'active',
        currentPeriodStart,
        currentPeriodEnd,
        trialStart,
        trialEnd,
      ],
    );
    return result.rows[0];
  }

  async updateSubscriptionStatus(
    stripeSubscriptionId: string,
    status: string,
    currentPeriodEnd?: Date,
  ): Promise<void> {
    await this.databaseService.query(
      `UPDATE subscriptions 
       SET status = $1, current_period_end = COALESCE($2, current_period_end), 
           updated_at = NOW() 
       WHERE stripe_subscription_id = $3`,
      [status, currentPeriodEnd, stripeSubscriptionId],
    );
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    const result = await this.databaseService.query(
      `SELECT stripe_subscription_id FROM subscriptions WHERE id = $1`,
      [subscriptionId],
    );
    if (result.rows.length === 0) throw new Error('Subscription not found');

    const stripeSubscriptionId = result.rows[0].stripe_subscription_id;

    // Cancel in Stripe
    if (this.stripe) {
      try {
        await this.stripe.subscriptions.update(stripeSubscriptionId, {
          cancel_at_period_end: true,
        });
      } catch (e) {
        this.logger.warn('Failed to cancel Stripe subscription', e);
      }
    }

    // Update in database
    await this.databaseService.query(
      `UPDATE subscriptions 
       SET cancel_at_period_end = true, canceled_at = NOW(), status = 'canceled', 
           updated_at = NOW() 
       WHERE id = $1`,
      [subscriptionId],
    );
  }

  // ==================== INVOICES ====================

  async getUserInvoices(userId: string): Promise<Invoice[]> {
    const result = await this.databaseService.query(
      'SELECT * FROM invoices WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return result.rows;
  }

  async createOrUpdateInvoice(data: {
    userId: string;
    subscriptionId?: string;
    stripeInvoiceId: string;
    stripeInvoiceUrl?: string;
    amount: number;
    currency: string;
    status: string;
    paidAt?: Date;
    dueDate?: Date;
    periodStart?: Date;
    periodEnd?: Date;
  }): Promise<Invoice> {
    // Check if invoice exists
    const existing = await this.databaseService.query(
      'SELECT * FROM invoices WHERE stripe_invoice_id = $1',
      [data.stripeInvoiceId],
    );

    if (existing.rows.length > 0) {
      // Update existing invoice
      const result = await this.databaseService.query(
        `UPDATE invoices 
         SET status = $1, paid_at = COALESCE($2, paid_at), 
             stripe_invoice_url = COALESCE($3, stripe_invoice_url),
             updated_at = NOW() 
         WHERE stripe_invoice_id = $4 
         RETURNING *`,
        [
          data.status,
          data.paidAt,
          data.stripeInvoiceUrl,
          data.stripeInvoiceId,
        ],
      );
      return result.rows[0];
    }

    // Create new invoice
    const result = await this.databaseService.query(
      `INSERT INTO invoices 
       (user_id, subscription_id, stripe_invoice_id, stripe_invoice_url, 
        amount, currency, status, paid_at, due_date, period_start, period_end) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
       RETURNING *`,
      [
        data.userId,
        data.subscriptionId || null,
        data.stripeInvoiceId,
        data.stripeInvoiceUrl || null,
        data.amount,
        data.currency,
        data.status,
        data.paidAt || null,
        data.dueDate || null,
        data.periodStart || null,
        data.periodEnd || null,
      ],
    );
    return result.rows[0];
  }

  // ==================== USAGE ====================

  async getUsage(userId: string, startDate?: string, endDate?: string): Promise<Usage[]> {
    let query = 'SELECT * FROM usage WHERE user_id = $1';
    const params: any[] = [userId];

    if (startDate) {
      query += ' AND date >= $2';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND date <= $' + (params.length + 1);
      params.push(endDate);
    }

    query += ' ORDER BY date DESC';
    const result = await this.databaseService.query(query, params);
    return result.rows;
  }

  async getTodayUsage(userId: string): Promise<Usage | null> {
    const today = new Date().toISOString().split('T')[0];
    const result = await this.databaseService.query(
      'SELECT * FROM usage WHERE user_id = $1 AND date = $2',
      [userId, today],
    );
    return result.rows[0] || null;
  }

  async trackUsage(
    userId: string,
    agentId: string | null,
    messagesCount: number = 1,
    tokensUsed: number = 0,
  ): Promise<Usage> {
    const today = new Date().toISOString().split('T')[0];
    
    // Get user's current subscription to get plan_id
    const subscription = await this.getUserSubscription(userId);
    const planId = subscription?.plan_id || null;

    // Check if today's record exists
    const existing = await this.databaseService.query(
      'SELECT * FROM usage WHERE user_id = $1 AND agent_id = $2 AND date = $3',
      [userId, agentId, today],
    );

    if (existing.rows.length > 0) {
      // Update existing
      const result = await this.databaseService.query(
        `UPDATE usage 
         SET messages_count = messages_count + $1, 
             tokens_used = tokens_used + $2, 
             api_calls = api_calls + 1,
             updated_at = NOW() 
         WHERE id = $3 
         RETURNING *`,
        [messagesCount, tokensUsed, existing.rows[0].id],
      );
      return result.rows[0];
    }

    // Create new
    const result = await this.databaseService.query(
      `INSERT INTO usage (user_id, agent_id, plan_id, date, messages_count, tokens_used, api_calls) 
       VALUES ($1, $2, $3, $4, $5, $6, 1) 
       RETURNING *`,
      [userId, agentId, planId, today, messagesCount, tokensUsed],
    );
    return result.rows[0];
  }

  async getCurrentMonthUsage(userId: string): Promise<{
    messages_count: number;
    tokens_used: number;
    api_calls: number;
  }> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    const startDate = startOfMonth.toISOString().split('T')[0];

    const result = await this.databaseService.query(
      `SELECT COALESCE(SUM(messages_count), 0) as messages_count,
              COALESCE(SUM(tokens_used), 0) as tokens_used,
              COALESCE(SUM(api_calls), 0) as api_calls
       FROM usage 
       WHERE user_id = $1 AND date >= $2`,
      [userId, startDate],
    );
    return result.rows[0];
  }

  // ==================== LIMITS CHECK ====================

  async checkLimit(userId: string, limitType: string): Promise<{
    allowed: boolean;
    current: number;
    limit: number;
    remaining: number;
  }> {
    const subscription = await this.getUserSubscription(userId);
    
    // Get plan limits
    let limits: Record<string, any> = {
      max_agents: 3,
      messages_per_month: 100,
      tokens_per_month: 10000,
    };
    
    if (subscription) {
      const plan = await this.getPlanById(subscription.plan_id);
      if (plan) {
        limits = plan.limits;
      }
    }

    const limit = limits[limitType] ?? -1; // -1 means unlimited

    // Get current month usage
    const usage = await this.getCurrentMonthUsage(userId);
    let current = 0;
    switch (limitType) {
      case 'messages_per_month':
        current = Number(usage.messages_count) || 0;
        break;
      case 'tokens_per_month':
        current = Number(usage.tokens_used) || 0;
        break;
      default:
        current = 0;
    }

    // Unlimited
    if (limit === -1) {
      return { allowed: true, current, limit: -1, remaining: -1 };
    }

    const remaining = Math.max(0, limit - current);
    return {
      allowed: remaining > 0,
      current,
      limit,
      remaining,
    };
  }

  // ==================== STRIPE CHECKOUT ====================

  async createCheckoutSession(
    userId: string,
    planId: string,
    successUrl: string,
    cancelUrl: string,
  ): Promise<{ url: string } | { error: string }> {
    const plan = await this.getPlanById(planId);
    if (!plan) return { error: 'Plan not found' };
    if (!this.stripe) {
      // Mock mode - return mock URL
      return { 
        url: `${successUrl}?plan_id=${planId}&mock=true` 
      };
    }

    try {
      // Get or create customer
      let customerId: string;
      const userResult = await this.databaseService.query(
        'SELECT email, name FROM users WHERE id = $1',
        [userId],
      );
      const user = userResult.rows[0];

      // Check for existing customer
      const subResult = await this.databaseService.query(
        'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1 AND stripe_customer_id IS NOT NULL ORDER BY created_at DESC LIMIT 1',
        [userId],
      );
      
      if (subResult.rows.length > 0 && subResult.rows[0].stripe_customer_id) {
        customerId = subResult.rows[0].stripe_customer_id;
      } else {
        // Create new customer
        const customer = await this.stripe.customers.create({
          email: user.email,
          name: user.name,
          metadata: { userId },
        });
        customerId = customer.id;
      }

      // Create checkout session
      const session = await this.stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: plan.stripe_price_id,
            quantity: 1,
          },
        ],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          userId,
          planId,
        },
      });

      return { url: session.url };
    } catch (error) {
      this.logger.error('Failed to create checkout session', error);
      return { error: 'Failed to create checkout session' };
    }
  }

  async createBillingPortalSession(
    userId: string,
    returnUrl: string,
  ): Promise<{ url: string } | { error: string }> {
    if (!this.stripe) {
      return { url: returnUrl };
    }

    try {
      // Get customer ID
      const result = await this.databaseService.query(
        'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1 AND stripe_customer_id IS NOT NULL ORDER BY created_at DESC LIMIT 1',
        [userId],
      );

      if (result.rows.length === 0 || !result.rows[0].stripe_customer_id) {
        return { error: 'No subscription found' };
      }

      const session = await this.stripe.billingPortal.sessions.create({
        customer: result.rows[0].stripe_customer_id,
        return_url: returnUrl,
      });

      return { url: session.url };
    } catch (error) {
      this.logger.error('Failed to create portal session', error);
      return { error: 'Failed to create billing portal session' };
    }
  }

  // ==================== WEBHOOK HANDLING ====================

  async handleWebhook(
    payload: string,
    signature: string,
  ): Promise<{ received: boolean }> {
    if (!this.stripe) {
      this.logger.warn('Stripe not configured - skipping webhook');
      return { received: false };
    }

    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      this.logger.error('Webhook secret not configured');
      return { received: false };
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret,
      );

      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          const userId = session.metadata?.userId;
          const planId = session.metadata?.planId;
          
          if (userId && planId && session.subscription) {
            await this.createSubscription(
              userId,
              planId,
              session.subscription as string,
              session.customer as string,
            );
          }
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object as any;
          await this.updateSubscriptionStatus(
            subscription.id,
            subscription.status,
            subscription.current_period_end ? new Date(subscription.current_period_end * 1000) : undefined,
          );
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          await this.updateSubscriptionStatus(subscription.id, 'canceled');
          break;
        }

        case 'invoice.paid': {
          const invoice = event.data.object as Stripe.Invoice;
          const customerId = invoice.customer as string;
          
          // Find user by customer ID
          const result = await this.databaseService.query(
            'SELECT user_id FROM subscriptions WHERE stripe_customer_id = $1 ORDER BY created_at DESC LIMIT 1',
            [customerId],
          );
          
          if (result.rows.length > 0) {
            const userId = result.rows[0].user_id;
            await this.createOrUpdateInvoice({
              userId,
              stripeInvoiceId: invoice.id,
              stripeInvoiceUrl: invoice.hosted_invoice_url || undefined,
              amount: invoice.amount_paid,
              currency: invoice.currency,
              status: 'paid',
              paidAt: new Date(),
              periodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : undefined,
              periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : undefined,
            });
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice;
          const customerId = invoice.customer as string;
          
          const result = await this.databaseService.query(
            'SELECT user_id FROM subscriptions WHERE stripe_customer_id = $1 ORDER BY created_at DESC LIMIT 1',
            [customerId],
          );
          
          if (result.rows.length > 0) {
            const userId = result.rows[0].user_id;
            await this.createOrUpdateInvoice({
              userId,
              stripeInvoiceId: invoice.id,
              amount: invoice.amount_due,
              currency: invoice.currency,
              status: 'open',
            });
            
            // Update subscription status
            await this.databaseService.query(
              `UPDATE subscriptions SET status = 'past_due', updated_at = NOW() 
               WHERE user_id = $1 AND status = 'active'`,
              [userId],
            );
          }
          break;
        }
      }

      return { received: true };
    } catch (error) {
      this.logger.error('Webhook error', error);
      return { received: false };
    }
  }
}
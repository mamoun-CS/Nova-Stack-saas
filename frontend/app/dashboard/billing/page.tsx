'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Spinner } from '@/components/ui/spinner';
import { api } from '@/lib/api';

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string;
  features: string[];
  limits: Record<string, any>;
}

interface Subscription {
  id: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
}

interface Usage {
  messages_count: number;
  tokens_used: number;
  api_calls: number;
}

interface Invoice {
  id: string;
  stripe_invoice_id: string;
  amount: number;
  currency: string;
  status: string;
  paid_at: string;
}

export default function BillingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [processingCheckout, setProcessingCheckout] = useState(false);

  // Check for Stripe redirect params
  const success = searchParams.get('success');
  const canceled = searchParams.get('canceled');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (success === 'true') {
      alert('Subscription activated successfully!');
      router.replace('/dashboard/billing');
    } else if (canceled === 'true') {
      alert('Payment was canceled.');
      router.replace('/dashboard/billing');
    }
  }, [success, canceled]);

  const fetchData = async () => {
    try {
      const [plansRes, subRes] = await Promise.all([
        api.get('/billing/plans'),
        api.get('/billing/subscription'),
      ]);
      
      setPlans(plansRes.data.plans || []);
      
      if (subRes.data.subscription) {
        setSubscription(subRes.data.subscription);
        setCurrentPlan(subRes.data.plan);
        setUsage(subRes.data.usage);
      }

      const invoicesRes = await api.get('/billing/invoices');
      setInvoices(invoicesRes.data.invoices || []);
    } catch (error) {
      console.error('Failed to fetch billing data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (planId: string) => {
    setProcessingCheckout(true);
    try {
      const response = await api.post('/billing/create-checkout-session', { planId });
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error('Failed to create checkout session:', error);
      alert('Failed to start checkout. Please try again.');
    } finally {
      setProcessingCheckout(false);
    }
  };

  const handleManageBilling = async () => {
    try {
      const response = await api.post('/billing/create-portal-session');
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error('Failed to create portal session:', error);
      alert('Failed to open billing portal. Please try again.');
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will lose access at the end of your billing period.')) {
      return;
    }
    
    try {
      await api.post('/billing/cancel-subscription');
      alert('Subscription canceled. You will have access until the end of your billing period.');
      fetchData();
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      alert('Failed to cancel subscription. Please try again.');
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return `$${(price / 100).toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString();
  };

  const getUsagePercentage = (current: number, limit: number) => {
    if (limit === -1) return 0;
    return Math.min(100, (current / limit) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing & Subscription</h1>
        <p className="text-muted-foreground">Manage your subscription and billing</p>
      </div>

      {subscription && (
        <Card>
          <CardHeader>
            <CardTitle>Current Plan</CardTitle>
            <CardDescription>Your active subscription</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{currentPlan?.name || 'Free'}</p>
                <p className="text-muted-foreground">
                  {subscription.status === 'active' ? 'Active' : subscription.status}
                  {subscription.current_period_end && (
                    <> · Renews on {formatDate(subscription.current_period_end)}</>
                  )}
                </p>
              </div>
              {subscription.status === 'active' && (
                <div className="space-x-2">
                  <Button variant="outline" onClick={handleManageBilling}>
                    Manage Billing
                  </Button>
                  <Button variant="destructive" onClick={handleCancelSubscription}>
                    Cancel
                  </Button>
                </div>
              )}
            </div>

            {usage && currentPlan && (
              <div className="mt-6 space-y-4">
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Messages ({usage.messages_count} / {currentPlan.limits.messages_per_month === -1 ? 'Unlimited' : currentPlan.limits.messages_per_month})</span>
                    <span>{getUsagePercentage(usage.messages_count, currentPlan.limits.messages_per_month).toFixed(1)}%</span>
                  </div>
                  <div className="mt-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${getUsagePercentage(usage.messages_count, currentPlan.limits.messages_per_month)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Tokens ({usage.tokens_used.toLocaleString()} / {currentPlan.limits.tokens_per_month === -1 ? 'Unlimited' : currentPlan.limits.tokens_per_month.toLocaleString()})</span>
                    <span>{getUsagePercentage(usage.tokens_used, currentPlan.limits.tokens_per_month).toFixed(1)}%</span>
                  </div>
                  <div className="mt-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${getUsagePercentage(usage.tokens_used, currentPlan.limits.tokens_per_month)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="plans">
        <TabsList>
          <TabsTrigger value="plans">Pricing Plans</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
        </TabsList>
        
        <TabsContent value="plans">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <Card key={plan.id} className={currentPlan?.id === plan.id ? 'border-blue-500' : ''}>
                <CardHeader>
                  <CardTitle>{plan.name}</CardTitle>
                  <CardDescription>
                    {plan.price === 0 ? 'Free forever' : `${formatPrice(plan.price, plan.currency)}/${plan.interval}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {plan.features?.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <span className="mr-2">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button 
                    className="w-full mt-4" 
                    variant={currentPlan?.id === plan.id ? 'secondary' : 'default'}
                    disabled={currentPlan?.id === plan.id || processingCheckout}
                    onClick={() => handleSubscribe(plan.id)}
                  >
                    {currentPlan?.id === plan.id 
                      ? 'Current Plan' 
                      : processingCheckout 
                        ? 'Processing...' 
                        : plan.price === 0 
                          ? 'Downgrade' 
                          : 'Upgrade'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
        
        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <CardTitle>Invoices</CardTitle>
              <CardDescription>Your billing history</CardDescription>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <p className="text-muted-foreground">No invoices yet</p>
              ) : (
                <div className="space-y-4">
                  {invoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between border-b pb-4">
                      <div>
                        <p className="font-medium">{formatPrice(invoice.amount, invoice.currency)}</p>
                        <p className="text-sm text-muted-foreground">
                          {invoice.status} · {invoice.paid_at ? formatDate(invoice.paid_at) : 'Pending'}
                        </p>
                      </div>
                      {invoice.stripe_invoice_url && (
                        <Button variant="outline" size="sm" asChild>
                          <a href={invoice.stripe_invoice_url} target="_blank" rel="noopener noreferrer">
                            View
                          </a>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
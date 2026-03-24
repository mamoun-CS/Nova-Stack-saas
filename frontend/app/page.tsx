"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  MessageSquare,
  Zap,
  PenTool,
  Cpu,
  Share2,
  Check,
  ArrowRight,
  Star,
  Menu,
  X,
} from "lucide-react";

export default function LandingPage() {
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    setMobileMenuOpen(false);
  };

  const features = [
    {
      icon: Bot,
      title: "Custom AI Agents",
      description:
        "Create agents with custom prompts, select any AI model, and fine-tune behavior for your specific needs",
    },
    {
      icon: MessageSquare,
      title: "Multi-Channel Support",
      description:
        "Connect agents to 12+ platforms including Messenger, WhatsApp, Telegram, and your website",
    },
    {
      icon: Zap,
      title: "Any AI Provider",
      description:
        "Not locked to one provider. Use OpenAI, Anthropic, Google Gemini, or bring your own API",
    },
  ];

  const howItWorks = [
    {
      step: 1,
      icon: PenTool,
      title: "Create Agent",
      description: "Define your agent's personality, purpose, and system prompt",
    },
    {
      step: 2,
      icon: Cpu,
      title: "Choose Model",
      description: "Select any AI model from any provider - dynamic model loading",
    },
    {
      step: 3,
      icon: Share2,
      title: "Connect Channels",
      description: "Deploy your agent across multiple platforms with one click",
    },
  ];

  const channels = [
    { name: "Meta", icon: "M" },
    { name: "Website", icon: "W" },
    { name: "Telegram", icon: "T" },
    { name: "WhatsApp", icon: "WA" },
    { name: "X", icon: "X" },
    { name: "Instagram", icon: "IG" },
    { name: "LinkedIn", icon: "LI" },
    { name: "Discord", icon: "D" },
    { name: "Slack", icon: "S" },
    { name: "Email", icon: "@" },
  ];

  const providers = [
    { name: "OpenAI", color: "bg-green-500" },
    { name: "Anthropic", color: "bg-orange-500" },
    { name: "Google Gemini", color: "bg-blue-500" },
    { name: "OpenRouter", color: "bg-purple-500" },
  ];

  const testimonials = [
    {
      quote:
        "Nova Stack cut our development time by 80%. We deployed AI agents across 5 channels in days, not months.",
      author: "Sarah Chen",
      role: "CTO at TechFlow",
    },
    {
      quote:
        "The multi-provider support is a game-changer. We use Claude for creative tasks and GPT-4 for analytics - all in one platform.",
      author: "Marcus Rodriguez",
      role: "Product Lead",
    },
  ];

  const pricing = [
    {
      name: "Starter",
      price: "$10",
      period: "/month",
      features: ["3 AI agents", "5 channels", "5,000 messages/month", "Email support"],
      cta: "Get Started",
      highlighted: false,
    },
    {
      name: "Pro",
      price: "$49",
      period: "/month",
      features: [
        "10 AI agents",
        "All channels",
        "50,000 messages/month",
        "Priority support",
        "Custom model access",
      ],
      cta: "Start Free Trial",
      highlighted: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      features: [
        "Unlimited agents",
        "Dedicated support",
        "Custom integration",
        "SLA guarantee",
        "On-premise option",
      ],
      cta: "Contact Sales",
      highlighted: false,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-background/95 backdrop-blur-md border-b border-border"
            : "bg-transparent"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-foreground">Nova Stack</span>
            </div>

            <nav className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection("features")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection("how-it-works")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection("pricing")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Pricing
              </button>
              <button
                onClick={() => router.push("/docs")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Docs
              </button>
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => router.push("/login")}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => router.push("/register")}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
              >
                Get Started
              </button>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-background border-b border-border">
            <div className="px-4 py-4 space-y-3">
              <button
                onClick={() => scrollToSection("features")}
                className="block w-full text-left text-sm text-muted-foreground"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection("how-it-works")}
                className="block w-full text-left text-sm text-muted-foreground"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection("pricing")}
                className="block w-full text-left text-sm text-muted-foreground"
              >
                Pricing
              </button>
              <button
                onClick={() => router.push("/docs")}
                className="block w-full text-left text-sm text-muted-foreground"
              >
                Docs
              </button>
              <div className="pt-3 border-t border-border space-y-3">
                <button
                  onClick={() => router.push("/login")}
                  className="block w-full text-left text-sm font-medium"
                >
                  Sign In
                </button>
                <button
                  onClick={() => router.push("/register")}
                  className="block w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium rounded-lg text-center"
                >
                  Get Started
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-background to-blue-900/20" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-600 text-sm mb-8">
              <Star className="w-4 h-4" />
              <span>Now with multi-provider support</span>
            </div>

            <h1 className="text-5xl md:text-7xl font-bold text-foreground mb-6 leading-tight">
              Build AI Agents That{" "}
              <span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Work Anywhere
              </span>
            </h1>

            <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
              Create powerful AI agents, connect them to any channel, and scale your
              automation with multi-provider support.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => router.push("/register")}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                Get Started
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollToSection("features")}
                className="w-full sm:w-auto px-8 py-4 border border-border text-foreground font-semibold rounded-xl hover:bg-secondary/50 transition-colors"
              >
                View Demo
              </button>
            </div>
          </div>

          <div className="mt-16 relative">
            <div className="mx-auto max-w-5xl">
              <div className="bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
                <div className="bg-muted px-4 py-3 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <div className="p-6 bg-card">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                          <Bot className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="font-semibold">Customer Support Agent</h4>
                          <p className="text-xs text-muted-foreground">Active - 2 channels</p>
                        </div>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <span className="px-2 py-1 bg-green-500/20 text-green-600 text-xs rounded">OpenAI</span>
                        <span className="px-2 py-1 bg-blue-500/20 text-blue-600 text-xs rounded">GPT-4</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="p-3 rounded-xl bg-secondary/50">
                        <p className="text-2xl font-bold">12.4k</p>
                        <p className="text-xs text-muted-foreground">Messages today</p>
                      </div>
                      <div className="p-3 rounded-xl bg-secondary/50">
                        <p className="text-2xl font-bold">98.5%</p>
                        <p className="text-xs text-muted-foreground">Satisfaction</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Logo Cloud */}
      <section className="py-16 border-y border-border bg-secondary/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-muted-foreground mb-8">
            Supported AI Providers
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16">
            {providers.map((provider) => (
              <div key={provider.name} className="flex items-center gap-2 text-muted-foreground">
                <div className={`w-8 h-8 rounded ${provider.color}`} />
                <span className="font-semibold">{provider.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Everything you need to build intelligent agents
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powerful features designed to make AI agent development fast and flexible
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group p-8 rounded-2xl bg-card border border-border hover:border-primary/50 transition-colors"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-secondary/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Get started in minutes
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Three simple steps to deploy your AI agent
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {howItWorks.map((item, index) => (
              <div key={index} className="text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-background border border-border mb-6 relative">
                  <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center text-sm font-bold">
                    {item.step}
                  </div>
                  <item.icon className="w-10 h-10 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">
                  {item.title}
                </h3>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Channels */}
      <section id="channels" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Connect to everywhere
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Deploy your agents across multiple platforms with one click
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {channels.map((channel, index) => (
              <div
                key={index}
                className="p-6 rounded-xl bg-card border border-border hover:border-primary/50 hover:scale-105 transition-all cursor-pointer text-center"
              >
                <div className="w-12 h-12 mx-auto rounded-lg bg-gradient-to-br from-purple-600/20 to-blue-600/20 flex items-center justify-center mb-3">
                  <span className="text-lg font-bold text-purple-600">{channel.icon}</span>
                </div>
                <p className="font-medium text-foreground">{channel.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Multi-Provider Section */}
      <section className="py-24 bg-gradient-to-br from-purple-900/20 via-background to-blue-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-foreground mb-6">
                One Platform, All AI Providers
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Stop being locked into one AI provider. Switch between OpenAI,
                Anthropic, Google Gemini, and 50+ models via OpenRouter - all from
                one dashboard. Use the best model for each task.
              </p>
              <div className="flex flex-wrap gap-3">
                {providers.map((p) => (
                  <div
                    key={p.name}
                    className="flex items-center gap-2 px-4 py-2 bg-card rounded-lg border border-border"
                  >
                    <div className={`w-3 h-3 rounded-full ${p.color}`} />
                    <span className="font-medium">{p.name}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="p-6 bg-card rounded-2xl border border-border">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                        <Zap className="w-5 h-5 text-green-500" />
                      </div>
                      <div>
                        <p className="font-medium">GPT-4</p>
                        <p className="text-xs text-muted-foreground">OpenAI</p>
                      </div>
                    </div>
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-orange-500" />
                      </div>
                      <div>
                        <p className="font-medium">Claude</p>
                        <p className="text-xs text-muted-foreground">Anthropic</p>
                      </div>
                    </div>
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between p-4 bg-secondary/50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                        <Cpu className="w-5 h-5 text-blue-500" />
                      </div>
                      <div>
                        <p className="font-medium">Gemini Pro</p>
                        <p className="text-xs text-muted-foreground">Google</p>
                      </div>
                    </div>
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Loved by developers
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              See what our customers have to say
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="p-8 rounded-2xl bg-card border border-border"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-500 text-yellow-500" />
                  ))}
                </div>
                <p className="text-lg text-foreground mb-6">&ldquo;{testimonial.quote}&rdquo;</p>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold">
                    {testimonial.author[0]}
                  </div>
                  <div>
                    <p className="font-semibold">{testimonial.author}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 bg-secondary/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Simple, transparent pricing
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Choose the plan that fits your needs
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricing.map((plan, index) => (
              <div
                key={index}
                className={`p-8 rounded-2xl ${
                  plan.highlighted
                    ? "bg-gradient-to-br from-purple-600 to-blue-600 text-white border-0"
                    : "bg-card border border-border"
                }`}
              >
                <h3 className={`text-xl font-semibold mb-2 ${plan.highlighted ? "text-white" : ""}`}>
                  {plan.name}
                </h3>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className={plan.highlighted ? "text-white/70" : "text-muted-foreground"}>
                    {plan.period}
                  </span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check className={`w-5 h-5 ${plan.highlighted ? "text-white" : "text-green-500"}`} />
                      <span className={plan.highlighted ? "text-white/90" : "text-muted-foreground"}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
                <button
                  className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-white text-purple-600 hover:bg-white/90"
                      : "bg-primary text-white hover:opacity-90"
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-foreground mb-6">
            Ready to Build Smarter AI Agents?
          </h2>
          <p className="text-xl text-muted-foreground mb-10">
            Join hundreds of teams using Nova Stack to deploy AI across every channel
          </p>
          <button
            onClick={() => router.push("/register")}
            className="px-10 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity inline-flex items-center gap-2"
          >
            Start Building for Free
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-16 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-5 gap-8 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-foreground">Nova Stack</span>
              </div>
              <p className="text-muted-foreground mb-4">
                Build AI agents that work anywhere. Connect to any channel with any AI provider.
              </p>
              <div className="flex gap-4">
                <a href="#" className="text-muted-foreground hover:text-foreground">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                  </svg>
                </a>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground">Features</a></li>
                <li><a href="#pricing" className="hover:text-foreground">Pricing</a></li>
                <li><a href="#" className="hover:text-foreground">Changelog</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="/docs" className="hover:text-foreground">Documentation</a></li>
                <li><a href="/docs" className="hover:text-foreground">API Reference</a></li>
                <li><a href="#" className="hover:text-foreground">Guides</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-foreground">About</a></li>
                <li><a href="#" className="hover:text-foreground">Blog</a></li>
                <li><a href="#" className="hover:text-foreground">Careers</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              &copy; 2024 Nova Stack. All rights reserved.
            </p>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground">Privacy</a>
              <a href="#" className="hover:text-foreground">Terms</a>
              <a href="#" className="hover:text-foreground">Security</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

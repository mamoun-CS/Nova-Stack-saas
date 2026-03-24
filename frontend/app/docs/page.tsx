'use client';

import { useState, useEffect } from 'react';
import { Shield, Key, Webhook, Clock, BarChart3, Users, Zap, BookOpen, Copy, Check } from 'lucide-react';

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState('getting-started');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyToClipboard = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const sections = [
    { id: 'getting-started', label: 'Getting Started', icon: BookOpen },
    { id: 'authentication', label: 'Authentication', icon: Shield },
    { id: 'api-keys', label: 'API Keys', icon: Key },
    { id: 'webhooks', label: 'Webhooks', icon: Webhook },
    { id: 'rate-limits', label: 'Rate Limits', icon: Clock },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  const codeExamples = {
    curl: `curl -X GET "https://api.novastack.ai/v1/agents" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json"`,

    javascript: `import { NovaClient } from '@novastack/sdk';

const client = new NovaClient({
  apiKey: 'YOUR_API_KEY'
});

// List all agents
const agents = await client.agents.list();

// Send a message
const response = await client.messages.send({
  agentId: 'agent_123',
  content: 'Hello!'
});`,

    python: `from novastack import NovaClient

client = NovaClient(api_key="YOUR_API_KEY")

# List all agents
agents = client.agents.list()

# Send a message
response = client.messages.send(
    agent_id="agent_123",
    content="Hello!"
)`,

    auth: `// Using JWT Bearer Token
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

// Using API Key
X-API-Key: nva_live_abc123...`,

    webhookPayload: `{
  "event": "message.created",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "id": "msg_123",
    "conversation_id": "conv_456",
    "content": "Hello!",
    "role": "user"
  }
}`,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">Nova Stack</span>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">API v1</span>
            </div>
            <div className="flex items-center gap-4">
              <a href="https://github.com/novastack" className="text-gray-500 hover:text-gray-900">GitHub</a>
              <a href="/dashboard" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                Dashboard
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <nav className="w-64 flex-shrink-0">
            <div className="sticky top-24">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Documentation</h3>
              <ul className="space-y-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <button
                      onClick={() => setActiveSection(section.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                        activeSection === section.id
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <section.icon className="w-4 h-4" />
                      {section.label}
                    </button>
                  </li>
                ))}
              </ul>

              {/* Quick Links */}
              <div className="mt-8 p-4 bg-blue-50 rounded-lg">
                <h4 className="text-sm font-semibold text-blue-900 mb-2">Need Help?</h4>
                <p className="text-xs text-blue-700 mb-3">Join our community or contact support</p>
                <div className="flex flex-col gap-2">
                  <a href="#" className="text-xs font-medium text-blue-600 hover:text-blue-800">→ Discord Community</a>
                  <a href="#" className="text-xs font-medium text-blue-600 hover:text-blue-800">→ Email Support</a>
                </div>
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            {/* Getting Started */}
            {activeSection === 'getting-started' && (
              <div className="prose prose-blue max-w-none">
                <h1>Getting Started</h1>
                <p className="lead">
                  Welcome to the Nova Stack API documentation. This guide will help you integrate our
                  Agent-as-a-Service platform into your applications.
                </p>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 my-6">
                  <h4 className="text-blue-900 font-semibold mb-2">🚀 Quick Start</h4>
                  <p className="text-blue-800 text-sm mb-3">Get started in minutes with our SDK:</p>
                  <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto">
                    <code>npm install @novastack/sdk</code>
                  </pre>
                </div>

                <h2>Base URL</h2>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <code className="text-purple-600">https://api.novastack.ai/v1</code>
                </div>

                <h2>Available Resources</h2>
                <div className="grid grid-cols-2 gap-4 my-6">
                  {[
                    { name: 'Agents', desc: 'AI agent management' },
                    { name: 'Conversations', desc: 'Chat sessions' },
                    { name: 'Messages', desc: 'Send & receive messages' },
                    { name: 'Channels', desc: 'Integration channels' },
                    { name: 'Webhooks', desc: 'Event subscriptions' },
                    { name: 'Analytics', desc: 'Usage insights' },
                  ].map((resource) => (
                    <div key={resource.name} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                      <h4 className="font-semibold text-gray-900">{resource.name}</h4>
                      <p className="text-sm text-gray-600">{resource.desc}</p>
                    </div>
                  ))}
                </div>

                <h2>Example: List Agents</h2>
                <div className="bg-gray-900 rounded-lg overflow-hidden my-4">
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-800">
                    <span className="text-gray-400 text-sm">Request</span>
                    <button
                      onClick={() => copyToClipboard(codeExamples.curl, 'curl')}
                      className="text-gray-400 hover:text-white"
                    >
                      {copiedCode === 'curl' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <pre className="p-4 text-gray-100 text-sm overflow-x-auto">
                    <code>{codeExamples.curl}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* Authentication */}
            {activeSection === 'authentication' && (
              <div className="prose prose-blue max-w-none">
                <h1>Authentication</h1>
                <p className="lead">
                  Nova Stack API supports two authentication methods: JWT tokens and API Keys.
                </p>

                <h2>JWT Authentication</h2>
                <p>
                  For dashboard users, authenticate using JWT tokens. Include the token in the Authorization header:
                </p>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <code className="text-purple-600">Authorization: Bearer eyJhbGciOiJIUzI1NiIs...</code>
                </div>

                <h2>API Key Authentication</h2>
                <p>
                  For server-to-server integration, use API Keys. Include the key in the X-API-Key header:
                </p>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <code className="text-purple-600">X-API-Key: nva_live_abc123...</code>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 my-6">
                  <h4 className="text-yellow-800 font-semibold mb-2">⚠️ Security Notice</h4>
                  <p className="text-yellow-700 text-sm">
                    Never expose your API keys in client-side code. Use environment variables and keep keys secure.
                  </p>
                </div>

                <h2>Example Request</h2>
                <div className="bg-gray-900 rounded-lg overflow-hidden my-4">
                  <pre className="p-4 text-gray-100 text-sm overflow-x-auto">
                    <code>{codeExamples.auth}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* API Keys */}
            {activeSection === 'api-keys' && (
              <div className="prose prose-blue max-w-none">
                <h1>API Keys</h1>
                <p className="lead">
                  Create and manage API keys for programmatic access to your Nova Stack account.
                </p>

                <h2>Creating an API Key</h2>
                <p>
                  Navigate to <strong>Settings → API Keys</strong> in your dashboard to create a new key.
                </p>

                <h2>Key Format</h2>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <code className="text-purple-600">nva_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx</code>
                </div>

                <h2>Prefix</h2>
                <p>
                  Each key has a unique prefix for identification (e.g., <code>nva_live_</code>, <code>nva_test_</code>).
                </p>

                <h2>SDK Usage</h2>
                <div className="bg-gray-900 rounded-lg overflow-hidden my-4">
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-800">
                    <span className="text-gray-400 text-sm">JavaScript</span>
                    <button
                      onClick={() => copyToClipboard(codeExamples.javascript, 'js')}
                      className="text-gray-400 hover:text-white"
                    >
                      {copiedCode === 'js' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <pre className="p-4 text-gray-100 text-sm overflow-x-auto">
                    <code>{codeExamples.javascript}</code>
                  </pre>
                </div>

                <div className="bg-gray-900 rounded-lg overflow-hidden my-4">
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-800">
                    <span className="text-gray-400 text-sm">Python</span>
                    <button
                      onClick={() => copyToClipboard(codeExamples.python, 'python')}
                      className="text-gray-400 hover:text-white"
                    >
                      {copiedCode === 'python' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <pre className="p-4 text-gray-100 text-sm overflow-x-auto">
                    <code>{codeExamples.python}</code>
                  </pre>
                </div>
              </div>
            )}

            {/* Webhooks */}
            {activeSection === 'webhooks' && (
              <div className="prose prose-blue max-w-none">
                <h1>Webhooks</h1>
                <p className="lead">
                  Receive real-time events when things happen in your Nova Stack account.
                </p>

                <h2>Available Events</h2>
                <div className="bg-gray-100 rounded-lg overflow-hidden my-4">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {[
                        { event: 'message.created', desc: 'A new message is sent' },
                        { event: 'message.updated', desc: 'A message is updated' },
                        { event: 'agent.created', desc: 'A new agent is created' },
                        { event: 'agent.updated', desc: 'An agent is updated' },
                        { event: 'agent.deleted', desc: 'An agent is deleted' },
                        { event: 'conversation.started', desc: 'A new conversation begins' },
                      ].map((item) => (
                        <tr key={item.event}>
                          <td className="px-4 py-2 text-sm font-mono text-purple-600">{item.event}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{item.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h2>Webhook Payload</h2>
                <div className="bg-gray-900 rounded-lg overflow-hidden my-4">
                  <pre className="p-4 text-gray-100 text-sm overflow-x-auto">
                    <code>{codeExamples.webhookPayload}</code>
                  </pre>
                </div>

                <h2>Security</h2>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <p className="text-sm text-gray-700">
                    All webhooks include a signature in the <code>X-Webhook-Signature</code> header.
                    Verify this signature to ensure the request is from Nova Stack.
                  </p>
                </div>
              </div>
            )}

            {/* Rate Limits */}
            {activeSection === 'rate-limits' && (
              <div className="prose prose-blue max-w-none">
                <h1>Rate Limits</h1>
                <p className="lead">
                  To ensure fair usage and platform stability, API requests are rate limited.
                </p>

                <h2>Default Limits</h2>
                <div className="bg-gray-100 rounded-lg overflow-hidden my-4">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Plan</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Requests/min</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Messages/day</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {[
                        { plan: 'Free', requests: '60', messages: '100' },
                        { plan: 'Pro', requests: '300', messages: '10,000' },
                        { plan: 'Enterprise', requests: '1,000', messages: 'Unlimited' },
                      ].map((item) => (
                        <tr key={item.plan}>
                          <td className="px-4 py-2 text-sm font-medium text-gray-900">{item.plan}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{item.requests}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{item.messages}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h2>Rate Limit Headers</h2>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <div className="space-y-2 text-sm">
                    <p><code className="text-purple-600">X-RateLimit-Limit</code> - Maximum requests per minute</p>
                    <p><code className="text-purple-600">X-RateLimit-Remaining</code> - Remaining requests</p>
                    <p><code className="text-purple-600">X-RateLimit-Reset</code> - Unix timestamp when limit resets</p>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 my-6">
                  <h4 className="text-yellow-800 font-semibold mb-2">💡 Pro Tip</h4>
                  <p className="text-yellow-700 text-sm">
                    Implement exponential backoff when you receive 429 (Too Many Requests) responses.
                  </p>
                </div>
              </div>
            )}

            {/* Analytics */}
            {activeSection === 'analytics' && (
              <div className="prose prose-blue max-w-none">
                <h1>Analytics API</h1>
                <p className="lead">
                  Track usage metrics and gain insights into your agent performance.
                </p>

                <h2>Endpoint</h2>
                <div className="bg-gray-100 rounded-lg p-4 my-4">
                  <code className="text-purple-600">GET /api/analytics</code>
                </div>

                <h2>Query Parameters</h2>
                <div className="bg-gray-100 rounded-lg overflow-hidden my-4">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Parameter</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {[
                        { param: 'agentId', type: 'string', desc: 'Filter by agent ID' },
                        { param: 'period', type: 'string', desc: 'day, week, month, or custom' },
                        { param: 'startDate', type: 'date', desc: 'Start date (ISO 8601)' },
                        { param: 'endDate', type: 'date', desc: 'End date (ISO 8601)' },
                      ].map((item) => (
                        <tr key={item.param}>
                          <td className="px-4 py-2 text-sm font-mono text-purple-600">{item.param}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{item.type}</td>
                          <td className="px-4 py-2 text-sm text-gray-600">{item.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h2>Response Example</h2>
                <div className="bg-gray-900 rounded-lg overflow-hidden my-4">
                  <pre className="p-4 text-gray-100 text-sm overflow-x-auto">
                    <code>{`{
  "totalMessages": 15420,
  "averageResponseTime": 1.2,
  "tokenUsage": 2450000,
  "errorRate": 0.02,
  "satisfactionRating": 4.5,
  "topQueries": [
    "How do I reset my password?",
    "What are your pricing plans?",
    "How to integrate with Slack?"
  ]
}`}</code>
                  </pre>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, Bot, Edit2, Activity, DollarSign, Hash, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { agentsApi } from "@/lib/api";
import { Agent, UpdateAgentDto } from "@/lib/types";
import { Spinner } from "@/components/ui/spinner";

// Provider and Model options
const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI" },
  { value: "anthropic", label: "Anthropic" },
  { value: "gemini", label: "Google Gemini" },
  { value: "openrouter", label: "OpenRouter" },
  { value: "custom", label: "Custom Provider" },
];

const MODEL_OPTIONS: Record<string, { value: string; label: string; free?: boolean }[]> = {
  openai: [
    { value: "gpt-4o", label: "GPT-4o" },
    { value: "gpt-4o-mini", label: "GPT-4o Mini" },
    { value: "gpt-4-turbo", label: "GPT-4 Turbo" },
    { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
  ],
  anthropic: [
    { value: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { value: "claude-3-opus-20240229", label: "Claude 3 Opus" },
    { value: "claude-3-haiku-20240307", label: "Claude 3 Haiku" },
  ],
  gemini: [
    { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
    { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
    { value: "gemini-1.0-pro", label: "Gemini 1.0 Pro" },
  ],
  openrouter: [
    { value: "google/gemini-2.0-flash-001", label: "Gemini 2.0 Flash (Free)", free: true },
    { value: "deepseek/deepseek-chat", label: "DeepSeek Chat (Free)", free: true },
    { value: "deepseek/deepseek-coder", label: "DeepSeek Coder (Free)", free: true },
    { value: "qwen/qwen-2.5-72b-instruct", label: "Qwen 2.5 72B (Free)", free: true },
    { value: "mistralai/mistral-7b-instruct", label: "Mistral 7B (Free)", free: true },
    { value: "meta-llama/llama-3.1-8b-instruct", label: "Llama 3.1 8B (Free)", free: true },
    { value: "step-3.5-flash", label: "StepFun: Step 3.5 Flash (Free)", free: true },
    { value: "nvidia/nemotron-3-1-super-4k", label: "NVIDIA: Nemotron 3 Super (Free)", free: true },
    { value: "arcee-ai/trinity-large", label: "Arcee AI: Trinity Large Preview (Free)", free: true },
    { value: "zhipu/glm-4.5-air", label: "Z.ai: GLM 4.5 Air (Free)", free: true },
    { value: "openai/gpt-4o", label: "GPT-4o (OpenRouter)" },
    { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet (OpenRouter)" },
    { value: "google/gemini-pro-1.5", label: "Gemini Pro 1.5 (OpenRouter)" },
  ],
  custom: [
    { value: "custom", label: "Custom Model" },
  ],
};

export default function AgentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const agentId = params.id as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState(true); // Start in view mode

  const [formData, setFormData] = useState<UpdateAgentDto>({
    name: "",
    description: "",
    purpose: "",
    systemPrompt: "",
    provider: "",
    modelId: "",
    config: {
      temperature: 0.7,
      max_tokens: 1000,
    },
  });

  useEffect(() => {
    if (agentId) {
      loadAgent();
    }
  }, [agentId]);

  const loadAgent = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await agentsApi.getById(agentId);
      setAgent(data);

      setFormData({
        name: data.name,
        description: data.description || "",
        purpose: data.purpose || "",
        systemPrompt: data.systemPrompt || "",
        provider: data.provider,
        modelId: data.modelId,
        config: data.config || { temperature: 0.7, max_tokens: 1000 },
      });
    } catch (err: any) {
      console.error("Failed to load agent:", err);
      setError(err.response?.data?.message || "Failed to load agent");
    } finally {
      setLoading(false);
    }
  };

  const handleProviderChange = (provider: string) => {
    setFormData({
      ...formData,
      provider,
      modelId: "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await agentsApi.update(agentId, formData);
      router.push("/dashboard/agents");
    } catch (err: any) {
      console.error("Failed to update agent:", err);
      setError(err.response?.data?.message || "Failed to update agent");
    } finally {
      setSaving(false);
    }
  };

  // Helper function to get provider label
  const getProviderLabel = (provider: string) => {
    return PROVIDER_OPTIONS.find(p => p.value === provider)?.label || provider;
  };

  // Helper function to get model label
  const getModelLabel = (provider: string, modelId: string) => {
    const options = MODEL_OPTIONS[provider];
    return options?.find(m => m.value === modelId)?.label || modelId;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!agent && error) {
    return (
      <div className="text-center py-12">
        <Bot className="h-12 w-12 text-slate-400 mx-auto mb-4" />
        <p className="text-slate-600">Agent not found</p>
        <Link href="/dashboard/agents">
          <Button variant="link" className="mt-4">
            Back to Agents
          </Button>
        </Link>
      </div>
    );
  }

  // VIEW MODE - Show agent details
  if (viewMode) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Link href="/dashboard/agents">
              <Button variant="ghost" size="icon" className="mr-4">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{agent?.name}</h1>
              <p className="text-slate-600">Agent Details</p>
            </div>
          </div>
          <Button onClick={() => setViewMode(false)}>
            <Edit2 className="mr-2 h-4 w-4" />
            Edit Agent
          </Button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Name</span>
                <span className="font-medium text-slate-900">{agent?.name}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Purpose</span>
                <span className="font-medium text-slate-900">{agent?.purpose || '-'}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600">Description</span>
                <span className="font-medium text-slate-900">{agent?.description || '-'}</span>
              </div>
            </CardContent>
          </Card>

          {/* Model Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Model Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600 flex items-center">
                  <Activity className="h-4 w-4 mr-2" />
                  Provider
                </span>
                <span className="font-medium text-slate-900">{getProviderLabel(agent?.provider || '')}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600 flex items-center">
                  <Bot className="h-4 w-4 mr-2" />
                  Model
                </span>
                <span className="font-medium text-slate-900">{getModelLabel(agent?.provider || '', agent?.modelId || '')}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600 flex items-center">
                  <Activity className="h-4 w-4 mr-2" />
                  Status
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  Active
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600 flex items-center">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Cost
                </span>
                <span className="font-medium text-slate-900">Free Tier</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-600 flex items-center">
                  <Hash className="h-4 w-4 mr-2" />
                  Tokens Used
                </span>
                <span className="font-medium text-slate-900">0</span>
              </div>
            </CardContent>
          </Card>

          {/* System Prompt */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>System Prompt</CardTitle>
                <CardDescription className="mt-1">
                  Defines how your AI agent behaves
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setViewMode(false)}>
                <Edit2 className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-50 rounded-lg p-4 text-slate-700 whitespace-pre-wrap">
                {agent?.systemPrompt || 'No system prompt defined'}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // EDIT MODE
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center">
        <Link href="/dashboard/agents">
          <Button variant="ghost" size="icon" className="mr-4">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Agent</h1>
          <p className="text-slate-600">Configure your AI agent</p>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>
                Name and describe your agent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="My AI Agent"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="purpose">Purpose</Label>
                <Input
                  id="purpose"
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="Customer Support"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="A helpful AI assistant"
                />
              </div>
            </CardContent>
          </Card>

          {/* Model Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Model Configuration</CardTitle>
              <CardDescription>
                Select your AI provider and model
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Provider Selection */}
              <div className="space-y-2">
                <Label>Provider *</Label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PROVIDER_OPTIONS.map((provider) => (
                    <button
                      key={provider.value}
                      type="button"
                      onClick={() => handleProviderChange(provider.value)}
                      className={`px-2 py-2 rounded-lg text-xs font-medium transition-colors ${
                        formData.provider === provider.value
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {provider.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Model Selection */}
              <div className="space-y-2">
                <Label>Model *</Label>
                {!formData.provider ? (
                  <p className="text-sm text-slate-500">Select a provider first</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    {MODEL_OPTIONS[formData.provider]?.map((model) => (
                      <button
                        key={model.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, modelId: model.value })}
                        className={`px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                          formData.modelId === model.value
                            ? "bg-blue-600 text-white"
                            : model.free
                              ? "bg-green-50 text-green-700 hover:bg-green-100 border border-green-200"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {model.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Config */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="temperature">Temperature</Label>
                  <Input
                    id="temperature"
                    type="number"
                    min="0"
                    max="2"
                    step="0.1"
                    value={formData.config?.temperature || 0.7}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        config: { ...formData.config, temperature: parseFloat(e.target.value) },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxTokens">Max Tokens</Label>
                  <Input
                    id="maxTokens"
                    type="number"
                    min="1"
                    max="32000"
                    value={formData.config?.max_tokens || 1000}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        config: { ...formData.config, max_tokens: parseInt(e.target.value) },
                      })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* System Prompt */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>System Prompt</CardTitle>
              <CardDescription>
                Define how your AI agent should behave
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Textarea
                  value={formData.systemPrompt}
                  onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
                  placeholder="You are a helpful AI assistant..."
                  rows={8}
                  required
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-4 mt-6">
          <Button type="button" variant="outline" onClick={() => setViewMode(true)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !formData.name || !formData.provider || !formData.modelId}>
            {saving ? <Spinner className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}

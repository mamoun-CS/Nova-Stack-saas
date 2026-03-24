"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Edit, Bot, Loader2, ArrowLeft, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { agentsApi } from "@/lib/api";
import { Agent, CreateAgentDto } from "@/lib/types";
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
    { value: "openai/gpt-4o", label: "GPT-4o (OpenRouter)" },
    { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet (OpenRouter)" },
    { value: "google/gemini-pro-1.5", label: "Gemini Pro 1.5 (OpenRouter)" },
  ],
  custom: [
    { value: "custom", label: "Custom Model" },
  ],
};

const defaultFormData: CreateAgentDto = {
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
};

export default function AgentsPage() {
  const router = useRouter();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formData, setFormData] = useState<CreateAgentDto>(defaultFormData);
  const [error, setError] = useState("");

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      const data = await agentsApi.getAll();
      setAgents(data);
    } catch (err: any) {
      console.error("Failed to load agents:", err);
      setError(err.message);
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
    if (!formData.name || !formData.provider || !formData.modelId || !formData.systemPrompt) {
      return;
    }

    setSaving(true);
    setError("");
    try {
      await agentsApi.create(formData);
      setShowCreateModal(false);
      resetForm();
      loadAgents();
    } catch (err: any) {
      console.error("Failed to create agent:", err);
      setError(err.response?.data?.message || "Failed to create agent");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await agentsApi.delete(id);
      setDeleteConfirmId(null);
      loadAgents();
    } catch (err: any) {
      console.error("Failed to delete agent:", err);
      setError(err.response?.data?.message || "Failed to delete agent");
    }
  };

  const resetForm = () => {
    setFormData(defaultFormData);
    setError("");
  };

  const openEditPage = (id: string) => {
    router.push(`/dashboard/agents/${id}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agents</h1>
          <p className="text-slate-600">Create and manage your AI agents</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create Agent
        </Button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Empty State */}
      {agents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Bot className="h-12 w-12 text-slate-400 mb-4" />
            <p className="text-slate-600 mb-4">No agents yet</p>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create your first agent
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Agents Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents.map((agent) => (
            <Card key={agent.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="truncate">{agent.name}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-slate-400 hover:text-red-600 h-8 w-8"
                    onClick={() => setDeleteConfirmId(agent.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {agent.description || "No description"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Provider:</span>
                    <span className="font-medium capitalize">{agent.provider}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Model:</span>
                    <span className="font-medium text-xs truncate max-w-[150px]">{agent.modelId}</span>
                  </div>
                  {agent.purpose && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Purpose:</span>
                      <span className="font-medium">{agent.purpose}</span>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditPage(agent.id)}>
                  <Edit className="mr-1 h-3 w-3" />
                  Edit
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>Create New Agent</CardTitle>
              <CardDescription>
                Configure your AI agent with the settings below
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Error in modal */}
                {error && (
                  <div className="bg-red-50 text-red-600 px-3 py-2 rounded-md text-sm">
                    {error}
                  </div>
                )}

                {/* Name and Purpose */}
                <div className="grid grid-cols-2 gap-4">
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
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="A helpful AI assistant"
                  />
                </div>

                {/* System Prompt */}
                <div className="space-y-2">
                  <Label htmlFor="systemPrompt">System Prompt *</Label>
                  <Textarea
                    id="systemPrompt"
                    value={formData.systemPrompt}
                    onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
                    placeholder="You are a helpful AI assistant..."
                    rows={4}
                    required
                  />
                </div>

                {/* Provider Selection */}
                <div className="space-y-2">
                  <Label>Provider *</Label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {PROVIDER_OPTIONS.map((provider) => (
                      <button
                        key={provider.value}
                        type="button"
                        onClick={() => handleProviderChange(provider.value)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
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
                    <div className="grid grid-cols-2 gap-2">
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
                      value={formData.config?.temperature ?? 0.7}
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
                      value={formData.config?.max_tokens ?? 1000}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          config: { ...formData.config, max_tokens: parseInt(e.target.value) },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateModal(false);
                      resetForm();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving || !formData.name || !formData.provider || !formData.modelId || !formData.systemPrompt}
                  >
                    {saving && <Spinner className="mr-2 h-4 w-4" />}
                    Create Agent
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Delete Agent</CardTitle>
              <CardDescription>
                Are you sure you want to delete this agent? This action cannot be undone.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDeleteConfirmId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => handleDelete(deleteConfirmId)}>
                Delete
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

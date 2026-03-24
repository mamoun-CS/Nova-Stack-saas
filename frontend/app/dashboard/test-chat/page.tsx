"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Send, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { agentsApi, channelsApi, messagingApi } from "@/lib/api";
import { Agent, Channel, Message } from "@/lib/types";
import { Spinner } from "@/components/ui/spinner";

export default function TestChatPage() {
  // Data states
  const [agents, setAgents] = useState<Agent[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);

  // Selection states
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [selectedChannelId, setSelectedChannelId] = useState<string>("");

  // Chat states
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load data on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError("");

      console.log("[TestChat] Loading agents and channels...");

      // Load all available agents (user's + demo agents)
      const [agentsData, channelsData] = await Promise.all([
        agentsApi.getAllForTest(),
        channelsApi.getAll(),
      ]);

      console.log("[TestChat] Agents loaded:", agentsData.length);
      console.log("[TestChat] Channels loaded:", channelsData.length);

      setAgents(agentsData);
      setChannels(channelsData.filter(c => c.enabled));
    } catch (err: any) {
      console.error("[TestChat] Failed to load data:", err);
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    const message = inputMessage.trim();
    if (!message || !selectedAgentId || !selectedChannelId || sending) return;

    console.log("[TestChat] Sending message:", message);
    console.log("[TestChat] Agent:", selectedAgentId);
    console.log("[TestChat] Channel:", selectedChannelId);

    setSending(true);
    setError("");

    try {
      // Add user message immediately
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        conversationId: "temp",
        role: "user",
        content: message,
        createdAt: new Date().toISOString(),
      };

      setMessages(prev => [...prev, userMessage]);
      setInputMessage("");

      // Send to backend
      const response = await messagingApi.send({
        agentId: selectedAgentId,
        channelId: selectedChannelId,
        text: message,
      });

      console.log("[TestChat] Response received:", response);

      // Add assistant response
      const assistantMessage: Message = {
        id: response.message.id,
        conversationId: response.conversationId,
        role: "assistant",
        content: response.message.content,
        metadata: response.message.metadata,
        createdAt: new Date().toISOString(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error("[TestChat] Send error:", err);
      setError(err.response?.data?.message || err.message || "Failed to send message");

      // Remove the user message on error
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setError("");
  };

  const handleAgentChange = (agentId: string) => {
    console.log("[TestChat] Agent changed to:", agentId);
    setSelectedAgentId(agentId);
    setMessages([]);
    setError("");
  };

  const handleChannelChange = (channelId: string) => {
    console.log("[TestChat] Channel changed to:", channelId);
    setSelectedChannelId(channelId);
    setMessages([]);
    setError("");
  };

  const canSend = selectedAgentId && selectedChannelId && inputMessage.trim() && !sending;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Spinner className="h-8 w-8 mx-auto mb-2" />
          <p className="text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Test Chat</h1>
          <p className="text-slate-600">Test your AI agents</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadInitialData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleClearChat} disabled={messages.length === 0}>
            <Trash2 className="h-4 w-4 mr-2" />
            Clear
          </Button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* No Agents Warning */}
      {agents.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg">
          No agents available. Please create an agent first.
        </div>
      )}

      {/* No Channels Warning */}
      {channels.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg">
          No channels available. Please configure a channel first.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Chat Area */}
        <div className="lg:col-span-3">
          <Card className="h-[600px] flex flex-col">
            <CardHeader className="border-b pb-4">
              <div className="flex items-center justify-between">
                <CardTitle>Chat</CardTitle>
                <div className="flex gap-4 text-sm text-slate-500">
                  {selectedAgentId && (
                    <span>
                      Agent: <strong className="text-slate-700">
                        {agents.find(a => a.id === selectedAgentId)?.name}
                      </strong>
                    </span>
                  )}
                  {selectedChannelId && (
                    <span>
                      Channel: <strong className="text-slate-700">
                        {channels.find(c => c.id === selectedChannelId)?.name}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </CardHeader>

            {/* Messages */}
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500">
                  <p>Select an agent and channel to start chatting</p>
                  <p className="text-sm mt-2">Available agents: {agents.length}</p>
                  <p className="text-sm">Available channels: {channels.length}</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-lg px-4 py-3 ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-100 text-slate-900"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.metadata && (
                        <div
                          className={`text-xs mt-2 ${
                            msg.role === "user" ? "text-blue-200" : "text-slate-500"
                          }`}
                        >
                          {msg.metadata.tokens && `Tokens: ${msg.metadata.tokens}`}
                          {msg.metadata.latency && ` • ${msg.metadata.latency}ms`}
                          {msg.metadata.model && ` • ${msg.metadata.model}`}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </CardContent>

            {/* Input Area */}
            <div className="border-t p-4">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Type your message..."
                  disabled={sending || !selectedAgentId || !selectedChannelId}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  disabled={!canSend}
                >
                  {sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </Card>
        </div>

        {/* Settings Panel */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Agent Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Agent</label>
                <div className="space-y-1">
                  {agents.length === 0 ? (
                    <p className="text-sm text-slate-500">No agents available</p>
                  ) : (
                    agents.map((agent) => (
                      <button
                        key={agent.id}
                        onClick={() => handleAgentChange(agent.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          selectedAgentId === agent.id
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700"
                        }`}
                      >
                        {agent.name}
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Channel Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Channel</label>
                <div className="space-y-1">
                  {channels.length === 0 ? (
                    <p className="text-sm text-slate-500">No channels available</p>
                  ) : (
                    channels.map((channel) => (
                      <button
                        key={channel.id}
                        onClick={() => handleChannelChange(channel.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                          selectedChannelId === channel.id
                            ? "bg-blue-600 text-white"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700"
                        }`}
                      >
                        {channel.name}
                        <span className="text-xs ml-2 opacity-75">({channel.type})</span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Selected Info */}
              {selectedAgentId && selectedChannelId && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-green-600 font-medium">
                    ✓ Ready to chat
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

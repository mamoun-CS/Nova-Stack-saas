"use client";

import { useState, useEffect } from "react";
import { Plus, Settings, Globe, MessageCircle, Phone, Send, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { channelsApi } from "@/lib/api";
import { Channel, ChannelType, CreateChannelDto, ChannelConfig } from "@/lib/types";

const CHANNEL_TYPES: { type: ChannelType; name: string; icon: string; color: string; configFields: { key: string; label: string; placeholder: string }[] }[] = [
  { 
    type: 'website', 
    name: 'Website', 
    icon: 'Globe', 
    color: 'bg-blue-100 text-blue-600',
    configFields: [
      { key: 'widgetId', label: 'Widget ID', placeholder: 'Enter widget ID' },
      { key: 'apiKey', label: 'API Key', placeholder: 'Enter API key' },
    ] 
  },
  { 
    type: 'telegram', 
    name: 'Telegram', 
    icon: 'Send', 
    color: 'bg-sky-100 text-sky-600',
    configFields: [
      { key: 'botToken', label: 'Bot Token', placeholder: 'Enter bot token' },
      { key: 'chatId', label: 'Chat ID', placeholder: 'Enter chat ID' },
    ] 
  },
  { 
    type: 'whatsapp', 
    name: 'WhatsApp', 
    icon: 'Phone', 
    color: 'bg-green-100 text-green-600',
    configFields: [
      { key: 'phoneNumber', label: 'Phone Number', placeholder: 'Enter phone number' },
      { key: 'apiKey', label: 'API Key', placeholder: 'Enter API key' },
    ] 
  },
  { 
    type: 'messenger', 
    name: 'Messenger', 
    icon: 'MessageCircle', 
    color: 'bg-indigo-100 text-indigo-600',
    configFields: [
      { key: 'pageId', label: 'Page ID', placeholder: 'Enter page ID' },
      { key: 'accessToken', label: 'Access Token', placeholder: 'Enter access token' },
    ] 
  },
  { 
    type: 'instagram', 
    name: 'Instagram', 
    icon: 'MessageCircle', 
    color: 'bg-pink-100 text-pink-600',
    configFields: [
      { key: 'username', label: 'Username', placeholder: 'Enter username' },
      { key: 'password', label: 'Password', placeholder: 'Enter password' },
    ] 
  },
  { 
    type: 'twitter', 
    name: 'Twitter', 
    icon: 'Send', 
    color: 'bg-slate-100 text-slate-600',
    configFields: [
      { key: 'apiKey', label: 'API Key', placeholder: 'Enter API key' },
      { key: 'apiSecret', label: 'API Secret', placeholder: 'Enter API secret' },
    ] 
  },
];

const getIcon = (iconName: string) => {
  switch (iconName) {
    case 'Globe': return Globe;
    case 'MessageCircle': return MessageCircle;
    case 'Phone': return Phone;
    case 'Send': return Send;
    default: return Globe;
  }
};

const getChannelInfo = (type: ChannelType) => {
  return CHANNEL_TYPES.find(c => c.type === type);
};

export default function IntegrationsPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [newChannelType, setNewChannelType] = useState<ChannelType>("website");
  const [newChannelName, setNewChannelName] = useState("");
  const [configFields, setConfigFields] = useState<ChannelConfig>({});

  useEffect(() => {
    loadChannels();
  }, []);

  const loadChannels = async () => {
    try {
      const data = await channelsApi.getAll();
      setChannels(data);
    } catch (error) {
      console.error("Failed to load channels:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddChannel = async () => {
    if (!newChannelName) return;
    
    setSaving(true);
    try {
      await channelsApi.create({
        type: newChannelType,
        name: newChannelName,
        config: configFields,
        enabled: true,
      });
      setShowAddModal(false);
      resetForm();
      loadChannels();
    } catch (error) {
      console.error("Failed to create channel:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleChannel = async (channel: Channel) => {
    setTogglingId(channel.id);
    try {
      // Use the toggle endpoint
      await channelsApi.update(channel.id, { enabled: !channel.enabled });
      loadChannels();
    } catch (error) {
      console.error("Failed to update channel:", error);
    } finally {
      setTogglingId(null);
    }
  };

  const handleSaveConfig = async () => {
    if (!selectedChannel) return;
    setSaving(true);
    try {
      await channelsApi.update(selectedChannel.id, {
        config: configFields,
      });
      setShowConfigModal(false);
      setSelectedChannel(null);
      loadChannels();
    } catch (error) {
      console.error("Failed to update channel:", error);
    } finally {
      setSaving(false);
    }
  };

  const openConfigModal = (channel: Channel) => {
    setSelectedChannel(channel);
    setConfigFields(channel.config || {});
    setShowConfigModal(true);
  };

  const resetForm = () => {
    setNewChannelType("website");
    setNewChannelName("");
    setConfigFields({});
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Integrations</h1>
          <p className="text-slate-600">Manage your communication channels</p>
        </div>
        <Button onClick={() => setShowAddModal(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Channel
        </Button>
      </div>

      {channels.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Globe className="h-12 w-12 text-slate-400 mb-4" />
            <p className="text-slate-600 mb-4">No channels yet</p>
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add your first channel
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {channels.map((channel) => {
            const channelInfo = getChannelInfo(channel.type);
            const Icon = getIcon(channelInfo?.icon || 'Globe');
            
            return (
              <Card key={channel.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${channelInfo?.color || 'bg-slate-100 text-slate-600'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{channel.name}</CardTitle>
                      <CardDescription className="capitalize">{channel.type}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium ${channel.enabled ? 'text-green-600' : 'text-slate-500'}`}>
                        {channel.enabled ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleChannel(channel)}
                        disabled={togglingId === channel.id}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          channel.enabled ? 'bg-green-600' : 'bg-slate-200'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            channel.enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => openConfigModal(channel)}
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Channel Modal */}
      <Dialog open={showAddModal} onOpenChange={(open) => {
        setShowAddModal(open);
        if (!open) resetForm();
      }}>
        <DialogContent onClose={() => { setShowAddModal(false); resetForm(); }} className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Channel</DialogTitle>
            <DialogDescription>
              Select a channel type and configure its settings
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Channel Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {CHANNEL_TYPES.map((channelType) => {
                  const Icon = getIcon(channelType.icon);
                  return (
                    <button
                      key={channelType.type}
                      type="button"
                      onClick={() => {
                        setNewChannelType(channelType.type);
                        setConfigFields({});
                      }}
                      className={`flex items-center space-x-2 p-3 rounded-lg border transition-colors ${
                        newChannelType === channelType.type
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-sm">{channelType.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="My Channel"
              />
            </div>
            {getChannelInfo(newChannelType)?.configFields.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label>{field.label}</Label>
                <Input
                  value={(configFields[field.key] as string) || ''}
                  onChange={(e) => setConfigFields({ ...configFields, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddChannel} 
              disabled={saving || !newChannelName}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Channel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Config Modal */}
      <Dialog open={showConfigModal} onOpenChange={(open) => {
        if (!open) {
          setShowConfigModal(false);
          setSelectedChannel(null);
        }
      }}>
        <DialogContent onClose={() => { setShowConfigModal(false); setSelectedChannel(null); }} className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure {selectedChannel?.name}</DialogTitle>
            <DialogDescription>
              Update the configuration for this channel
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedChannel && getChannelInfo(selectedChannel.type)?.configFields.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label>{field.label}</Label>
                <Input
                  value={(configFields[field.key] as string) || ''}
                  onChange={(e) => setConfigFields({ ...configFields, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfigModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveConfig} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

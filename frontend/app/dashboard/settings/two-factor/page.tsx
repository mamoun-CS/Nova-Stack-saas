'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';

interface TwoFactorStatus {
  enabled: boolean;
  secret?: string;
  qrCode?: string;
  backupCodes?: string[];
}

export default function TwoFactorAuthPage() {
  const router = useRouter();
  const [status, setStatus] = useState<TwoFactorStatus>({ enabled: false });
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState<'none' | 'generating' | 'verifying' | 'enabled'>('none');

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/profile', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStatus({ enabled: data.two_factor_enabled || false });
        if (data.two_factor_enabled) {
          setStep('enabled');
        }
      }
    } catch (err) {
      console.error('Failed to check 2FA status:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateSecret = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/auth/2fa/generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStatus({ enabled: false, secret: data.secret, qrCode: data.qrCode });
        setStep('verifying');
      } else {
        setError(data.message || 'Failed to generate secret');
      }
    } catch (err) {
      setError('Failed to generate secret');
    } finally {
      setLoading(false);
    }
  };

  const enableTwoFactor = async () => {
    if (!token) {
      setError('Please enter the code from your authenticator app');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('/api/auth/2fa/enable', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus({ enabled: true, backupCodes: data.backupCodes });
        setStep('enabled');
        setSuccess('Two-factor authentication enabled successfully!');
      } else {
        setError(data.message || 'Failed to enable 2FA');
      }
    } catch (err) {
      setError('Failed to enable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const disableTwoFactor = async () => {
    if (!token) {
      setError('Please enter your password or 2FA code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });
      if (res.ok) {
        setStatus({ enabled: false });
        setStep('none');
        setSuccess('Two-factor authentication disabled');
        setToken('');
      } else {
        const data = await res.json();
        setError(data.message || 'Failed to disable 2FA');
      }
    } catch (err) {
      setError('Failed to disable 2FA');
    } finally {
      setLoading(false);
    }
  };

  const getBackupCodes = async () => {
    setLoading(true);
    try {
      const authToken = localStorage.getItem('token');
      const res = await fetch('/api/auth/2fa/backup-codes', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok) {
        setStatus(prev => ({ ...prev, backupCodes: data.backupCodes }));
      }
    } catch (err) {
      setError('Failed to get backup codes');
    } finally {
      setLoading(false);
    }
  };

  if (loading && step === 'none') {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="py-8">
            <p className="text-center">Loading...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-2xl">
      <Button variant="ghost" onClick={() => router.back()} className="mb-4">
        ← Back to Settings
      </Button>
      
      <Card>
        <CardHeader>
          <CardTitle>Two-Factor Authentication</CardTitle>
          <CardDescription>
            Add an extra layer of security to your account by requiring a verification code in addition to your password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 text-green-600 p-3 rounded-md mb-4 text-sm">
              {success}
            </div>
          )}

          {step === 'none' && !status.enabled && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h3 className="font-medium">Authenticator App</h3>
                  <p className="text-sm text-gray-500">
                    Use an app like Google Authenticator, Authy, or 1Password
                  </p>
                </div>
                <Button onClick={generateSecret} disabled={loading}>
                  Enable
                </Button>
              </div>
            </div>
          )}

          {step === 'verifying' && (
            <div className="space-y-4">
              <div className="text-center mb-4">
                <h3 className="font-medium mb-2">Scan QR Code</h3>
                {status.qrCode && (
                  <img src={status.qrCode} alt="QR Code" className="mx-auto w-48 h-48" />
                )}
                <p className="text-sm text-gray-500 mt-2">
                  Or enter this secret manually: <code className="bg-gray-100 px-1 rounded">{status.secret}</code>
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="token">Verification Code</Label>
                <Input
                  id="token"
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={token}
                  onChange={(e) => setToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                />
              </div>
              
              <div className="flex gap-2">
                <Button onClick={enableTwoFactor} disabled={loading || token.length !== 6}>
                  Verify & Enable
                </Button>
                <Button variant="outline" onClick={() => { setStep('none'); setToken(''); }}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {step === 'enabled' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-green-700 font-medium">Two-factor authentication is enabled</span>
              </div>

              {!status.backupCodes && (
                <Button onClick={getBackupCodes} variant="outline">
                  View Backup Codes
                </Button>
              )}

              {status.backupCodes && (
                <div className="space-y-2">
                  <h3 className="font-medium">Backup Codes</h3>
                  <p className="text-sm text-gray-500">
                    Store these codes in a safe place. You can use them to access your account if you lose your authenticator.
                  </p>
                  <div className="grid grid-cols-2 gap-2 p-4 bg-gray-50 rounded-lg font-mono text-sm">
                    {status.backupCodes.map((code, i) => (
                      <code key={i}>{code}</code>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500">
                    Each code can only be used once.
                  </p>
                </div>
              )}

              <div className="pt-4 border-t">
                <h3 className="font-medium mb-2">Disable Two-Factor Authentication</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Enter your password or current 2FA code to disable.
                </p>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Password or 2FA code"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="max-w-xs"
                  />
                  <Button variant="destructive" onClick={disableTwoFactor} disabled={loading}>
                    Disable
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

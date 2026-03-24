'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PasswordFormProps {
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
  isLoading?: boolean;
}

export function PasswordForm({ onSubmit, isLoading = false }: PasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [successMessage, setSuccessMessage] = useState<string>('');

  const validatePassword = (password: string): string => {
    if (!password) {
      return 'Password is required';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters';
    }
    if (!/(?=.*[a-z])/.test(password)) {
      return 'Password must contain at least one lowercase letter';
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      return 'Password must contain at least one uppercase letter';
    }
    if (!/(?=.*\d)/.test(password)) {
      return 'Password must contain at least one number';
    }
    return '';
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    
    let error = '';
    if (field === 'currentPassword' && !currentPassword) {
      error = 'Current password is required';
    } else if (field === 'newPassword') {
      error = validatePassword(newPassword);
    } else if (field === 'confirmPassword') {
      if (!confirmPassword) {
        error = 'Please confirm your password';
      } else if (newPassword !== confirmPassword) {
        error = 'Passwords do not match';
      }
    }
    
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleChange = (field: string, value: string) => {
    if (field === 'currentPassword') {
      setCurrentPassword(value);
    } else if (field === 'newPassword') {
      setNewPassword(value);
    } else if (field === 'confirmPassword') {
      setConfirmPassword(value);
    }

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');

    // Validate all fields
    const newErrors: Record<string, string> = {};
    let hasErrors = false;

    if (!currentPassword) {
      newErrors.currentPassword = 'Current password is required';
      hasErrors = true;
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      newErrors.newPassword = passwordError;
      hasErrors = true;
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
      hasErrors = true;
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      hasErrors = true;
    }

    setTouched({ currentPassword: true, newPassword: true, confirmPassword: true });
    setErrors(newErrors);

    if (!hasErrors) {
      try {
        await onSubmit(currentPassword, newPassword);
        setSuccessMessage('Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTouched({});
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (error: any) {
        setErrors({ submit: error.response?.data?.message || 'Failed to update password' });
      }
    }
  };

  const getInputClass = (field: string) => {
    return touched[field] && errors[field] ? 'border-red-500' : '';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Success Message */}
      {successMessage && (
        <div className="p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg" role="alert">
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {errors.submit && (
        <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg" role="alert">
          {errors.submit}
        </div>
      )}

      {/* Password Requirements */}
      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4">
        <p className="text-sm text-blue-700 font-medium mb-2">Password requirements:</p>
        <ul className="text-xs text-blue-600 list-disc list-inside">
          <li>At least 8 characters</li>
          <li>One uppercase letter (A-Z)</li>
          <li>One lowercase letter (a-z)</li>
          <li>One number (0-9)</li>
        </ul>
      </div>

      {/* Current Password */}
      <div>
        <Label htmlFor="currentPassword" className="block text-sm font-medium text-gray-900 mb-1">
          Current Password
        </Label>
        <Input
          type="password"
          id="currentPassword"
          value={currentPassword}
          onChange={(e) => handleChange('currentPassword', e.target.value)}
          onBlur={() => handleBlur('currentPassword')}
          placeholder="Enter current password"
          disabled={isLoading}
          className={getInputClass('currentPassword')}
        />
        {touched.currentPassword && errors.currentPassword && (
          <p className="mt-1 text-xs text-red-600">{errors.currentPassword}</p>
        )}
      </div>

      {/* New Password */}
      <div>
        <Label htmlFor="newPassword" className="block text-sm font-medium text-gray-900 mb-1">
          New Password
        </Label>
        <Input
          type="password"
          id="newPassword"
          value={newPassword}
          onChange={(e) => handleChange('newPassword', e.target.value)}
          onBlur={() => handleBlur('newPassword')}
          placeholder="Enter new password"
          disabled={isLoading}
          className={getInputClass('newPassword')}
        />
        {touched.newPassword && errors.newPassword && (
          <p className="mt-1 text-xs text-red-600">{errors.newPassword}</p>
        )}
      </div>

      {/* Confirm New Password */}
      <div>
        <Label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-900 mb-1">
          Confirm New Password
        </Label>
        <Input
          type="password"
          id="confirmPassword"
          value={confirmPassword}
          onChange={(e) => handleChange('confirmPassword', e.target.value)}
          onBlur={() => handleBlur('confirmPassword')}
          placeholder="Confirm new password"
          disabled={isLoading}
          className={getInputClass('confirmPassword')}
        />
        {touched.confirmPassword && errors.confirmPassword && (
          <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end pt-4">
        <Button
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? 'Updating...' : 'Update Password'}
        </Button>
      </div>
    </form>
  );
}

export default PasswordForm;
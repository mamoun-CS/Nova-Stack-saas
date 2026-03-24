'use client';

import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ProfileFormData {
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
}

interface ProfileFormProps {
  initialData: ProfileFormData;
  onSubmit: (data: ProfileFormData) => Promise<void>;
  isLoading?: boolean;
  avatarPreview?: string;
  onAvatarChange?: (url: string) => void;
}

export function ProfileForm({
  initialData,
  onSubmit,
  isLoading = false,
}: ProfileFormProps) {
  const [formData, setFormData] = useState<ProfileFormData>(initialData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [successMessage, setSuccessMessage] = useState<string>('');

  const validateField = useCallback((name: string, value: string) => {
    switch (name) {
      case 'name':
        if (!value || value.trim().length < 2) {
          return 'Name must be at least 2 characters';
        }
        if (value.length > 100) {
          return 'Name must be less than 100 characters';
        }
        break;
      case 'email':
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!value) {
          return 'Email is required';
        }
        if (!emailRegex.test(value)) {
          return 'Please enter a valid email address';
        }
        break;
      case 'phone':
        if (value && !/^[\d\s\-+()]+$/.test(value)) {
          return 'Please enter a valid phone number';
        }
        break;
    }
    return '';
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Real-time validation
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');

    // Validate all fields
    const newErrors: Record<string, string> = {};
    let hasErrors = false;

    ['name', 'email', 'phone'].forEach((field) => {
      const error = validateField(field, formData[field as keyof ProfileFormData]);
      if (error) {
        newErrors[field] = error;
        hasErrors = true;
      }
    });

    setTouched({ name: true, email: true, phone: true });
    setErrors(newErrors);

    if (!hasErrors) {
      try {
        await onSubmit(formData);
        setSuccessMessage('Profile updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (error: any) {
        setErrors({ submit: error.response?.data?.message || 'Failed to update profile' });
      }
    }
  };

  const handleCancel = () => {
    setFormData(initialData);
    setErrors({});
    setTouched({});
  };

  const hasChanges = JSON.stringify(formData) !== JSON.stringify(initialData);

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

      {/* Avatar Section */}
      <div className="flex items-center space-x-6 mb-6">
        <div className="shrink-0">
          {formData.avatarUrl ? (
            <img
              className="h-24 w-24 object-cover rounded-full border-4 border-gray-200"
              src={formData.avatarUrl}
              alt="Profile avatar"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=random`;
              }}
            />
          ) : (
            <div className="h-24 w-24 rounded-full bg-gray-200 flex items-center justify-center text-gray-400 text-3xl">
              {formData.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
          )}
        </div>
        <div>
          <Label htmlFor="avatar" className="mb-2 block text-sm font-medium text-gray-900">
            Profile Picture URL
          </Label>
          <Input
            type="text"
            id="avatar"
            name="avatarUrl"
            value={formData.avatarUrl}
            onChange={handleChange}
            placeholder="https://example.com/avatar.jpg"
            disabled={isLoading}
            className="max-w-md"
          />
          <p className="mt-1 text-xs text-gray-500">Paste an image URL for your profile picture</p>
        </div>
      </div>

      {/* Name Field */}
      <div>
        <Label htmlFor="name" className="block text-sm font-medium text-gray-900 mb-1">
          Full Name
        </Label>
        <Input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Enter your full name"
          disabled={isLoading}
          className={touched.name && errors.name ? 'border-red-500' : ''}
        />
        {touched.name && errors.name && (
          <p className="mt-1 text-xs text-red-600">{errors.name}</p>
        )}
      </div>

      {/* Email Field */}
      <div>
        <Label htmlFor="email" className="block text-sm font-medium text-gray-900 mb-1">
          Email Address
        </Label>
        <Input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Enter your email"
          disabled={isLoading}
          className={touched.email && errors.email ? 'border-red-500' : ''}
        />
        {touched.email && errors.email && (
          <p className="mt-1 text-xs text-red-600">{errors.email}</p>
        )}
      </div>

      {/* Phone Field */}
      <div>
        <Label htmlFor="phone" className="block text-sm font-medium text-gray-900 mb-1">
          Phone Number
        </Label>
        <Input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="Enter your phone number"
          disabled={isLoading}
          className={touched.phone && errors.phone ? 'border-red-500' : ''}
        />
        {touched.phone && errors.phone && (
          <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end space-x-4 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          disabled={isLoading || !hasChanges}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading || !hasChanges}
        >
          {isLoading ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}

export default ProfileForm;
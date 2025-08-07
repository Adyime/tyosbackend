'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, Percent, DollarSign, Users, Clock, Info } from 'lucide-react';

export interface CouponFormData {
  code: string;
  name: string;
  description?: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  minimumAmount?: number;
  maximumDiscount?: number;
  usageLimit?: number;
  userLimit?: number;
  isActive: boolean;
  startsAt?: string;
  expiresAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  minimumAmount?: number;
  maximumDiscount?: number;
  usageLimit?: number;
  usageCount: number;
  userLimit?: number;
  isActive: boolean;
  startsAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    orders: number;
  };
}

interface CouponFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CouponFormData) => Promise<void>;
  coupon?: Coupon;
  loading?: boolean;
}

export default function CouponForm({
  open,
  onClose,
  onSubmit,
  coupon,
  loading = false
}: CouponFormProps) {
  const [formData, setFormData] = useState<CouponFormData>({
    code: '',
    name: '',
    description: '',
    type: 'PERCENTAGE',
    value: 0,
    isActive: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when dialog opens/closes or coupon changes
  useEffect(() => {
    if (open) {
      if (coupon) {
        setFormData({
          code: coupon.code,
          name: coupon.name,
          description: coupon.description,
          type: coupon.type,
          value: coupon.value,
          minimumAmount: coupon.minimumAmount,
          maximumDiscount: coupon.maximumDiscount,
          usageLimit: coupon.usageLimit,
          userLimit: coupon.userLimit,
          isActive: coupon.isActive,
          startsAt: coupon.startsAt ? new Date(coupon.startsAt).toISOString().slice(0, 16) : '',
          expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 16) : '',
        });
      } else {
        setFormData({
          code: '',
          name: '',
          description: '',
          type: 'PERCENTAGE',
          value: 0,
          isActive: true,
        });
      }
      setErrors({});
    }
  }, [open, coupon]);

  const generateCouponCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const length = 8;
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, code: result }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.code.trim()) {
      newErrors.code = 'Coupon code is required';
    } else if (formData.code.length < 3) {
      newErrors.code = 'Code must be at least 3 characters';
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Coupon name is required';
    }

    if (formData.value <= 0) {
      newErrors.value = 'Value must be greater than 0';
    }

    if (formData.type === 'PERCENTAGE' && formData.value > 100) {
      newErrors.value = 'Percentage cannot exceed 100%';
    }

    if (formData.minimumAmount && formData.minimumAmount < 0) {
      newErrors.minimumAmount = 'Minimum amount cannot be negative';
    }

    if (formData.maximumDiscount && formData.maximumDiscount < 0) {
      newErrors.maximumDiscount = 'Maximum discount cannot be negative';
    }

    if (formData.usageLimit && formData.usageLimit < 1) {
      newErrors.usageLimit = 'Usage limit must be at least 1';
    }

    if (formData.userLimit && formData.userLimit < 1) {
      newErrors.userLimit = 'User limit must be at least 1';
    }

    if (formData.startsAt && formData.expiresAt && 
        new Date(formData.startsAt) >= new Date(formData.expiresAt)) {
      newErrors.expiresAt = 'Expiry date must be after start date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      const submitData = {
        ...formData,
        code: formData.code.toUpperCase(),
        startsAt: formData.startsAt || undefined,
        expiresAt: formData.expiresAt || undefined,
      };
      await onSubmit(submitData);
      onClose();
    } catch (error) {
      setErrors(prev => ({ 
        ...prev, 
        submit: error instanceof Error ? error.message : 'An error occurred' 
      }));
    }
  };

  const formatDateForInput = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toISOString().slice(0, 16);
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {coupon ? 'Edit Coupon' : 'Create New Coupon'}
          </DialogTitle>
          <DialogDescription>
            {coupon 
              ? 'Update the coupon information below.' 
              : 'Create a new discount coupon for your customers.'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-medium text-gray-900">Basic Information</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="code">Coupon Code *</Label>
                <div className="flex gap-2">
                  <Input
                    id="code"
                    placeholder="SAVE20"
                    value={formData.code}
                    onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                    className={errors.code ? 'border-red-500' : ''}
                  />
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={generateCouponCode}
                    className="px-3"
                  >
                    Generate
                  </Button>
                </div>
                {errors.code && (
                  <p className="text-red-500 text-sm">{errors.code}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Coupon Name *</Label>
                <Input
                  id="name"
                  placeholder="20% Off Everything"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className={errors.name ? 'border-red-500' : ''}
                />
                {errors.name && (
                  <p className="text-red-500 text-sm">{errors.name}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description"
                placeholder="Save 20% on all products this weekend..."
                className="min-h-[80px]"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
          </div>

          {/* Discount Configuration */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-green-600" />
              <h3 className="text-lg font-medium text-gray-900">Discount Configuration</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Discount Type *</Label>
                <Select 
                  value={formData.type} 
                  onValueChange={(value: 'PERCENTAGE' | 'FIXED') => setFormData(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FIXED">Fixed Amount ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="value">
                  Discount Value * {formData.type === 'PERCENTAGE' ? '(%)' : '($)'}
                </Label>
                <Input
                  id="value"
                  type="number"
                  step={formData.type === 'PERCENTAGE' ? '1' : '0.01'}
                  placeholder={formData.type === 'PERCENTAGE' ? '20' : '5.00'}
                  value={formData.value}
                  onChange={(e) => setFormData(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
                  className={errors.value ? 'border-red-500' : ''}
                />
                {errors.value && (
                  <p className="text-red-500 text-sm">{errors.value}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minimumAmount">Minimum Order Amount ($)</Label>
                <Input
                  id="minimumAmount"
                  type="number"
                  step="0.01"
                  placeholder="50.00"
                  value={formData.minimumAmount || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, minimumAmount: parseFloat(e.target.value) || undefined }))}
                  className={errors.minimumAmount ? 'border-red-500' : ''}
                />
                {errors.minimumAmount && (
                  <p className="text-red-500 text-sm">{errors.minimumAmount}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="maximumDiscount">Maximum Discount ($)</Label>
                <Input
                  id="maximumDiscount"
                  type="number"
                  step="0.01"
                  placeholder="100.00"
                  value={formData.maximumDiscount || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, maximumDiscount: parseFloat(e.target.value) || undefined }))}
                  className={errors.maximumDiscount ? 'border-red-500' : ''}
                />
                <p className="text-xs text-gray-500">
                  Only applies to percentage discounts
                </p>
                {errors.maximumDiscount && (
                  <p className="text-red-500 text-sm">{errors.maximumDiscount}</p>
                )}
              </div>
            </div>
          </div>

          {/* Usage Limits */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-purple-600" />
              <h3 className="text-lg font-medium text-gray-900">Usage Limits</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="usageLimit">Total Usage Limit</Label>
                <Input
                  id="usageLimit"
                  type="number"
                  placeholder="100"
                  value={formData.usageLimit || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, usageLimit: parseInt(e.target.value) || undefined }))}
                  className={errors.usageLimit ? 'border-red-500' : ''}
                />
                <p className="text-xs text-gray-500">
                  Leave empty for unlimited usage
                </p>
                {errors.usageLimit && (
                  <p className="text-red-500 text-sm">{errors.usageLimit}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="userLimit">Usage Per Customer</Label>
                <Input
                  id="userLimit"
                  type="number"
                  placeholder="1"
                  value={formData.userLimit || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, userLimit: parseInt(e.target.value) || undefined }))}
                  className={errors.userLimit ? 'border-red-500' : ''}
                />
                <p className="text-xs text-gray-500">
                  How many times each customer can use this coupon
                </p>
                {errors.userLimit && (
                  <p className="text-red-500 text-sm">{errors.userLimit}</p>
                )}
              </div>
            </div>
          </div>

          {/* Schedule */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-600" />
              <h3 className="text-lg font-medium text-gray-900">Schedule</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startsAt">Start Date & Time</Label>
                <Input
                  id="startsAt"
                  type="datetime-local"
                  value={formData.startsAt || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, startsAt: e.target.value }))}
                />
                <p className="text-xs text-gray-500">
                  Leave empty to start immediately
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiresAt">Expiry Date & Time</Label>
                <Input
                  id="expiresAt"
                  type="datetime-local"
                  value={formData.expiresAt || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, expiresAt: e.target.value }))}
                  className={errors.expiresAt ? 'border-red-500' : ''}
                />
                <p className="text-xs text-gray-500">
                  Leave empty for no expiry
                </p>
                {errors.expiresAt && (
                  <p className="text-red-500 text-sm">{errors.expiresAt}</p>
                )}
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label className="text-base">Active Status</Label>
                <p className="text-xs text-gray-500">
                  Active coupons can be used by customers
                </p>
              </div>
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>
          </div>

          {/* Preview */}
          {formData.code && formData.name && (
            <div className="rounded-lg border-2 border-dashed border-blue-200 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Info className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">Coupon Preview</span>
              </div>
              <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-lg">
                <div>
                  <div className="font-bold text-lg text-gray-900">{formData.code}</div>
                  <div className="text-sm text-gray-600">{formData.name}</div>
                  {formData.description && (
                    <div className="text-xs text-gray-500 mt-1">{formData.description}</div>
                  )}
                </div>
                <Badge className="bg-green-100 text-green-800">
                  {formData.type === 'PERCENTAGE' ? `${formData.value}% OFF` : `$${formData.value} OFF`}
                </Badge>
              </div>
            </div>
          )}

          {errors.submit && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-600 text-sm">{errors.submit}</p>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : coupon ? 'Update Coupon' : 'Create Coupon'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
} 
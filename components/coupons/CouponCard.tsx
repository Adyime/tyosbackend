'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff, 
  Copy,
  Calendar,
  Users,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { Coupon } from './CouponForm';
import DeleteConfirmDialog from '../categories/DeleteConfirmDialog';
import { toast } from 'sonner';

interface CouponCardProps {
  coupon: Coupon;
  onEdit: (coupon: Coupon) => void;
  onDelete: (couponId: string) => Promise<void>;
  onToggleStatus: (couponId: string, currentStatus: boolean) => void;
}

export default function CouponCard({
  coupon,
  onEdit,
  onDelete,
  onToggleStatus
}: CouponCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(coupon.id);
      setShowDeleteDialog(false);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(coupon.code);
    toast.success(`Coupon code "${coupon.code}" copied to clipboard`);
  };

  const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
  const isScheduled = coupon.startsAt && new Date(coupon.startsAt) > new Date();
  const isUsageLimitReached = coupon.usageLimit && coupon.usageCount >= coupon.usageLimit;
  
  const getStatusColor = () => {
    if (!coupon.isActive) return 'bg-gray-100 text-gray-600';
    if (isExpired || isUsageLimitReached) return 'bg-red-100 text-red-600';
    if (isScheduled) return 'bg-yellow-100 text-yellow-600';
    return 'bg-green-100 text-green-600';
  };

  const getStatusText = () => {
    if (!coupon.isActive) return 'Inactive';
    if (isExpired) return 'Expired';
    if (isUsageLimitReached) return 'Limit Reached';
    if (isScheduled) return 'Scheduled';
    return 'Active';
  };

  const getStatusIcon = () => {
    if (!coupon.isActive) return <EyeOff className="h-3 w-3" />;
    if (isExpired || isUsageLimitReached) return <AlertTriangle className="h-3 w-3" />;
    if (isScheduled) return <Clock className="h-3 w-3" />;
    return <CheckCircle className="h-3 w-3" />;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'No limit';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const usagePercentage = coupon.usageLimit 
    ? Math.round(((Number(coupon.usageCount) || 0) / (Number(coupon.usageLimit) || 1)) * 100)
    : 0;

  return (
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 border-b">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <button
                onClick={handleCopyCode}
                className="font-mono text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors flex items-center gap-2"
              >
                {coupon.code}
                <Copy className="h-4 w-4" />
              </button>
              <Badge className={getStatusColor()}>
                {getStatusIcon()}
                {getStatusText()}
              </Badge>
            </div>
            <Badge className="bg-green-500 text-white font-bold">
              {coupon.type === 'PERCENTAGE' ? `${coupon.value}% OFF` : `$${coupon.value} OFF`}
            </Badge>
          </div>
          
          <h3 className="font-semibold text-gray-900 mb-1">{coupon.name}</h3>
          {coupon.description && (
            <p className="text-sm text-gray-600 line-clamp-2">{coupon.description}</p>
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Usage Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-bold text-blue-600 mb-1">
                <TrendingUp className="h-5 w-5" />
                {coupon.usageCount}
              </div>
              <p className="text-xs text-gray-500">Times Used</p>
            </div>
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-bold text-green-600 mb-1">
                <Users className="h-5 w-5" />
                {coupon._count.orders}
              </div>
              <p className="text-xs text-gray-500">Orders</p>
            </div>
          </div>

          {/* Usage Progress */}
          {coupon.usageLimit && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Usage Limit</span>
                <span className="font-medium">{coupon.usageCount} / {coupon.usageLimit}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    usagePercentage >= 100 ? 'bg-red-500' : usagePercentage >= 80 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Restrictions */}
          {(coupon.minimumAmount || coupon.maximumDiscount || coupon.userLimit) && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">Restrictions</h4>
              <div className="space-y-1 text-xs text-gray-600">
                {coupon.minimumAmount && (
                  <div>• Minimum order: ${coupon.minimumAmount}</div>
                )}
                {coupon.maximumDiscount && (
                  <div>• Max discount: ${coupon.maximumDiscount}</div>
                )}
                {coupon.userLimit && (
                  <div>• {coupon.userLimit} use{coupon.userLimit !== 1 ? 's' : ''} per customer</div>
                )}
              </div>
            </div>
          )}

          {/* Schedule */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Schedule
            </h4>
            <div className="space-y-1 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Starts:</span>
                <span className={isScheduled ? 'text-yellow-600 font-medium' : ''}>
                  {formatDate(coupon.startsAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Expires:</span>
                <span className={isExpired ? 'text-red-600 font-medium' : ''}>
                  {formatDate(coupon.expiresAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Creation Date */}
          <div className="pt-2 border-t border-gray-100">
            <div className="flex justify-between text-xs text-gray-500">
              <span>Created: {new Date(coupon.createdAt).toLocaleDateString()}</span>
              <span>Updated: {new Date(coupon.updatedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-gray-50 border-t">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onToggleStatus(coupon.id, coupon.isActive)}
                className="h-8 w-8 p-0"
              >
                {coupon.isActive ? (
                  <Eye className="h-4 w-4 text-green-600" />
                ) : (
                  <EyeOff className="h-4 w-4 text-gray-400" />
                )}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(coupon)}
                className="h-8 w-8 p-0"
              >
                <Edit className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleDeleteClick}
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              className="text-xs"
            >
              <Copy className="h-3 w-3 mr-1" />
              Copy Code
            </Button>
          </div>
        </div>
      </Card>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Coupon"
        itemName={coupon.code}
        loading={isDeleting}
      />
    </>
  );
} 
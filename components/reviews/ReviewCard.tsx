'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Star,
  Trash2,
  Eye,
  EyeOff,
  ThumbsUp,
  User,
  Package,
  Calendar,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Image as ImageIcon,
  MoreVertical
} from 'lucide-react';
import DeleteConfirmDialog from '../categories/DeleteConfirmDialog';

export interface Review {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title?: string;
  comment: string;
  isApproved: boolean;
  isVerified: boolean;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image?: string;
  };
  product: {
    id: string;
    name: string;
    sku: string;
    images: { imageData: string }[];
  };
  images: { 
    id: string;
    imageData: string; 
    altText?: string; 
  }[];
  _count?: {
    images: number;
  };
}

interface ReviewCardProps {
  review: Review;
  onDelete: (reviewId: string) => Promise<void>;
  onToggleApproval: (reviewId: string, currentStatus: boolean) => void;
  onToggleVerification: (reviewId: string, currentStatus: boolean) => void;
}

export default function ReviewCard({
  review,
  onDelete,
  onToggleApproval,
  onToggleVerification
}: ReviewCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(review.id);
      setShowDeleteDialog(false);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
        }`}
      />
    ));
  };

  const getStatusColor = () => {
    if (!review.isApproved) return 'bg-red-100 text-red-800';
    if (review.isVerified) return 'bg-green-100 text-green-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getStatusText = () => {
    if (!review.isApproved) return 'Pending';
    if (review.isVerified) return 'Verified';
    return 'Approved';
  };

  const getStatusIcon = () => {
    if (!review.isApproved) return <XCircle className="h-3 w-3" />;
    if (review.isVerified) return <ShieldCheck className="h-3 w-3" />;
    return <CheckCircle className="h-3 w-3" />;
  };

  return (
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-orange-50 to-yellow-50 border-b">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {renderStars(review.rating)}
                <span className="text-sm font-medium text-gray-700 ml-1">
                  ({review.rating}/5)
                </span>
              </div>
              <Badge className={getStatusColor()}>
                {getStatusIcon()}
                {getStatusText()}
              </Badge>
            </div>
            <div className="flex items-center gap-1 text-sm text-gray-500">
              <ThumbsUp className="h-4 w-4" />
              <span>{review.helpfulCount}</span>
            </div>
          </div>
          
          {review.title && (
            <h3 className="font-semibold text-gray-900 mb-1">{review.title}</h3>
          )}
          <div className="text-sm text-gray-600">
            <Calendar className="h-4 w-4 inline mr-1" />
            {formatDate(review.createdAt)}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* User Info */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
              {review.user.image ? (
                <img 
                  src={review.user.image} 
                  alt={review.user.name}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <User className="h-5 w-5 text-gray-400" />
              )}
            </div>
            <div className="flex-1">
              <div className="font-medium text-gray-900">{review.user.name}</div>
              <div className="text-sm text-gray-600">{review.user.email}</div>
            </div>
          </div>

          {/* Product Info */}
          <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg">
            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center">
              {review.product.images.length > 0 ? (
                <img 
                  src={review.product.images[0].imageData} 
                  alt={review.product.name}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <Package className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <div className="flex-1">
              <div className="font-medium text-gray-900 text-sm">
                {review.product.name}
              </div>
              <div className="text-xs text-gray-500">
                SKU: {review.product.sku}
              </div>
            </div>
          </div>

          {/* Review Comment */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-700">Review</h4>
            <p className="text-gray-900 leading-relaxed">{review.comment}</p>
          </div>

          {/* Review Images */}
          {review.images.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1">
                <ImageIcon className="h-4 w-4" />
                Photos ({review.images.length})
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {review.images.slice(0, 3).map((image) => (
                  <div key={image.id} className="relative">
                    <img 
                      src={image.imageData} 
                      alt={image.altText || 'Review image'}
                      className="w-full h-20 object-cover rounded-lg border"
                    />
                  </div>
                ))}
                {review.images.length > 3 && (
                  <div className="w-full h-20 bg-gray-100 rounded-lg border flex items-center justify-center">
                    <span className="text-sm text-gray-500">
                      +{review.images.length - 3} more
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-4 bg-gray-50 border-t">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={review.isApproved ? "outline" : "default"}
                onClick={() => onToggleApproval(review.id, review.isApproved)}
                className="text-xs"
              >
                {review.isApproved ? (
                  <>
                    <EyeOff className="h-3 w-3 mr-1" />
                    Unapprove
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3 mr-1" />
                    Approve
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant={review.isVerified ? "outline" : "secondary"}
                onClick={() => onToggleVerification(review.id, review.isVerified)}
                className="text-xs"
              >
                {review.isVerified ? (
                  <>
                    <XCircle className="h-3 w-3 mr-1" />
                    Unverify
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3 w-3 mr-1" />
                    Verify
                  </>
                )}
              </Button>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={handleDeleteClick}
              className="text-xs text-red-600 hover:text-red-700"
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Delete
            </Button>
          </div>
        </div>
      </Card>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Review"
        itemName={`review by ${review.user.name}`}
        loading={isDeleting}
      />
    </>
  );
} 
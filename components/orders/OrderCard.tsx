'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Eye,
  Package,
  User,
  Calendar,
  DollarSign,
  MapPin,
  Truck,
  CreditCard,
  FileText,
  ExternalLink,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  subtotal: number;
  taxAmount: number;
  shippingCost: number;
  discountAmount: number;
  total: number;
  currency: string;
  couponCode?: string;
  shippingName: string;
  shippingEmail: string;
  shippingPhone?: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingCountry: string;
  shippingZip: string;
  billingName?: string;
  billingEmail?: string;
  billingPhone?: string;
  billingAddress?: string;
  billingCity?: string;
  billingState?: string;
  billingCountry?: string;
  billingZip?: string;
  paymentMethod?: string;
  paymentId?: string;
  shippingMethod?: string;
  trackingNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  items: OrderItem[];
  coupon?: {
    id: string;
    code: string;
    name: string;
  };
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  price: number;
  total: number;
  product: {
    id: string;
    name: string;
    sku: string;
    images: { imageData: string }[];
  };
}

interface OrderCardProps {
  order: Order;
  onViewDetails: (order: Order) => void;
  onUpdateStatus: (orderId: string, newStatus: Order['status']) => void;
  onAddTracking: (orderId: string, trackingNumber: string) => void;
}

export default function OrderCard({
  order,
  onViewDetails,
  onUpdateStatus,
  onAddTracking
}: OrderCardProps) {
  const [showTrackingInput, setShowTrackingInput] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || '');

  const getStatusColor = (status: Order['status']) => {
    // Ensure status is a valid string
    const validStatus = status || 'PENDING';
    
    switch (validStatus) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'PROCESSING':
        return 'bg-blue-100 text-blue-800';
      case 'SHIPPED':
        return 'bg-purple-100 text-purple-800';
      case 'DELIVERED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'REFUNDED':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: Order['status']) => {
    // Ensure status is a valid string
    const validStatus = status || 'PENDING';
    
    switch (validStatus) {
      case 'PENDING':
        return <Clock className="h-3 w-3" />;
      case 'PROCESSING':
        return <RefreshCw className="h-3 w-3" />;
      case 'SHIPPED':
        return <Truck className="h-3 w-3" />;
      case 'DELIVERED':
        return <CheckCircle className="h-3 w-3" />;
      case 'CANCELLED':
        return <XCircle className="h-3 w-3" />;
      case 'REFUNDED':
        return <AlertTriangle className="h-3 w-3" />;
      default:
        return <AlertTriangle className="h-3 w-3" />;
    }
  };

  const getNextStatus = (currentStatus: Order['status']): Order['status'] | null => {
    // Ensure status is a valid string
    const validStatus = currentStatus || 'PENDING';
    
    switch (validStatus) {
      case 'PENDING':
        return 'PROCESSING';
      case 'PROCESSING':
        return 'SHIPPED';
      case 'SHIPPED':
        return 'DELIVERED';
      default:
        return null;
    }
  };

  const handleStatusUpdate = (newStatus: Order['status']) => {
    onUpdateStatus(order.id, newStatus);
  };

  const handleTrackingSubmit = () => {
    if (trackingNumber.trim()) {
      onAddTracking(order.id, trackingNumber.trim());
      setShowTrackingInput(false);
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

  const totalItems = order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const nextStatus = getNextStatus(order.status);

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-blue-50 to-slate-50 border-b">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <h3 className="font-mono text-lg font-bold text-gray-900">
              {order.orderNumber}
            </h3>
            <Badge className={getStatusColor(order.status)}>
              {getStatusIcon(order.status)}
              {order.status}
            </Badge>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">
              ₹{(Number(order.total) || 0).toFixed(2)}
            </div>
            <div className="text-sm text-gray-500">
              {order.currency}
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(order.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Package className="h-4 w-4" />
              <span>{totalItems} item{totalItems !== 1 ? 's' : ''}</span>
            </div>
          </div>
          {order.trackingNumber && (
            <div className="flex items-center gap-1 text-blue-600">
              <Truck className="h-4 w-4" />
              <span className="font-mono">{order.trackingNumber}</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Customer Info */}
        <div className="flex items-start gap-3">
          <User className="h-5 w-5 text-gray-400 mt-1" />
          <div className="flex-1">
            <div className="font-medium text-gray-900">{order.shippingName}</div>
            <div className="text-sm text-gray-600">{order.shippingEmail}</div>
            {order.user && (
              <div className="text-xs text-blue-600 mt-1">
                Registered User
              </div>
            )}
          </div>
        </div>

        {/* Shipping Address */}
        <div className="flex items-start gap-3">
          <MapPin className="h-5 w-5 text-gray-400 mt-1" />
          <div className="flex-1">
            <div className="text-sm text-gray-900">
              {order.shippingAddress}
            </div>
            <div className="text-sm text-gray-600">
              {order.shippingCity}, {order.shippingState} {order.shippingZip}
            </div>
            <div className="text-sm text-gray-600">
              {order.shippingCountry}
            </div>
          </div>
        </div>

        {/* Payment Info */}
        {order.paymentMethod && (
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-gray-400" />
            <div className="text-sm text-gray-900">
              {order.paymentMethod}
              {order.paymentId && (
                <span className="text-gray-500 ml-2">
                  (ID: {order.paymentId.slice(-8)})
                </span>
              )}
            </div>
          </div>
        )}

        {/* Order Items Preview */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1">
            <Package className="h-4 w-4" />
            Items ({totalItems})
          </h4>
          <div className="space-y-2">
            {order.items.slice(0, 3).map((item) => (
              <div key={item.id} className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
                  {item.product.images.length > 0 ? (
                    <img 
                      src={item.product.images[0].imageData} 
                      alt={item.product.name}
                      className="w-full h-full object-cover rounded"
                    />
                  ) : (
                    <Package className="h-4 w-4 text-gray-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900 truncate">
                    {item.product.name}
                  </div>
                  <div className="text-gray-500 text-xs">
                    SKU: {item.product.sku}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">₹{(Number(item.total) || 0).toFixed(2)}</div>
                  <div className="text-xs text-gray-500">Qty: {item.quantity}</div>
                </div>
              </div>
            ))}
            {order.items.length > 3 && (
              <div className="text-xs text-gray-500 text-center py-2">
                +{order.items.length - 3} more items
              </div>
            )}
          </div>
        </div>

        {/* Price Breakdown */}
        <div className="space-y-1 text-sm border-t pt-3">
          <div className="flex justify-between">
            <span className="text-gray-600">Subtotal:</span>
            <span>₹{(Number(order.subtotal) || 0).toFixed(2)}</span>
          </div>
          {(Number(order.discountAmount) || 0) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>
                Discount {order.couponCode && `(${order.couponCode})`}:
              </span>
              <span>-₹{(Number(order.discountAmount) || 0).toFixed(2)}</span>
            </div>
          )}
          {(Number(order.taxAmount) || 0) > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Tax:</span>
              <span>₹{(Number(order.taxAmount) || 0).toFixed(2)}</span>
            </div>
          )}
          {(Number(order.shippingCost) || 0) > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-600">Shipping:</span>
              <span>₹{(Number(order.shippingCost) || 0).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg border-t pt-1">
            <span>Total:</span>
            <span>₹{(Number(order.total) || 0).toFixed(2)}</span>
          </div>
        </div>

        {/* Notes */}
        {order.notes && (
          <div className="flex items-start gap-3 bg-gray-50 p-3 rounded-md">
            <FileText className="h-4 w-4 text-gray-400 mt-0.5" />
            <div className="text-sm text-gray-700">
              <div className="font-medium mb-1">Notes:</div>
              <div>{order.notes}</div>
            </div>
          </div>
        )}

        {/* Tracking Number Input */}
        {showTrackingInput && (
          <div className="space-y-2 border-t pt-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Enter tracking number..."
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button size="sm" onClick={handleTrackingSubmit}>
                Save
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setShowTrackingInput(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 bg-gray-50 border-t">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {nextStatus && (
              <Button
                size="sm"
                onClick={() => handleStatusUpdate(nextStatus)}
                className="text-xs"
              >
                Mark as {nextStatus}
              </Button>
            )}
            
            {order.status !== 'CANCELLED' && order.status !== 'REFUNDED' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleStatusUpdate('CANCELLED')}
                className="text-xs text-red-600 hover:text-red-700"
              >
                Cancel
              </Button>
            )}

            {!order.trackingNumber && order.status === 'SHIPPED' && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowTrackingInput(true)}
                className="text-xs"
              >
                <Truck className="h-3 w-3 mr-1" />
                Add Tracking
              </Button>
            )}
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewDetails(order)}
            className="text-xs"
          >
            <Eye className="h-3 w-3 mr-1" />
            View Details
          </Button>
        </div>
      </div>
    </Card>
  );
} 
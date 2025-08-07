'use client';

import React from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Package,
  User,
  MapPin,
  CreditCard,
  FileText,
  Calendar,
  Truck,
  Copy,
  ExternalLink,
  Mail,
  Phone
} from 'lucide-react';
import { Order } from './OrderCard';
import { toast } from 'sonner';

interface OrderDetailsModalProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
}

export default function OrderDetailsModal({
  open,
  onClose,
  order
}: OrderDetailsModalProps) {
  if (!order) return null;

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const totalItems = order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-3">
                <span>Order Details</span>
                <Badge className={getStatusColor(order.status)}>
                  {order.status}
                </Badge>
              </DialogTitle>
              <DialogDescription className="mt-2">
                Order placed on {formatDate(order.createdAt)}
              </DialogDescription>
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
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Number */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h3 className="font-medium text-gray-900">Order Number</h3>
              <p className="font-mono text-lg font-bold text-blue-600">
                {order.orderNumber}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(order.orderNumber, 'Order number')}
            >
              <Copy className="h-4 w-4 mr-2" />
              Copy
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <User className="h-5 w-5" />
                Customer Information
              </h3>
              
              <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                <div>
                  <label className="text-sm font-medium text-gray-700">Name</label>
                  <p className="text-gray-900">{order.shippingName}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-700">Email</label>
                  <div className="flex items-center gap-2">
                    <p className="text-gray-900">{order.shippingEmail}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(`mailto:${order.shippingEmail}`)}
                    >
                      <Mail className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                {order.shippingPhone && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Phone</label>
                    <div className="flex items-center gap-2">
                      <p className="text-gray-900">{order.shippingPhone}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(`tel:${order.shippingPhone}`)}
                      >
                        <Phone className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
                
                {order.user && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Account</label>
                    <p className="text-blue-600">Registered Customer</p>
                  </div>
                )}
              </div>
            </div>

            {/* Shipping Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Shipping Information
              </h3>
              
              <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                <div>
                  <label className="text-sm font-medium text-gray-700">Address</label>
                  <div className="text-gray-900">
                    <p>{order.shippingAddress}</p>
                    <p>{order.shippingCity}, {order.shippingState} {order.shippingZip}</p>
                    <p>{order.shippingCountry}</p>
                  </div>
                </div>
                
                {order.shippingMethod && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Method</label>
                    <p className="text-gray-900">{order.shippingMethod}</p>
                  </div>
                )}
                
                {order.trackingNumber && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Tracking Number</label>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-gray-900">{order.trackingNumber}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(order.trackingNumber!, 'Tracking number')}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Payment Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {order.paymentMethod && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="text-sm font-medium text-gray-700">Payment Method</label>
                  <p className="text-gray-900">{order.paymentMethod}</p>
                  {order.paymentId && (
                    <p className="text-sm text-gray-500 mt-1">
                      Payment ID: {order.paymentId}
                    </p>
                  )}
                </div>
              )}

              {/* Billing Address */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <label className="text-sm font-medium text-gray-700">Billing Address</label>
                <div className="text-gray-900 text-sm">
                  <p>{order.billingName || order.shippingName}</p>
                  <p>{order.billingAddress || order.shippingAddress}</p>
                  <p>
                    {order.billingCity || order.shippingCity}, {order.billingState || order.shippingState} {order.billingZip || order.shippingZip}
                  </p>
                  <p>{order.billingCountry || order.shippingCountry}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Items ({totalItems} items)
            </h3>
            
            <div className="bg-gray-50 rounded-lg overflow-hidden">
              <div className="divide-y divide-gray-200">
                {order.items.map((item) => (
                  <div key={item.id} className="p-4 flex items-center gap-4">
                    <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center">
                      {item.product.images.length > 0 ? (
                        <img 
                          src={item.product.images[0].imageData} 
                          alt={item.product.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <Package className="h-8 w-8 text-gray-400" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{item.product.name}</h4>
                      <p className="text-sm text-gray-600">SKU: {item.product.sku}</p>
                      <p className="text-sm text-gray-600">Price: ₹{(Number(item.price) || 0).toFixed(2)} each</p>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-lg font-bold text-gray-900">
                        ₹{(Number(item.total) || 0).toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-600">
                        Qty: {item.quantity}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Order Summary</h3>
            
            <div className="bg-gray-50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium">₹{(Number(order.subtotal) || 0).toFixed(2)}</span>
              </div>
              
              {(Number(order.discountAmount) || 0) > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>
                    Discount {order.couponCode && `(${order.couponCode})`}:
                  </span>
                  <span className="font-medium">-₹{(Number(order.discountAmount) || 0).toFixed(2)}</span>
                </div>
              )}
              
              {(Number(order.taxAmount) || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax:</span>
                  <span className="font-medium">₹{(Number(order.taxAmount) || 0).toFixed(2)}</span>
                </div>
              )}
              
              {(Number(order.shippingCost) || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping:</span>
                  <span className="font-medium">₹{(Number(order.shippingCost) || 0).toFixed(2)}</span>
                </div>
              )}
              
              <div className="border-t border-gray-200 pt-2">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>₹{(Number(order.total) || 0).toFixed(2)} {order.currency}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          {order.notes && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Order Notes
              </h3>
              
              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                <p className="text-gray-900">{order.notes}</p>
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Order Timeline
            </h3>
            
            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <div>
                  <p className="font-medium text-gray-900">Order Created</p>
                  <p className="text-sm text-gray-600">{formatDate(order.createdAt)}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div>
                  <p className="font-medium text-gray-900">Last Updated</p>
                  <p className="text-sm text-gray-600">{formatDate(order.updatedAt)}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${
                  order.status === 'DELIVERED' ? 'bg-green-500' : 'bg-gray-300'
                }`}></div>
                <div>
                  <p className="font-medium text-gray-900">Current Status</p>
                  <p className="text-sm text-gray-600">{order.status}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 
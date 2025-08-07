'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Bell,
  Mail,
  ShoppingCart,
  Heart,
  Package,
  Users,
  TrendingDown,
  CheckCircle,
  Clock,
  Settings,
  Save,
  AlertTriangle,
  Info,
  Smartphone,
  Monitor
} from 'lucide-react';

type NotificationConfig = {
  id: string;
  cartAbandonmentEmail: boolean;
  cartAbandonmentDelay: number; // minutes
  wishlistEmail: boolean;
  wishlistDelay: number; // minutes
  lowStockEmail: boolean;
  orderConfirmationEmail: boolean;
  newUserEmail: boolean;
  reviewSubmissionEmail: boolean;
  weeklyReportsEmail: boolean;
  monthlyReportsEmail: boolean;
  createdAt: string;
  updatedAt: string;
};

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<NotificationConfig | null>(null);

  useEffect(() => {
    fetchNotificationConfig();
  }, []);

  const fetchNotificationConfig = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/notifications/config');
      if (!response.ok) {
        throw new Error('Failed to fetch notification config');
      }
      const data = await response.json();
      setConfig(data);
    } catch (error) {
      console.error('Failed to fetch notification config:', error);
      toast.error('Failed to load notification settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;
    
    try {
      setSaving(true);
      
      const response = await fetch('/api/admin/notifications/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save settings');
      }

      const updatedConfig = await response.json();
      setConfig(updatedConfig);
      
      toast.success('Notification settings saved successfully');
    } catch (error) {
      console.error('Failed to save notification settings:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateConfig = (field: keyof NotificationConfig, value: boolean | number) => {
    if (!config) return;
    setConfig(prev => prev ? ({
      ...prev,
      [field]: value
    }) : null);
  };

  const formatDelayText = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} minute${minutes === 1 ? '' : 's'}`;
    } else if (minutes < 1440) {
      const hours = Math.floor(minutes / 60);
      return `${hours} hour${hours === 1 ? '' : 's'}`;
    } else {
      const days = Math.floor(minutes / 1440);
      return `${days} day${days === 1 ? '' : 's'}`;
    }
  };

  const delayOptions = [
    { value: 15, label: '15 minutes' },
    { value: 30, label: '30 minutes' },
    { value: 60, label: '1 hour' },
    { value: 120, label: '2 hours' },
    { value: 240, label: '4 hours' },
    { value: 480, label: '8 hours' },
    { value: 720, label: '12 hours' },
    { value: 1440, label: '24 hours' },
    { value: 2880, label: '48 hours' },
    { value: 4320, label: '3 days' },
    { value: 10080, label: '1 week' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Failed to Load Settings</h2>
          <p className="text-gray-600 mb-4">Unable to load notification configuration</p>
          <Button onClick={fetchNotificationConfig}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notification Settings</h1>
          <p className="text-gray-600 mt-2">Configure email notifications and timing for customer interactions</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="flex items-center gap-2">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>

      {/* Customer Engagement Notifications */}
      <Card className="p-6">
        <div className="flex items-center mb-6">
          <ShoppingCart className="h-6 w-6 text-blue-500 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Customer Engagement</h2>
            <p className="text-gray-600 text-sm">Automated emails to recover abandoned carts and wishlists</p>
          </div>
        </div>

        <div className="space-y-6">
          {/* Cart Abandonment */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <ShoppingCart className="h-5 w-5 text-orange-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Cart Abandonment Emails</h3>
                  <p className="text-sm text-gray-600">Send emails to customers who leave items in their cart</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.cartAbandonmentEmail}
                  onChange={(e) => updateConfig('cartAbandonmentEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
            
            {config.cartAbandonmentEmail && (
              <div>
                <Label htmlFor="cartDelay" className="text-sm font-medium text-gray-700">
                  Send after: {formatDelayText(config.cartAbandonmentDelay)}
                </Label>
                <select
                  id="cartDelay"
                  value={config.cartAbandonmentDelay}
                  onChange={(e) => updateConfig('cartAbandonmentDelay', parseInt(e.target.value))}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  {delayOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Wishlist Reminders */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Heart className="h-5 w-5 text-red-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Wishlist Reminder Emails</h3>
                  <p className="text-sm text-gray-600">Remind customers about items in their wishlist</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.wishlistEmail}
                  onChange={(e) => updateConfig('wishlistEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
            
            {config.wishlistEmail && (
              <div>
                <Label htmlFor="wishlistDelay" className="text-sm font-medium text-gray-700">
                  Send after: {formatDelayText(config.wishlistDelay)}
                </Label>
                <select
                  id="wishlistDelay"
                  value={config.wishlistDelay}
                  onChange={(e) => updateConfig('wishlistDelay', parseInt(e.target.value))}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  {delayOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Order & Inventory Notifications */}
      <Card className="p-6">
        <div className="flex items-center mb-6">
          <Package className="h-6 w-6 text-green-500 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Orders & Inventory</h2>
            <p className="text-gray-600 text-sm">Notifications for order confirmations and inventory alerts</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Order Confirmation */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Order Confirmations</h3>
                  <p className="text-sm text-gray-600">Send confirmation emails to customers</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.orderConfirmationEmail}
                  onChange={(e) => updateConfig('orderConfirmationEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <TrendingDown className="h-5 w-5 text-orange-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Low Stock Alerts</h3>
                  <p className="text-sm text-gray-600">Get notified when inventory is low</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.lowStockEmail}
                  onChange={(e) => updateConfig('lowStockEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* User & Review Notifications */}
      <Card className="p-6">
        <div className="flex items-center mb-6">
          <Users className="h-6 w-6 text-purple-500 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">User Activity</h2>
            <p className="text-gray-600 text-sm">Notifications for new users and review submissions</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* New User Registration */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Users className="h-5 w-5 text-blue-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">New User Registration</h3>
                  <p className="text-sm text-gray-600">Get notified of new user signups</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.newUserEmail}
                  onChange={(e) => updateConfig('newUserEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          {/* Review Submissions */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-yellow-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Review Submissions</h3>
                  <p className="text-sm text-gray-600">Get notified of new product reviews</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.reviewSubmissionEmail}
                  onChange={(e) => updateConfig('reviewSubmissionEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* Reports & Analytics */}
      <Card className="p-6">
        <div className="flex items-center mb-6">
          <Monitor className="h-6 w-6 text-indigo-500 mr-3" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Reports & Analytics</h2>
            <p className="text-gray-600 text-sm">Automated reports delivered to your inbox</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Weekly Reports */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-green-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Weekly Reports</h3>
                  <p className="text-sm text-gray-600">Sales and performance summary every Monday</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.weeklyReportsEmail}
                  onChange={(e) => updateConfig('weeklyReportsEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>

          {/* Monthly Reports */}
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-blue-500 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Monthly Reports</h3>
                  <p className="text-sm text-gray-600">Comprehensive monthly analytics report</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.monthlyReportsEmail}
                  onChange={(e) => updateConfig('monthlyReportsEmail', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>
      </Card>

      {/* Settings Info */}
      <Card className="p-6">
        <div className="flex items-center mb-4">
          <Info className="h-5 w-5 text-blue-500 mr-2" />
          <h3 className="text-lg font-medium text-gray-900">Important Notes</h3>
        </div>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex items-start">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
            <p>Cart abandonment emails are sent only once per cart session to avoid spam.</p>
          </div>
          <div className="flex items-start">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
            <p>Wishlist reminders are sent a maximum of twice per month per user.</p>
          </div>
          <div className="flex items-start">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
            <p>Users can unsubscribe from marketing emails at any time using the link in the email footer.</p>
          </div>
          <div className="flex items-start">
            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
            <p>Order confirmation emails are transactional and cannot be disabled for customer orders.</p>
          </div>
        </div>
        
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center">
            <AlertTriangle className="h-4 w-4 text-blue-600 mr-2" />
            <span className="text-sm font-medium text-blue-800">
              Last updated: {new Date(config.updatedAt).toLocaleString()}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
} 
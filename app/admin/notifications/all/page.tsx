'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  ShoppingCart, 
  Package, 
  Users, 
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Eye,
  Trash2,
  Filter,
  ArrowLeft
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  priority: 'high' | 'medium' | 'low';
  isRead: boolean;
  actionUrl?: string;
  targetId?: string;
  createdAt: string;
  readAt?: string;
};

type NotificationData = {
  notifications: Notification[];
  totalCount: number;
  totalUnread: number; // Changed from unreadCount to totalUnread for consistency
  hasUnread: boolean;
  currentPage: number;
  totalPages: number;
};

export default function AllNotificationsPage() {
  const [notificationData, setNotificationData] = useState<NotificationData>({
    notifications: [],
    totalCount: 0,
    totalUnread: 0, // Changed from unreadCount to totalUnread
    hasUnread: false,
    currentPage: 1,
    totalPages: 1
  });
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [loading, setLoading] = useState(true);
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);
  
  const router = useRouter();

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const fetchNotifications = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(filter === 'unread' && { unreadOnly: 'true' })
      });

      const response = await fetch(`/api/admin/notifications?${params}`);
      if (response.ok) {
        const data = await response.json();
        
        if (filter === 'read') {
          // Filter for read notifications only
          data.notifications = data.notifications.filter((n: Notification) => n.isRead);
        }
        
        setNotificationData(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      toast.error('Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationIds: string[]) => {
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          notificationIds,
          markAsRead: true 
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        setNotificationData(prev => ({
          ...prev,
          notifications: prev.notifications.map(notif => 
            notificationIds.includes(notif.id)
              ? { ...notif, isRead: true, readAt: new Date().toISOString() }
              : notif
          ),
          totalUnread: result.totalUnread || 0,
          hasUnread: result.hasUnread || false
        }));
        
        setSelectedNotifications([]);
        toast.success(`${notificationIds.length} notification(s) marked as read`);
      }
    } catch (error) {
      console.error('Failed to mark notifications as read:', error);
      toast.error('Failed to mark notifications as read');
    }
  };

  const markAsUnread = async (notificationIds: string[]) => {
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          notificationIds,
          markAsRead: false 
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        setNotificationData(prev => ({
          ...prev,
          notifications: prev.notifications.map(notif => 
            notificationIds.includes(notif.id)
              ? { ...notif, isRead: false, readAt: undefined }
              : notif
          ),
          totalUnread: result.totalUnread || 0,
          hasUnread: result.hasUnread || false
        }));
        
        setSelectedNotifications([]);
        toast.success(`${notificationIds.length} notification(s) marked as unread`);
      }
    } catch (error) {
      console.error('Failed to mark notifications as unread:', error);
      toast.error('Failed to mark notifications as unread');
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read if not already read
    if (!notification.isRead) {
      await markAsRead([notification.id]);
    }

    // Navigate to the appropriate page
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    } else {
      // Fallback navigation
      switch (notification.type) {
        case 'orders':
          router.push('/admin/orders');
          break;
        case 'inventory':
          router.push('/admin/products');
          break;
        case 'users':
          router.push('/admin/users');
          break;
        case 'reviews':
          router.push('/admin/reviews');
          break;
        default:
          router.push('/admin');
      }
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'orders': return ShoppingCart;
      case 'inventory': return Package;
      case 'users': return Users;
      case 'reviews': return MessageSquare;
      default: return Bell;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) return `${diffInWeeks}w ago`;
    
    return date.toLocaleDateString();
  };

  const toggleSelection = (notificationId: string) => {
    setSelectedNotifications(prev => 
      prev.includes(notificationId)
        ? prev.filter(id => id !== notificationId)
        : [...prev, notificationId]
    );
  };

  const selectAll = () => {
    const allIds = notificationData.notifications.map(n => n.id);
    setSelectedNotifications(allIds);
  };

  const clearSelection = () => {
    setSelectedNotifications([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">All Notifications</h1>
            <p className="text-sm text-gray-600">
              {notificationData.totalCount} total, {notificationData.totalUnread} unread
            </p>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                filter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                filter === 'unread' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Unread ({notificationData.totalUnread})
            </button>
            <button
              onClick={() => setFilter('read')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                filter === 'read' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Read
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedNotifications.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">
              {selectedNotifications.length} notification(s) selected
            </span>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAsRead(selectedNotifications)}
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Mark as Read
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAsUnread(selectedNotifications)}
              >
                <Eye className="h-4 w-4 mr-1" />
                Mark as Unread
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearSelection}
              >
                Clear Selection
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Select All Option */}
      {notificationData.notifications.length > 0 && (
        <div className="flex items-center justify-between">
          <button
            onClick={selectedNotifications.length === notificationData.notifications.length ? clearSelection : selectAll}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            {selectedNotifications.length === notificationData.notifications.length ? 'Deselect All' : 'Select All'}
          </button>
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : notificationData.notifications.length === 0 ? (
          <Card className="p-12 text-center">
            <Bell className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
            <p className="text-gray-600">
              {filter === 'unread' ? 'No unread notifications' : 
               filter === 'read' ? 'No read notifications' : 'No notifications yet'}
            </p>
          </Card>
        ) : (
          notificationData.notifications.map((notification) => {
            const Icon = getNotificationIcon(notification.type);
            const isSelected = selectedNotifications.includes(notification.id);
            
            return (
              <Card
                key={notification.id}
                className={`transition-all hover:shadow-md ${
                  notification.isRead ? 'bg-gray-50/50' : 'bg-white border-l-4 border-l-blue-500'
                } ${isSelected ? 'ring-2 ring-blue-500' : ''}`}
              >
                <div className="p-4">
                  <div className="flex items-start space-x-4">
                    {/* Selection Checkbox */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelection(notification.id)}
                      className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />

                    {/* Icon */}
                    <div className={`p-2 rounded-full ${
                      notification.priority === 'high' ? 'bg-red-100 text-red-600' :
                      notification.priority === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                      'bg-blue-100 text-blue-600'
                    }`}>
                      <Icon className="h-5 w-5" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h3 className={`text-sm font-medium ${
                              notification.isRead ? 'text-gray-600' : 'text-gray-900'
                            }`}>
                              {notification.title}
                            </h3>
                            <Badge variant={getPriorityColor(notification.priority)}>
                              {notification.priority}
                            </Badge>
                            {notification.priority === 'high' && (
                              <AlertTriangle className="h-4 w-4 text-red-500" />
                            )}
                          </div>
                          <p className={`text-sm mt-1 ${
                            notification.isRead ? 'text-gray-500' : 'text-gray-600'
                          }`}>
                            {notification.message}
                          </p>
                          <div className="flex items-center space-x-4 mt-2">
                            <span className="text-xs text-gray-500">
                              {formatTimeAgo(notification.createdAt)}
                            </span>
                            {notification.readAt && (
                              <span className="text-xs text-green-600">
                                Read {formatTimeAgo(notification.readAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center space-x-2 ml-4">
                          {!notification.isRead ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead([notification.id])}
                              title="Mark as read"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsUnread([notification.id])}
                              title="Mark as unread"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleNotificationClick(notification)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            View
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {notificationData.totalPages > 1 && (
        <div className="flex items-center justify-center space-x-2">
          <Button
            variant="outline"
            onClick={() => fetchNotifications(notificationData.currentPage - 1)}
            disabled={notificationData.currentPage === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {notificationData.currentPage} of {notificationData.totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => fetchNotifications(notificationData.currentPage + 1)}
            disabled={notificationData.currentPage === notificationData.totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
} 
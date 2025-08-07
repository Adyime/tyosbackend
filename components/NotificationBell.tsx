'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  ShoppingCart, 
  Package, 
  Users, 
  MessageSquare,
  Clock,
  AlertTriangle,
  CheckCircle,
  Eye,
  X,
  RefreshCw
} from 'lucide-react';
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
  totalUnread: number;
  hasUnread: boolean;
};

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<NotificationData>({
    notifications: [],
    totalUnread: 0,
    hasUnread: false
  });
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Force refresh from server with cleanup - useful for ensuring accurate state
  const forceRefresh = async () => {
    try {
      setLoading(true);
      // First call cleanup to remove duplicates
      await fetch('/api/admin/notifications?cleanup=true');
      // Then fetch fresh notifications
      await fetchNotifications();
    } catch (error) {
      console.error('Failed to force refresh notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add a periodic refresh to ensure counts stay accurate
  useEffect(() => {
    // Initial cleanup and fetch
    const initializeNotifications = async () => {
      try {
        // First cleanup duplicates
        await fetch('/api/admin/notifications?cleanup=true');
        // Then fetch notifications
        await fetchNotifications();
      } catch (error) {
        console.error('Failed to initialize notifications:', error);
        // Fallback to regular fetch
        fetchNotifications();
      }
    };

    initializeNotifications();
    
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    
    // Add a shorter interval for ensuring count accuracy after user actions
    const countCheckInterval = setInterval(() => {
      // Only refresh if the dropdown is closed to avoid disrupting user interaction
      if (!isOpen) {
        fetchNotifications();
      }
    }, 5000); // Check every 5 seconds when dropdown is closed
    
    return () => {
      clearInterval(interval);
      clearInterval(countCheckInterval);
    };
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/notifications/unread');
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      // Optimistically update UI first
      setNotifications(prev => {
        const updatedNotifications = prev.notifications.map(notif => 
          notif.id === notificationId 
            ? { ...notif, isRead: true, readAt: new Date().toISOString() }
            : notif
        );
        
        const currentUnreadCount = prev.notifications.filter(n => !n.isRead).length;
        const newTotalUnread = Math.max(0, currentUnreadCount - 1);
        
        return {
          notifications: updatedNotifications,
          totalUnread: newTotalUnread,
          hasUnread: newTotalUnread > 0
        };
      });

      const response = await fetch(`/api/admin/notifications/${notificationId}/read`, {
        method: 'PATCH'
      });

      if (response.ok) {
        const result = await response.json();
        
        // Update with server response data to ensure accuracy
        setNotifications(prev => {
          const updatedNotifications = prev.notifications.map(notif => 
            notif.id === notificationId 
              ? { ...notif, isRead: true, readAt: new Date().toISOString() }
              : notif
          );
          
          return {
            notifications: updatedNotifications,
            totalUnread: result.totalUnread || 0,
            hasUnread: result.hasUnread || false
          };
        });

        // Refresh notifications from server after a delay to ensure consistency
        setTimeout(() => {
          fetchNotifications();
        }, 1000);
      } else {
        // If request failed, revert optimistic update
        setTimeout(() => {
          fetchNotifications();
        }, 100);
        toast.error('Failed to mark notification as read');
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      toast.error('Failed to mark notification as read');
      // Revert optimistic update on error
      setTimeout(() => {
        fetchNotifications();
      }, 100);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadIds = notifications.notifications
        .filter(n => !n.isRead)
        .map(n => n.id);
      
      if (unreadIds.length === 0) return;

      // Immediately hide the dropdown and update the badge
      setIsOpen(false);

      // Optimistically update UI first - this should immediately clear the badge
      setNotifications(prev => ({
        notifications: prev.notifications.map(notif => ({
          ...notif,
          isRead: true,
          readAt: new Date().toISOString()
        })),
        totalUnread: 0,
        hasUnread: false
      }));

      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          notificationIds: unreadIds,
          markAsRead: true 
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        // Ensure the state is properly updated with server data
        setNotifications(prev => ({
          notifications: prev.notifications.map(notif => ({
            ...notif,
            isRead: true,
            readAt: new Date().toISOString()
          })),
          totalUnread: 0, // Force to 0 since we marked all as read
          hasUnread: false
        }));
        
        toast.success('All notifications marked as read');

        // Refresh notifications from server after a longer delay to ensure database is updated
        setTimeout(() => {
          fetchNotifications();
        }, 1500);
      } else {
        // If request failed, revert optimistic update
        setTimeout(() => {
          fetchNotifications();
        }, 100);
        toast.error('Failed to mark all notifications as read');
      }
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      toast.error('Failed to mark all notifications as read');
      // Revert optimistic update on error
      setTimeout(() => {
        fetchNotifications();
      }, 100);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Close dropdown immediately
    setIsOpen(false);
    
    // Mark as read if not already read
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }

    // Navigate to the appropriate page based on notification type
    if (notification.actionUrl) {
      router.push(notification.actionUrl);
    } else {
      // Fallback navigation logic based on type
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

  const getPriorityColor = (priority: string, isRead: boolean = false) => {
    const opacity = isRead ? 'opacity-60' : '';
    switch (priority) {
      case 'high': return `text-red-600 bg-red-50 border-red-200 ${opacity}`;
      case 'medium': return `text-yellow-600 bg-yellow-50 border-yellow-200 ${opacity}`;
      case 'low': return `text-blue-600 bg-blue-50 border-blue-200 ${opacity}`;
      default: return `text-gray-600 bg-gray-50 border-gray-200 ${opacity}`;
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
    return `${diffInDays}d ago`;
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative -m-2.5 p-2.5 text-gray-400 hover:text-gray-500 transition-colors"
      >
        <span className="sr-only">View notifications</span>
        <Bell className="h-6 w-6" />
        {notifications.hasUnread && notifications.totalUnread > 0 && (
          <>
            <span className="absolute top-0 right-0 block h-2 w-2 rounded-full bg-red-400 ring-2 ring-white animate-pulse">
              <span className="sr-only">{notifications.totalUnread} unread notifications</span>
            </span>
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-xs font-medium flex items-center justify-center">
              {notifications.totalUnread > 9 ? '9+' : notifications.totalUnread}
            </span>
          </>
        )}
      </button>

      {/* Notification Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-md shadow-lg border border-gray-200 z-50 max-h-96 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
              <div className="flex items-center space-x-2">
                {loading && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                )}
                {notifications.totalUnread > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center"
                  >
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Mark all read
                  </button>
                )}
                <button
                  onClick={forceRefresh}
                  className="text-xs text-gray-600 hover:text-gray-800 font-medium flex items-center"
                  title="Refresh notifications"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>
            </div>
            {notifications.totalUnread > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                {notifications.totalUnread} unread notification{notifications.totalUnread > 1 ? 's' : ''}
              </p>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.notifications.length === 0 ? (
              <div className="p-6 text-center">
                <Bell className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No new notifications</p>
                <p className="text-xs text-gray-400 mt-1">We&apos;ll notify you when something needs attention</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.notifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);
                  const priorityColor = getPriorityColor(notification.priority, notification.isRead);
                  
                  return (
                    <div
                      key={notification.id}
                      className={`relative p-4 hover:bg-gray-50 transition-colors group ${
                        notification.isRead ? 'bg-gray-50/50' : 'bg-white'
                      }`}
                    >
                      <button
                        onClick={() => handleNotificationClick(notification)}
                        className="w-full text-left"
                      >
                        <div className="flex items-start space-x-3">
                          <div className={`p-2 rounded-full ${priorityColor}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className={`text-sm font-medium truncate ${
                                notification.isRead ? 'text-gray-600' : 'text-gray-900'
                              }`}>
                                {notification.title}
                              </p>
                              <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                                {formatTimeAgo(notification.createdAt)}
                              </span>
                            </div>
                            <p className={`text-sm mt-1 line-clamp-2 ${
                              notification.isRead ? 'text-gray-500' : 'text-gray-600'
                            }`}>
                              {notification.message}
                            </p>
                            {notification.priority === 'high' && !notification.isRead && (
                              <div className="flex items-center mt-2">
                                <AlertTriangle className="h-3 w-3 text-red-500 mr-1" />
                                <span className="text-xs text-red-600 font-medium">Urgent</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </button>
                      
                      {/* Read indicator */}
                      {!notification.isRead && (
                        <div className="absolute top-4 right-4">
                          <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                        </div>
                      )}
                      
                      {/* Mark as read button */}
                      {!notification.isRead && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id);
                          }}
                          className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Mark as read"
                        >
                          <Eye className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {notifications.notifications.length > 0 && (
            <div className="border-t border-gray-100 p-3">
              <button 
                onClick={() => {
                  setIsOpen(false);
                  router.push('/admin/notifications/all');
                }}
                className="w-full text-center text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                View all notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
} 
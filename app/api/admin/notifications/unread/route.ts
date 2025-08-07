import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/notifications/unread - Get unread notifications and create new ones if needed
export async function GET(request: NextRequest) {
  try {
    // Get counts of various types of urgent notifications
    const [
      pendingOrders,
      lowStockProducts,
      newUsers,
      pendingReviews
    ] = await Promise.all([
      // Pending orders
      prisma.order.count({
        where: { status: 'PENDING' }
      }),
      
      // Low stock products
      prisma.product.count({
        where: { 
          isActive: true,
          stock: { lte: prisma.product.fields.lowStock }
        }
      }),
      
      // New users (registered in last 24 hours)
      prisma.user.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          role: { not: 'admin' }
        }
      }),
      
      // Pending reviews
      prisma.review.count({
        where: { isApproved: false }
      })
    ]);

    const now = new Date();
    const newNotifications = [];

    // Create notifications for urgent items if they don't exist
    if (pendingOrders > 0) {
      const existingNotification = await prisma.notification.findFirst({
        where: { 
          type: 'orders',
          targetId: 'pending-orders',
          isRead: false
        }
      });

      if (!existingNotification) {
        newNotifications.push({
          type: 'orders',
          title: 'Pending Orders',
          message: `${pendingOrders} order${pendingOrders > 1 ? 's' : ''} awaiting processing`,
          priority: 'high',
          actionUrl: '/admin/orders?status=PENDING',
          targetId: 'pending-orders'
        });
      }
    } else {
      // If no pending orders, remove the notification
      await prisma.notification.deleteMany({
        where: {
          type: 'orders',
          targetId: 'pending-orders',
          isRead: false
        }
      });
    }

    if (lowStockProducts > 0) {
      const existingNotification = await prisma.notification.findFirst({
        where: { 
          type: 'inventory',
          targetId: 'low-stock',
          isRead: false
        }
      });

      if (!existingNotification) {
        newNotifications.push({
          type: 'inventory',
          title: 'Low Stock Alert',
          message: `${lowStockProducts} product${lowStockProducts > 1 ? 's' : ''} running low on stock`,
          priority: 'medium',
          actionUrl: '/admin/products?filterStatus=low-stock',
          targetId: 'low-stock'
        });
      }
    } else {
      // If no low stock products, remove the notification
      await prisma.notification.deleteMany({
        where: {
          type: 'inventory',
          targetId: 'low-stock',
          isRead: false
        }
      });
    }

    if (newUsers > 0) {
      const existingNotification = await prisma.notification.findFirst({
        where: { 
          type: 'users',
          targetId: 'new-users-24h',
          isRead: false
        }
      });

      if (!existingNotification) {
        newNotifications.push({
          type: 'users',
          title: 'New User Registrations',
          message: `${newUsers} new user${newUsers > 1 ? 's' : ''} registered recently`,
          priority: 'low',
          actionUrl: '/admin/users',
          targetId: 'new-users-24h'
        });
      }
    } else {
      // If no new users, remove the notification
      await prisma.notification.deleteMany({
        where: {
          type: 'users',
          targetId: 'new-users-24h',
          isRead: false
        }
      });
    }

    if (pendingReviews > 0) {
      const existingNotification = await prisma.notification.findFirst({
        where: { 
          type: 'reviews',
          targetId: 'pending-reviews',
          isRead: false
        }
      });

      if (!existingNotification) {
        newNotifications.push({
          type: 'reviews',
          title: 'Reviews Pending Approval',
          message: `${pendingReviews} review${pendingReviews > 1 ? 's' : ''} awaiting approval`,
          priority: 'medium',
          actionUrl: '/admin/reviews?filterApproval=pending',
          targetId: 'pending-reviews'
        });
      }
    } else {
      // If no pending reviews, remove the notification
      await prisma.notification.deleteMany({
        where: {
          type: 'reviews',
          targetId: 'pending-reviews',
          isRead: false
        }
      });
    }

    // Create new notifications in bulk
    if (newNotifications.length > 0) {
      await prisma.notification.createMany({
        data: newNotifications
      });
    }

    // Fetch all unread notifications (including newly created ones)
    const unreadNotifications = await prisma.notification.findMany({
      where: { isRead: false },
      orderBy: [
        { priority: 'desc' }, // High priority first
        { createdAt: 'desc' }
      ],
      take: 10 // Limit to 10 most recent
    });

    const totalUnread = await prisma.notification.count({
      where: { isRead: false }
    });

    return NextResponse.json({
      notifications: unreadNotifications,
      totalUnread,
      hasUnread: totalUnread > 0
    });

  } catch (error) {
    console.error('Failed to fetch unread notifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
} 
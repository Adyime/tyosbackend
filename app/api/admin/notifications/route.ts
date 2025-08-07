import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Helper function to clean up duplicate automatic notifications
async function cleanupDuplicateNotifications() {
  try {
    // Remove duplicate notifications for the same type/targetId combination
    // Keep only the most recent one for each type
    const duplicateTypes = ['orders', 'inventory', 'users', 'reviews'];
    
    for (const type of duplicateTypes) {
      // Get all notifications of this type that are unread
      const notifications = await prisma.notification.findMany({
        where: { 
          type: type,
          isRead: false
        },
        orderBy: { createdAt: 'desc' }
      });
      
      // Group by targetId and keep only the most recent
      const grouped = notifications.reduce((acc, notif) => {
        const key = notif.targetId || 'default';
        if (!acc[key] || acc[key].createdAt < notif.createdAt) {
          acc[key] = notif;
        }
        return acc;
      }, {} as Record<string, typeof notifications[0]>);
      
      // Get IDs to keep
      const idsToKeep = Object.values(grouped).map(n => n.id);
      
      // Delete all others
      if (notifications.length > idsToKeep.length) {
        await prisma.notification.deleteMany({
          where: {
            type: type,
            isRead: false,
            id: { notIn: idsToKeep }
          }
        });
      }
    }
  } catch (error) {
    console.error('Failed to cleanup duplicate notifications:', error);
  }
}

// GET /api/admin/notifications - Get all notifications with read status
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const page = parseInt(url.searchParams.get('page') || '1');
    const skip = (page - 1) * limit;
    const cleanup = url.searchParams.get('cleanup') === 'true';

    // Run cleanup if requested
    if (cleanup) {
      await cleanupDuplicateNotifications();
    }

    // Build where clause
    const where = unreadOnly ? { isRead: false } : {};

    // Fetch notifications
    const notifications = await prisma.notification.findMany({
      where,
      orderBy: [
        { isRead: 'asc' }, // Unread first
        { createdAt: 'desc' } // Then by newest
      ],
      take: limit,
      skip
    });

    // Get total count for pagination
    const totalCount = await prisma.notification.count({ where });
    const totalUnread = await prisma.notification.count({ 
      where: { isRead: false } 
    });

    return NextResponse.json({
      notifications,
      totalCount,
      totalUnread, // Changed from unreadCount to totalUnread for consistency
      hasUnread: totalUnread > 0,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit)
    });

  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

// POST /api/admin/notifications - Create a new notification
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, title, message, priority = 'medium', targetId, actionUrl } = body;

    if (!type || !title || !message) {
      return NextResponse.json(
        { error: 'Type, title, and message are required' },
        { status: 400 }
      );
    }

    const notification = await prisma.notification.create({
      data: {
        type,
        title,
        message,
        priority,
        targetId,
        actionUrl
      }
    });

    return NextResponse.json(notification);

  } catch (error) {
    console.error('Failed to create notification:', error);
    return NextResponse.json(
      { error: 'Failed to create notification' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/notifications - Mark notifications as read
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { notificationIds, markAsRead = true } = body;

    if (!notificationIds || !Array.isArray(notificationIds)) {
      return NextResponse.json(
        { error: 'Notification IDs array is required' },
        { status: 400 }
      );
    }

    const updateData = markAsRead 
      ? { isRead: true, readAt: new Date() }
      : { isRead: false, readAt: null };

    // Use a transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Update the notifications
      const updateResult = await tx.notification.updateMany({
        where: {
          id: { in: notificationIds }
        },
        data: updateData
      });

      // Get updated counts after the operation
      const totalUnread = await tx.notification.count({
        where: { isRead: false }
      });

      return {
        updateResult,
        totalUnread
      };
    });

    return NextResponse.json({ 
      success: true, 
      message: `${result.updateResult.count} notification(s) marked as ${markAsRead ? 'read' : 'unread'}`,
      totalUnread: result.totalUnread,
      hasUnread: result.totalUnread > 0,
      updatedCount: result.updateResult.count
    });

  } catch (error) {
    console.error('Failed to update notifications:', error);
    return NextResponse.json(
      { error: 'Failed to update notifications' },
      { status: 500 }
    );
  }
} 
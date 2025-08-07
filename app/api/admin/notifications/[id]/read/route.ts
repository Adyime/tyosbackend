import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PATCH /api/admin/notifications/[id]/read - Mark a specific notification as read
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const notificationId = params.id;

    // Use a transaction to ensure atomicity
    const result = await prisma.$transaction(async (tx) => {
      // Check if notification exists
      const notification = await tx.notification.findUnique({
        where: { id: notificationId }
      });

      if (!notification) {
        throw new Error('Notification not found');
      }

      // If already read, just return current counts
      if (notification.isRead) {
        const totalUnread = await tx.notification.count({
          where: { isRead: false }
        });

        return {
          notification,
          totalUnread,
          alreadyRead: true
        };
      }

      // Mark as read
      const updatedNotification = await tx.notification.update({
        where: { id: notificationId },
        data: {
          isRead: true,
          readAt: new Date()
        }
      });

      // Get updated counts after marking as read
      const totalUnread = await tx.notification.count({
        where: { isRead: false }
      });

      return {
        notification: updatedNotification,
        totalUnread,
        alreadyRead: false
      };
    });

    if (result.notification === null) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      notification: result.notification,
      totalUnread: result.totalUnread,
      hasUnread: result.totalUnread > 0,
      alreadyRead: result.alreadyRead
    });

  } catch (error) {
    console.error('Failed to mark notification as read:', error);
    return NextResponse.json(
      { error: 'Failed to mark notification as read' },
      { status: 500 }
    );
  }
} 
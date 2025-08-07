import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/notifications/config - Get notification configuration
export async function GET(request: NextRequest) {
  try {
    let config = await prisma.notificationConfig.findFirst();
    
    // Create default config if none exists
    if (!config) {
      config = await prisma.notificationConfig.create({
        data: {}
      });
    }

    return NextResponse.json(config);
  } catch (error) {
    console.error('Notifications config GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notification configuration' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/notifications/config - Update notification configuration
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      cartAbandonmentEmail,
      cartAbandonmentDelay,
      wishlistEmail,
      wishlistDelay,
      lowStockEmail,
      orderConfirmationEmail,
      newUserEmail,
      reviewSubmissionEmail,
      weeklyReportsEmail,
      monthlyReportsEmail
    } = body;

    // Validation
    if (cartAbandonmentDelay !== undefined && (cartAbandonmentDelay < 0 || cartAbandonmentDelay > 10080)) {
      return NextResponse.json(
        { error: 'Cart abandonment delay must be between 0 and 10080 minutes (1 week)' },
        { status: 400 }
      );
    }

    if (wishlistDelay !== undefined && (wishlistDelay < 0 || wishlistDelay > 43200)) {
      return NextResponse.json(
        { error: 'Wishlist delay must be between 0 and 43200 minutes (30 days)' },
        { status: 400 }
      );
    }

    // Check if config exists
    let config = await prisma.notificationConfig.findFirst();
    
    if (!config) {
      // Create new config
      config = await prisma.notificationConfig.create({
        data: {
          cartAbandonmentEmail: cartAbandonmentEmail !== undefined ? cartAbandonmentEmail : true,
          cartAbandonmentDelay: cartAbandonmentDelay !== undefined ? cartAbandonmentDelay : 60,
          wishlistEmail: wishlistEmail !== undefined ? wishlistEmail : true,
          wishlistDelay: wishlistDelay !== undefined ? wishlistDelay : 1440,
          lowStockEmail: lowStockEmail !== undefined ? lowStockEmail : true,
          orderConfirmationEmail: orderConfirmationEmail !== undefined ? orderConfirmationEmail : true,
          newUserEmail: newUserEmail !== undefined ? newUserEmail : true,
          reviewSubmissionEmail: reviewSubmissionEmail !== undefined ? reviewSubmissionEmail : false,
          weeklyReportsEmail: weeklyReportsEmail !== undefined ? weeklyReportsEmail : true,
          monthlyReportsEmail: monthlyReportsEmail !== undefined ? monthlyReportsEmail : true
        }
      });
    } else {
      // Update existing config
      config = await prisma.notificationConfig.update({
        where: { id: config.id },
        data: {
          ...(cartAbandonmentEmail !== undefined && { cartAbandonmentEmail }),
          ...(cartAbandonmentDelay !== undefined && { cartAbandonmentDelay }),
          ...(wishlistEmail !== undefined && { wishlistEmail }),
          ...(wishlistDelay !== undefined && { wishlistDelay }),
          ...(lowStockEmail !== undefined && { lowStockEmail }),
          ...(orderConfirmationEmail !== undefined && { orderConfirmationEmail }),
          ...(newUserEmail !== undefined && { newUserEmail }),
          ...(reviewSubmissionEmail !== undefined && { reviewSubmissionEmail }),
          ...(weeklyReportsEmail !== undefined && { weeklyReportsEmail }),
          ...(monthlyReportsEmail !== undefined && { monthlyReportsEmail })
        }
      });
    }

    return NextResponse.json(config);
  } catch (error) {
    console.error('Notifications config PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update notification configuration' },
      { status: 500 }
    );
  }
} 
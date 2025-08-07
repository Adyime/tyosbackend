import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CouponType } from '@prisma/client';

// GET /api/admin/coupons/[id] - Get single coupon
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: params.id },
      include: {
        _count: { select: { orders: true } }
      }
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'Coupon not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(coupon);
  } catch (error) {
    console.error('Coupon GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch coupon' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/coupons/[id] - Update coupon
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const {
      code,
      name,
      description,
      type,
      value,
      minimumAmount,
      maximumDiscount,
      usageLimit,
      userLimit,
      isActive,
      startsAt,
      expiresAt
    } = body;

    // Validation
    if (!code || !name || !type || !value) {
      return NextResponse.json(
        { error: 'Code, name, type, and value are required' },
        { status: 400 }
      );
    }

    if (!Object.values(CouponType).includes(type)) {
      return NextResponse.json(
        { error: 'Invalid coupon type' },
        { status: 400 }
      );
    }

    if (value <= 0) {
      return NextResponse.json(
        { error: 'Value must be greater than 0' },
        { status: 400 }
      );
    }

    if (type === 'PERCENTAGE' && value > 100) {
      return NextResponse.json(
        { error: 'Percentage value cannot exceed 100' },
        { status: 400 }
      );
    }

    // Check if coupon exists
    const existingCoupon = await prisma.coupon.findUnique({
      where: { id: params.id }
    });

    if (!existingCoupon) {
      return NextResponse.json(
        { error: 'Coupon not found' },
        { status: 404 }
      );
    }

    // Check if code already exists (for different coupon)
    if (code.toUpperCase() !== existingCoupon.code) {
      const codeExists = await prisma.coupon.findFirst({
        where: { 
          code: code.toUpperCase(),
          id: { not: params.id }
        }
      });

      if (codeExists) {
        return NextResponse.json(
          { error: 'Coupon code already exists' },
          { status: 400 }
        );
      }
    }

    // Validate dates
    const startDate = startsAt ? new Date(startsAt) : null;
    const endDate = expiresAt ? new Date(expiresAt) : null;

    if (startDate && endDate && startDate >= endDate) {
      return NextResponse.json(
        { error: 'Start date must be before expiry date' },
        { status: 400 }
      );
    }

    const updatedCoupon = await prisma.coupon.update({
      where: { id: params.id },
      data: {
        code: code.toUpperCase(),
        name,
        description: description || null,
        type,
        value: parseFloat(value),
        minimumAmount: minimumAmount ? parseFloat(minimumAmount) : null,
        maximumDiscount: maximumDiscount ? parseFloat(maximumDiscount) : null,
        usageLimit: usageLimit ? parseInt(usageLimit) : null,
        userLimit: userLimit ? parseInt(userLimit) : null,
        isActive: isActive !== false,
        startsAt: startDate,
        expiresAt: endDate
      },
      include: {
        _count: { select: { orders: true } }
      }
    });

    return NextResponse.json(updatedCoupon);
  } catch (error) {
    console.error('Coupon PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update coupon' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/coupons/[id] - Delete coupon
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if coupon exists and get order count
    const coupon = await prisma.coupon.findUnique({
      where: { id: params.id },
      include: {
        _count: { select: { orders: true } }
      }
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'Coupon not found' },
        { status: 404 }
      );
    }

    // Check if coupon has been used in orders
    if (coupon._count.orders > 0) {
      return NextResponse.json(
        { error: 'Cannot delete coupon that has been used in orders. Consider deactivating it instead.' },
        { status: 400 }
      );
    }

    // Delete coupon
    await prisma.coupon.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ message: 'Coupon deleted successfully' });
  } catch (error) {
    console.error('Coupon DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete coupon' },
      { status: 500 }
    );
  }
} 
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CouponType } from '@prisma/client';

// GET /api/admin/coupons - List all coupons with pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const isActive = searchParams.get('isActive');
    const type = searchParams.get('type');

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { code: { contains: search, mode: 'insensitive' as const } },
          { name: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(isActive !== null && { isActive: isActive === 'true' }),
      ...(type && { type: type as CouponType })
    };

    // O(1) query with proper indexing
    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        include: {
          _count: { select: { orders: true } }
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.coupon.count({ where })
    ]);

    return NextResponse.json({
      coupons,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Coupons GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch coupons' },
      { status: 500 }
    );
  }
}

// POST /api/admin/coupons - Create new coupon
export async function POST(request: NextRequest) {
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

    // Check if code already exists
    const existingCoupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase() }
    });

    if (existingCoupon) {
      return NextResponse.json(
        { error: 'Coupon code already exists' },
        { status: 400 }
      );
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

    const coupon = await prisma.coupon.create({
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

    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    console.error('Coupons POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create coupon' },
      { status: 500 }
    );
  }
} 
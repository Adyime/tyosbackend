import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { OrderStatus } from '@prisma/client';

// GET /api/admin/orders - List all orders with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { orderNumber: { contains: search, mode: 'insensitive' as const } },
          { shippingName: { contains: search, mode: 'insensitive' as const } },
          { shippingEmail: { contains: search, mode: 'insensitive' as const } },
          { user: { name: { contains: search, mode: 'insensitive' as const } } }
        ]
      }),
      ...(status && { status: status as OrderStatus }),
      ...(startDate && endDate && {
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      })
    };

    // O(1) query with proper indexing
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: {
            include: {
              product: { 
                select: { 
                  id: true, 
                  name: true, 
                  sku: true,
                  images: { take: 1, orderBy: { sortOrder: 'asc' } }
                } 
              }
            }
          },
          coupon: { select: { id: true, code: true, name: true } }
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.order.count({ where })
    ]);

    // Convert binary image data to base64 for frontend consumption
    const ordersWithImages = orders.map(order => ({
      ...order,
      items: order.items.map(item => ({
        ...item,
        product: {
          ...item.product,
          images: item.product.images.map(image => ({
            ...image,
            imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
          }))
        }
      }))
    }));

    return NextResponse.json({
      orders: ordersWithImages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Orders GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

// POST /api/admin/orders - Create new order (manual order creation)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      items,
      couponCode,
      shippingInfo,
      billingInfo,
      paymentMethod,
      notes
    } = body;

    // Validation
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Order items are required' },
        { status: 400 }
      );
    }

    if (!shippingInfo?.name || !shippingInfo?.email || !shippingInfo?.address) {
      return NextResponse.json(
        { error: 'Shipping information is required' },
        { status: 400 }
      );
    }

    // Generate unique order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Calculate totals in transaction
    const order = await prisma.$transaction(async (tx) => {
      // Verify products exist and calculate totals
      interface OrderItem {
        productId: string;
        quantity: number;
      }
      const productIds = items.map((item: OrderItem) => item.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      let subtotal = 0;
      const orderItems = [];

      for (const item of items) {
        const product = products.find(p => p.id === item.productId);
        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }

        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        const itemTotal = Number(product.price) * item.quantity;
        subtotal += itemTotal;

        orderItems.push({
          productId: item.productId,
          quantity: item.quantity,
          price: product.price,
          total: itemTotal
        });
      }

      // Apply coupon if provided
      let discountAmount = 0;
      let coupon = null;
      if (couponCode) {
        coupon = await tx.coupon.findUnique({
          where: { 
            code: couponCode,
            isActive: true,
            OR: [
              { expiresAt: null },
              { expiresAt: { gte: new Date() } }
            ]
          }
        });

        if (coupon) {
          if (coupon.minimumAmount && subtotal < Number(coupon.minimumAmount)) {
            throw new Error(`Minimum order amount of ₹${coupon.minimumAmount} required for this coupon`);
          }

          if (coupon.type === 'PERCENTAGE') {
            discountAmount = (subtotal * Number(coupon.value)) / 100;
            if (coupon.maximumDiscount && discountAmount > Number(coupon.maximumDiscount)) {
              discountAmount = Number(coupon.maximumDiscount);
            }
          } else {
            discountAmount = Number(coupon.value);
          }

          // Update coupon usage
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usageCount: { increment: 1 } }
          });
        }
      }

      const total = subtotal - discountAmount;

      // Create order
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: userId || null,
          subtotal,
          discountAmount,
          total,
          couponCode: coupon?.code || null,
          shippingName: shippingInfo.name,
          shippingEmail: shippingInfo.email,
          shippingPhone: shippingInfo.phone || null,
          shippingAddress: shippingInfo.address,
          shippingCity: shippingInfo.city,
          shippingState: shippingInfo.state,
          shippingCountry: shippingInfo.country || 'US',
          shippingZip: shippingInfo.zip,
          billingName: billingInfo?.name || shippingInfo.name,
          billingEmail: billingInfo?.email || shippingInfo.email,
          billingPhone: billingInfo?.phone || shippingInfo.phone,
          billingAddress: billingInfo?.address || shippingInfo.address,
          billingCity: billingInfo?.city || shippingInfo.city,
          billingState: billingInfo?.state || shippingInfo.state,
          billingCountry: billingInfo?.country || shippingInfo.country || 'US',
          billingZip: billingInfo?.zip || shippingInfo.zip,
          paymentMethod: paymentMethod || null,
          notes: notes || null,
          items: {
            create: orderItems
          }
        }
      });

      // Update product stock
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } }
        });
      }

      return newOrder;
    });

    // Fetch complete order with relations
    const completeOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: { 
              select: { 
                id: true, 
                name: true, 
                sku: true,
                images: { take: 1, orderBy: { sortOrder: 'asc' } }
              } 
            }
          }
        },
        coupon: { select: { id: true, code: true, name: true } }
      }
    });

    // Convert binary image data to base64
    const orderWithImages = {
      ...completeOrder,
      items: completeOrder?.items.map(item => ({
        ...item,
        product: {
          ...item.product,
          images: item.product.images.map(image => ({
            ...image,
            imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
          }))
        }
      })) || []
    };

    return NextResponse.json(orderWithImages, { status: 201 });
  } catch (error) {
    console.error('Orders POST error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create order' },
      { status: 500 }
    );
  }
} 
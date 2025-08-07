import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { OrderStatus } from '@prisma/client';

// GET /api/admin/orders/[id] - Get single order
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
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

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Convert image data to base64 for products
    const orderWithImages = {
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
    };

    return NextResponse.json(orderWithImages);
  } catch (error) {
    console.error('Order GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/orders/[id] - Update order
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const {
      status,
      trackingNumber,
      shippingMethod,
      notes,
      paymentMethod,
      paymentId
    } = body;

    // Check if order exists
    const existingOrder = await prisma.order.findUnique({
      where: { id: params.id }
    });

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      );
    }

    // Validation for status transitions
    if (status && !Object.values(OrderStatus).includes(status)) {
      return NextResponse.json(
        { error: 'Invalid order status' },
        { status: 400 }
      );
    }

    // Prevent certain status changes
    if (existingOrder.status === 'DELIVERED' && status && status !== 'DELIVERED') {
      return NextResponse.json(
        { error: 'Cannot change status of delivered order' },
        { status: 400 }
      );
    }

    if (existingOrder.status === 'CANCELLED' && status && status !== 'CANCELLED') {
      return NextResponse.json(
        { error: 'Cannot change status of cancelled order' },
        { status: 400 }
      );
    }

    const updatedOrder = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...(status && { status }),
        ...(trackingNumber !== undefined && { trackingNumber }),
        ...(shippingMethod && { shippingMethod }),
        ...(notes !== undefined && { notes }),
        ...(paymentMethod && { paymentMethod }),
        ...(paymentId && { paymentId }),
      },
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

    // Convert image data to base64 for products
    const orderWithImages = {
      ...updatedOrder,
      items: updatedOrder.items.map(item => ({
        ...item,
        product: {
          ...item.product,
          images: item.product.images.map(image => ({
            ...image,
            imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
          }))
        }
      }))
    };

    return NextResponse.json(orderWithImages);
  } catch (error) {
    console.error('Order PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    );
  }
} 
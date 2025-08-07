import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/search - Global search across all entities
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!query || query.length < 2) {
      return NextResponse.json({
        products: [],
        orders: [],
        users: [],
        categories: [],
        total: 0
      });
    }

    // Parallel search across all entities
    const [products, orders, users, categories] = await Promise.all([
      // Search products
      prisma.product.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { sku: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          stock: true,
          isActive: true,
          images: { take: 1, select: { imageData: true } }
        },
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),

      // Search orders
      prisma.order.findMany({
        where: {
          OR: [
            { orderNumber: { contains: query, mode: 'insensitive' } },
            { shippingName: { contains: query, mode: 'insensitive' } },
            { shippingEmail: { contains: query, mode: 'insensitive' } },
            { user: { 
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } }
              ]
            }}
          ]
        },
        select: {
          id: true,
          orderNumber: true,
          total: true,
          status: true,
          createdAt: true,
          user: { select: { name: true, email: true } },
          shippingName: true,
          shippingEmail: true
        },
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),

      // Search users
      prisma.user.findMany({
        where: {
          AND: [
            { role: { not: 'admin' } }, // Exclude admin users
            {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { email: { contains: query, mode: 'insensitive' } }
              ]
            }
          ]
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          _count: { select: { orders: true } }
        },
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),

      // Search categories
      prisma.category.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } }
          ]
        },
        select: {
          id: true,
          name: true,
          description: true,
          isActive: true,
          _count: { select: { products: true } }
        },
        take: limit,
        orderBy: { name: 'asc' }
      })
    ]);

    const total = products.length + orders.length + users.length + categories.length;

    return NextResponse.json({
      products: products.map(product => ({
        ...product,
        type: 'product',
        image: product.images[0] ? `data:image/jpeg;base64,${Buffer.from(product.images[0].imageData).toString('base64')}` : null
      })),
      orders: orders.map(order => ({
        ...order,
        type: 'order',
        customerName: order.user?.name || order.shippingName,
        customerEmail: order.user?.email || order.shippingEmail
      })),
      users: users.map(user => ({
        ...user,
        type: 'user',
        orderCount: user._count.orders
      })),
      categories: categories.map(category => ({
        ...category,
        type: 'category',
        productCount: category._count.products
      })),
      total,
      query
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: 'Failed to perform search' },
      { status: 500 }
    );
  }
} 
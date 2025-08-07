import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-middleware';

// GET /api/admin/dashboard - Get dashboard statistics
export async function GET(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }
    // Get current date ranges
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Parallel queries for better performance
    const [
      totalProducts,
      totalCategories,
      totalUsers,
      totalOrders,
      totalRevenue,
      todayOrders,
      weeklyOrders,
      monthlyOrders,
      lastMonthRevenue,
      pendingOrders,
      activeProducts,
      lowStockProducts,
      recentOrders,
      topProducts,
      monthlyOrderStats
    ] = await Promise.all([
      // Basic counts
      prisma.product.count(),
      prisma.category.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: { not: 'admin' } } }),
      prisma.order.count(),
      
      // Revenue calculations
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { in: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } }
      }),
      
      // Time-based orders
      prisma.order.count({
        where: { createdAt: { gte: startOfToday } }
      }),
      prisma.order.count({
        where: { createdAt: { gte: startOfWeek } }
      }),
      prisma.order.count({
        where: { createdAt: { gte: startOfMonth } }
      }),
      
      // Last month revenue for comparison
      prisma.order.aggregate({
        _sum: { total: true },
        where: { 
          createdAt: { gte: startOfLastMonth, lte: endOfLastMonth },
          status: { in: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] }
        }
      }),
      
      // Status-based counts
      prisma.order.count({
        where: { status: 'PENDING' }
      }),
      prisma.product.count({
        where: { isActive: true }
      }),
      prisma.product.count({
        where: { 
          isActive: true,
          stock: { lte: 10 } // Fixed: Use actual number instead of invalid field reference
        }
      }),
      
      // Recent orders
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          items: {
            include: {
              product: { select: { name: true } }
            }
          }
        }
      }),
      
      // Top selling products
      prisma.orderItem.groupBy({
        by: ['productId'],
        _sum: { quantity: true },
        _count: { productId: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5
      }).then(async (items) => {
        const productIds = items.map(item => item.productId);
        const products = await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: { id: true, name: true, price: true, images: { take: 1 } }
        });
        
        return items.map(item => {
          const product = products.find(p => p.id === item.productId);
          return {
            ...product,
            totalSold: item._sum.quantity || 0,
            orderCount: item._count.productId
          };
        });
      }),
      
      // Monthly order statistics for chart - Fixed raw query
      prisma.order.findMany({
        where: { createdAt: { gte: startOfMonth } },
        select: {
          createdAt: true,
          total: true
        },
        orderBy: { createdAt: 'asc' }
      }).then(orders => {
        const dailyStats = new Map();
        orders.forEach(order => {
          const date = order.createdAt.toISOString().split('T')[0];
          if (!dailyStats.has(date)) {
            dailyStats.set(date, { date, orders: 0, revenue: 0 });
          }
          const stats = dailyStats.get(date);
          stats.orders += 1;
          stats.revenue += Number(order.total);
        });
        return Array.from(dailyStats.values());
      })
    ]);

    // Calculate growth percentages - Fixed syntax error
    const currentMonthRevenue = Number(totalRevenue._sum.total || 0);
    const lastMonthRev = Number(lastMonthRevenue._sum.total || 0);
    const revenueGrowth = lastMonthRev > 0 
      ? ((currentMonthRevenue - lastMonthRev) / lastMonthRev) * 100 
      : 0;

    // Format response
    const dashboard = {
      stats: {
        totalProducts,
        totalCategories,
        totalUsers,
        totalOrders,
        totalRevenue: currentMonthRevenue,
        revenueGrowth: Math.round(revenueGrowth * 100) / 100,
        todayOrders,
        weeklyOrders,
        monthlyOrders,
        pendingOrders,
        activeProducts,
        lowStockProducts
      },
      recentOrders: recentOrders.map(order => ({
        id: order.id,
        customerName: order.user?.name || 'Guest',
        customerEmail: order.user?.email || 'N/A',
        total: Number(order.total),
        status: order.status,
        itemCount: order.items.length,
        createdAt: order.createdAt,
        items: order.items.map(item => ({
          productName: item.product.name,
          quantity: item.quantity,
          price: Number(item.price)
        }))
      })),
      topProducts: topProducts.filter(Boolean),
      monthlyStats: monthlyOrderStats,
      alerts: [
        ...(lowStockProducts > 0 ? [{
          type: 'warning' as const,
          title: 'Low Stock Alert',
          message: `${lowStockProducts} product${lowStockProducts > 1 ? 's' : ''} running low on stock`,
          action: 'View Products'
        }] : []),
        ...(pendingOrders > 5 ? [{
          type: 'info' as const,
          title: 'Pending Orders',
          message: `${pendingOrders} orders awaiting processing`,
          action: 'View Orders'
        }] : [])
      ]
    };

    return NextResponse.json(dashboard);
  } catch (error) {
    console.error('Dashboard GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
} 
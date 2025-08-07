import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/reviews - List all reviews with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const rating = searchParams.get('rating');
    const isApproved = searchParams.get('isApproved');
    const productId = searchParams.get('productId');

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { comment: { contains: search, mode: 'insensitive' as const } },
          { user: { name: { contains: search, mode: 'insensitive' as const } } },
          { product: { name: { contains: search, mode: 'insensitive' as const } } }
        ]
      }),
      ...(rating && { rating: parseInt(rating) }),
      ...(isApproved !== null && { isApproved: isApproved === 'true' }),
      ...(productId && { productId })
    };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
          product: { 
            select: { 
              id: true, 
              name: true, 
              sku: true,
              images: { take: 1, orderBy: { sortOrder: 'asc' } }
            } 
          },
          images: { orderBy: { sortOrder: 'asc' } },
          _count: { select: { images: true } }
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.review.count({ where })
    ]);

    // Convert binary image data to base64 for frontend consumption
    const reviewsWithImages = reviews.map(review => ({
      ...review,
      product: {
        ...review.product,
        images: review.product.images.map(image => ({
          ...image,
          imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
        }))
      },
      images: review.images.map(image => ({
        ...image,
        imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
      }))
    }));

    return NextResponse.json({
      reviews: reviewsWithImages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Reviews GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
} 
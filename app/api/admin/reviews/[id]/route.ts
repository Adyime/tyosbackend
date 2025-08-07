import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/reviews/[id] - Get single review
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const review = await prisma.review.findUnique({
      where: { id: params.id },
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
        images: { orderBy: { sortOrder: 'asc' } }
      }
    });

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Convert binary image data to base64
    const reviewWithImages = {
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
    };

    return NextResponse.json(reviewWithImages);
  } catch (error) {
    console.error('Review GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch review' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/reviews/[id] - Update review (mainly for approval status)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { isApproved, isVerified, helpfulCount } = body;

    // Check if review exists
    const existingReview = await prisma.review.findUnique({
      where: { id: params.id }
    });

    if (!existingReview) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    const updatedReview = await prisma.review.update({
      where: { id: params.id },
      data: {
        ...(isApproved !== undefined && { isApproved }),
        ...(isVerified !== undefined && { isVerified }),
        ...(helpfulCount !== undefined && { helpfulCount }),
      },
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
        images: { orderBy: { sortOrder: 'asc' } }
      }
    });

    // Convert binary image data to base64
    const reviewWithImages = {
      ...updatedReview,
      product: {
        ...updatedReview.product,
        images: updatedReview.product.images.map(image => ({
          ...image,
          imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
        }))
      },
      images: updatedReview.images.map(image => ({
        ...image,
        imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
      }))
    };

    return NextResponse.json(reviewWithImages);
  } catch (error) {
    console.error('Review PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update review' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/reviews/[id] - Delete review
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if review exists
    const review = await prisma.review.findUnique({
      where: { id: params.id }
    });

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Delete review (images will be cascade deleted)
    await prisma.review.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Review DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete review' },
      { status: 500 }
    );
  }
} 
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/blog-images/[id] - Serve blog image
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const blogImage = await prisma.blogImage.findUnique({
      where: { id: params.id }
    });

    if (!blogImage) {
      return NextResponse.json(
        { error: 'Image not found' },
        { status: 404 }
      );
    }

    // Return the image as a response
    return new NextResponse(blogImage.data, {
      status: 200,
      headers: {
        'Content-Type': blogImage.mimeType,
        'Content-Length': blogImage.size.toString(),
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      },
    });
  } catch (error) {
    console.error('Blog image GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch image' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/blog-images/[id] - Delete blog image
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const blogImage = await prisma.blogImage.findUnique({
      where: { id: params.id }
    });

    if (!blogImage) {
      return NextResponse.json(
        { error: 'Image not found' },
        { status: 404 }
      );
    }

    await prisma.blogImage.delete({
      where: { id: params.id }
    });

    return NextResponse.json(
      { message: 'Image deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Blog image DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-middleware';

// POST /api/admin/blog-images - Upload blog image
export async function POST(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    const formData = await request.formData();
    const file = formData.get('image') as File;
    const alt = formData.get('alt') as string;
    const blogId = formData.get('blogId') as string;

    if (!file) {
      return NextResponse.json(
        { error: 'No image file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      );
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size must be less than 10MB' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Save to database
    const blogImage = await prisma.blogImage.create({
      data: {
        filename: file.name,
        data: buffer,
        mimeType: file.type,
        size: file.size,
        alt: alt || null,
        blogId: blogId || null
      }
    });

    // Return image info without the binary data
    return NextResponse.json({
      id: blogImage.id,
      filename: blogImage.filename,
      mimeType: blogImage.mimeType,
      size: blogImage.size,
      alt: blogImage.alt,
      url: `/api/admin/blog-images/${blogImage.id}` // URL to access the image
    }, { status: 201 });
  } catch (error) {
    console.error('Blog image upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-middleware';

// GET /api/admin/blog-categories/[id] - Get single blog category
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    const category = await prisma.blogCategory.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Blog category not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...category,
      blogCount: category._count.blogs
    });
  } catch (error) {
    console.error('Blog category GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blog category' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/blog-categories/[id] - Update blog category
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    const body = await request.json();
    const {
      name,
      slug,
      description,
      color,
      isActive
    } = body;

    // Check if category exists
    const existingCategory = await prisma.blogCategory.findUnique({
      where: { id: params.id }
    });

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Blog category not found' },
        { status: 404 }
      );
    }

    // If slug is being changed, check for uniqueness
    if (slug && slug !== existingCategory.slug) {
      const slugExists = await prisma.blogCategory.findUnique({
        where: { slug }
      });

      if (slugExists) {
        return NextResponse.json(
          { error: 'Slug already exists' },
          { status: 400 }
        );
      }
    }

    const updatedCategory = await prisma.blogCategory.update({
      where: { id: params.id },
      data: {
        ...(name && { name }),
        ...(slug && { slug }),
        ...(description !== undefined && { description: description || null }),
        ...(color !== undefined && { color: color || null }),
        ...(isActive !== undefined && { isActive })
      },
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });

    return NextResponse.json({
      ...updatedCategory,
      blogCount: updatedCategory._count.blogs
    });
  } catch (error) {
    console.error('Blog category PUT error:', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update blog category' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/blog-categories/[id] - Delete blog category
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    // Check if category exists
    const category = await prisma.blogCategory.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      }
    });

    if (!category) {
      return NextResponse.json(
        { error: 'Blog category not found' },
        { status: 404 }
      );
    }

    // Check if category has associated blogs
    if (category._count.blogs > 0) {
      return NextResponse.json(
        { error: 'Cannot delete category with associated blogs. Please move or delete the blogs first.' },
        { status: 400 }
      );
    }

    await prisma.blogCategory.delete({
      where: { id: params.id }
    });

    return NextResponse.json(
      { message: 'Blog category deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Blog category DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete blog category' },
      { status: 500 }
    );
  }
}
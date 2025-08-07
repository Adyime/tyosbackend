import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-middleware';

// GET /api/admin/blog-categories - List all blog categories
export async function GET(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const isActive = searchParams.get('isActive');

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { slug: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(isActive !== null && isActive !== '' && { isActive: isActive === 'true' })
    };

    const categories = await prisma.blogCategory.findMany({
      where,
      include: {
        _count: {
          select: {
            blogs: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      categories: categories.map(category => ({
        ...category,
        blogCount: category._count.blogs
      }))
    });
  } catch (error) {
    console.error('Blog categories GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blog categories' },
      { status: 500 }
    );
  }
}

// POST /api/admin/blog-categories - Create new blog category
export async function POST(request: NextRequest) {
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
      isActive = true
    } = body;

    // Validation
    if (!name || !slug) {
      return NextResponse.json(
        { error: 'Name and slug are required' },
        { status: 400 }
      );
    }

    // Check if slug is unique
    const existingCategory = await prisma.blogCategory.findUnique({
      where: { slug }
    });

    if (existingCategory) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      );
    }

    const category = await prisma.blogCategory.create({
      data: {
        name,
        slug,
        description: description || null,
        color: color || null,
        isActive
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
      ...category,
      blogCount: category._count.blogs
    }, { status: 201 });
  } catch (error) {
    console.error('Blog category POST error:', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create blog category' },
      { status: 500 }
    );
  }
}
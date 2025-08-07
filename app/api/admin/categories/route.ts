import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/categories - List all categories with pagination
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const parentId = searchParams.get('parentId');

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(parentId && { parentId })
    };

    // O(1) query with proper indexing
    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        where,
        include: {
          parent: { select: { id: true, name: true } },
          children: { select: { id: true, name: true } },
          _count: { select: { products: true } }
        },
        skip,
        take: limit,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
      }),
      prisma.category.count({ where })
    ]);

    // Convert binary image data to base64 for frontend consumption
    const categoriesWithImages = categories.map(category => ({
      ...category,
      image: category.image ? `data:image/jpeg;base64,${Buffer.from(category.image).toString('base64')}` : null
    }));

    return NextResponse.json({
      categories: categoriesWithImages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Categories GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST /api/admin/categories - Create new category
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const parentId = formData.get('parentId') as string;
    const isActive = formData.get('isActive') === 'true';
    const sortOrder = parseInt(formData.get('sortOrder') as string) || 0;
    const imageFile = formData.get('image') as File;

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    // Generate slug from name
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // Check if slug already exists
    const existingCategory = await prisma.category.findUnique({
      where: { slug }
    });

    if (existingCategory) {
      return NextResponse.json(
        { error: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    let imageData: Buffer | undefined;
    if (imageFile) {
      const arrayBuffer = await imageFile.arrayBuffer();
      imageData = Buffer.from(arrayBuffer);
    }

    const category = await prisma.category.create({
      data: {
        name,
        description: description || null,
        slug,
        parentId: parentId || null,
        isActive,
        sortOrder,
        image: imageData
      },
      include: {
        parent: { select: { id: true, name: true } },
        children: { select: { id: true, name: true } },
        _count: { select: { products: true } }
      }
    });

    // Convert binary image data to base64 for frontend consumption
    const categoryWithImage = {
      ...category,
      image: category.image ? `data:image/jpeg;base64,${Buffer.from(category.image).toString('base64')}` : null
    };

    return NextResponse.json(categoryWithImage, { status: 201 });
  } catch (error) {
    console.error('Categories POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
} 
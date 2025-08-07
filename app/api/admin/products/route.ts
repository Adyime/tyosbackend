import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/products - List all products with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId');
    const isActive = searchParams.get('isActive');
    const isFeatured = searchParams.get('isFeatured');
    const lowStock = searchParams.get('lowStock') === 'true';

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } },
          { sku: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(categoryId && { categoryId }),
      ...(isActive !== null && { isActive: isActive === 'true' }),
      ...(isFeatured !== null && { isFeatured: isFeatured === 'true' }),
      ...(lowStock && {
        stock: { lte: prisma.product.fields.lowStock }
      })
    };

    // O(1) query with proper indexing
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true } },
          images: { 
            orderBy: { sortOrder: 'asc' }
          },
          _count: { 
            select: { 
              orderItems: true,
              wishlistItems: true 
            } 
          }
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.product.count({ where })
    ]);

    // Convert binary image data to base64 for frontend consumption
    const productsWithImages = products.map(product => ({
      ...product,
      images: product.images.map(image => ({
        ...image,
        imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
      }))
    }));

    return NextResponse.json({
      products: productsWithImages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Products GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

// POST /api/admin/products - Create new product with multiple images
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const name = formData.get('name') as string;
    const description = formData.get('description') as string;
    const sku = formData.get('sku') as string;
    const price = parseFloat(formData.get('price') as string);
    const comparePrice = formData.get('comparePrice') as string;
    const costPrice = formData.get('costPrice') as string;
    const stock = parseInt(formData.get('stock') as string) || 0;
    const lowStock = parseInt(formData.get('lowStock') as string) || 5;
    const categoryId = formData.get('categoryId') as string;
    const isActive = formData.get('isActive') === 'true';
    const isFeatured = formData.get('isFeatured') === 'true';
    const weight = formData.get('weight') as string;
    const dimensions = formData.get('dimensions') as string;
    const tags = formData.get('tags') as string;
    const metaTitle = formData.get('metaTitle') as string;
    const metaDesc = formData.get('metaDesc') as string;

    // Validation
    if (!name || !description || !sku || !price || !categoryId) {
      return NextResponse.json(
        { error: 'Name, description, SKU, price, and category are required' },
        { status: 400 }
      );
    }

    // Generate slug from name
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // Check if SKU or slug already exists
    const [existingSku, existingSlug] = await Promise.all([
      prisma.product.findUnique({ where: { sku } }),
      prisma.product.findUnique({ where: { slug } })
    ]);

    if (existingSku) {
      return NextResponse.json(
        { error: 'Product with this SKU already exists' },
        { status: 400 }
      );
    }

    if (existingSlug) {
      return NextResponse.json(
        { error: 'Product with this name already exists' },
        { status: 400 }
      );
    }

    // Process images
    const imageFiles: File[] = [];
    
    // Get all files with the 'images' key (supports multiple files with same key)
    const allImages = formData.getAll('images');
    
    for (const file of allImages) {
      if (file instanceof File && file.size > 0) {
        imageFiles.push(file);
      }
    }

    console.log(`Processing ${imageFiles.length} image files`);

    // Create product with transaction for data consistency
    const product = await prisma.$transaction(async (tx) => {
      const newProduct = await tx.product.create({
        data: {
          name,
          description,
          sku,
          slug,
          price,
          comparePrice: comparePrice ? parseFloat(comparePrice) : null,
          costPrice: costPrice ? parseFloat(costPrice) : null,
          stock,
          lowStock,
          categoryId,
          isActive,
          isFeatured,
          weight: weight ? parseFloat(weight) : null,
          dimensions: dimensions ? JSON.parse(dimensions) : null,
          tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
          metaTitle: metaTitle || null,
          metaDesc: metaDesc || null
        }
      });

      // Add images
      if (imageFiles.length > 0) {
        const imageData = await Promise.all(
          imageFiles.map(async (file, index) => {
            const arrayBuffer = await file.arrayBuffer();
            return {
              productId: newProduct.id,
              imageData: Buffer.from(arrayBuffer),
              altText: `${name} - Image ${index + 1}`,
              sortOrder: index
            };
          })
        );

        await tx.productImage.createMany({
          data: imageData
        });
      }

      return newProduct;
    });

    // Fetch complete product with relations
    const completeProduct = await prisma.product.findUnique({
      where: { id: product.id },
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        _count: { 
          select: { 
            orderItems: true,
            wishlistItems: true 
          } 
        }
      }
    });

    // Convert binary image data to base64
    const productWithImages = {
      ...completeProduct,
      images: completeProduct?.images.map(image => ({
        ...image,
        imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
      })) || []
    };

    return NextResponse.json(productWithImages, { status: 201 });
  } catch (error) {
    console.error('Products POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
} 
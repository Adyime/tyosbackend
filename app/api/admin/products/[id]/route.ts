import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/admin/products/[id] - Get single product
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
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

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Convert binary image data to base64 for frontend consumption
    const productWithImages = {
      ...product,
      images: product.images.map(image => ({
        ...image,
        imageData: `data:image/jpeg;base64,${Buffer.from(image.imageData).toString('base64')}`
      }))
    };

    return NextResponse.json(productWithImages);
  } catch (error) {
    console.error('Product GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/products/[id] - Update product
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id }
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Generate new slug if name changed
    let slug = existingProduct.slug;
    if (name !== existingProduct.name) {
      slug = name.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      // Check if new slug already exists
      const slugExists = await prisma.product.findFirst({
        where: { 
          slug,
          id: { not: params.id }
        }
      });

      if (slugExists) {
        return NextResponse.json(
          { error: 'Product with this name already exists' },
          { status: 400 }
        );
      }
    }

    // Check if SKU already exists (for different product)
    if (sku !== existingProduct.sku) {
      const skuExists = await prisma.product.findFirst({
        where: { 
          sku,
          id: { not: params.id }
        }
      });

      if (skuExists) {
        return NextResponse.json(
          { error: 'Product with this SKU already exists' },
          { status: 400 }
        );
      }
    }

    // Handle image updates
    const imageFiles = formData.getAll('images') as File[];
    const removedImageIdsStr = formData.get('removedImageIds') as string;
    const removedImageIds = removedImageIdsStr ? removedImageIdsStr.split(',').filter(Boolean) : [];
    
    console.log(`UPDATE: Processing ${imageFiles.length} new image files`);
    console.log(`UPDATE: Removing ${removedImageIds.length} existing images`);
    
    const newImageData: Array<{ imageData: Buffer; altText?: string; sortOrder: number }> = [];

    // Process new images
    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      if (file && file.size > 0) {
        const arrayBuffer = await file.arrayBuffer();
        newImageData.push({
          imageData: Buffer.from(arrayBuffer),
          altText: `${name} - Image ${i + 1}`,
          sortOrder: i
        });
      }
    }

    // Update product in transaction
    const updatedProduct = await prisma.$transaction(async (tx) => {
      // Update product
      const product = await tx.product.update({
        where: { id: params.id },
        data: {
          name,
          description,
          sku,
          price,
          comparePrice: comparePrice ? parseFloat(comparePrice) : null,
          costPrice: costPrice ? parseFloat(costPrice) : null,
          stock,
          lowStock,
          slug,
          categoryId,
          isActive,
          isFeatured,
          weight: weight ? parseFloat(weight) : null,
          tags: tags ? tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
          metaTitle: metaTitle || null,
          metaDesc: metaDesc || null,
        }
      });

      // Handle image deletions
      if (removedImageIds.length > 0) {
        await tx.productImage.deleteMany({
          where: { 
            id: { in: removedImageIds },
            productId: params.id 
          }
        });
      }

      // Add new images
      if (newImageData.length > 0) {
        // Get current max sort order
        const maxSortOrder = await tx.productImage.findFirst({
          where: { productId: params.id },
          orderBy: { sortOrder: 'desc' },
          select: { sortOrder: true }
        });

        const startingSortOrder = (maxSortOrder?.sortOrder ?? -1) + 1;

        await tx.productImage.createMany({
          data: newImageData.map((img, index) => ({
            productId: params.id,
            imageData: img.imageData,
            altText: img.altText,
            sortOrder: startingSortOrder + index
          }))
        });
      }

      return product;
    });

    // Fetch complete updated product
    const completeProduct = await prisma.product.findUnique({
      where: { id: params.id },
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

    return NextResponse.json(productWithImages);
  } catch (error) {
    console.error('Product PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/products/[id] - Delete product
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Check if product exists and get order count
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        _count: { 
          select: { 
            orderItems: true 
          } 
        }
      }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      );
    }

    // Check if product has been ordered
    if (product._count.orderItems > 0) {
      return NextResponse.json(
        { error: 'Cannot delete product that has been ordered. Consider deactivating it instead.' },
        { status: 400 }
      );
    }

    // Delete product (images will be cascade deleted)
    await prisma.product.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Product DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    );
  }
} 
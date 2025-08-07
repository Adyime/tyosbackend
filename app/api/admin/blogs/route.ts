import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-middleware';

// GET /api/admin/blogs - List all blogs with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status');
    const featured = searchParams.get('featured');
    const authorId = searchParams.get('authorId');

    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { excerpt: { contains: search, mode: 'insensitive' as const } },
          { tags: { hasSome: [search] } }
        ]
      }),
      ...(status && { status }),
      ...(featured !== null && featured !== '' && { featured: featured === 'true' }),
      ...(authorId && { authorId })
    };

    const [blogsData, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.blog.count({ where })
    ]);

    // Get authors and categories separately
    const authorIds = blogsData.map(blog => blog.authorId).filter((id): id is string => id !== null);
    const categoryIds = blogsData.map(blog => blog.categoryId).filter((id): id is string => id !== null);
    const coverImageIds = blogsData.map(blog => blog.coverImageId).filter((id): id is string => id !== null);

    const [authors, categories, coverImages] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: authorIds } },
        select: {
          id: true,
          name: true,
          email: true,
          image: true
        }
      }),
      categoryIds.length > 0 ? prisma.blogCategory.findMany({
        where: { id: { in: categoryIds } },
        select: {
          id: true,
          name: true,
          slug: true,
          color: true
        }
      }) : [],
      coverImageIds.length > 0 ? prisma.blogImage.findMany({
        where: { id: { in: coverImageIds } },
        select: {
          id: true,
          filename: true,
          mimeType: true,
          data: true
        }
      }) : []
    ]);

    // Combine blogs with related data
    const blogs = blogsData.map(blog => ({
      ...blog,
      author: authors.find(author => author.id === blog.authorId) || {
        id: blog.authorId,
        name: 'Unknown User',
        email: '',
        image: null
      },
      category: blog.categoryId ? categories.find(cat => cat.id === blog.categoryId) : null,
      coverImage: blog.coverImageId ? coverImages.find(img => img.id === blog.coverImageId) : null
    }));

    return NextResponse.json({
      blogs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Blogs GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blogs' },
      { status: 500 }
    );
  }
}

// POST /api/admin/blogs - Create new blog
export async function POST(request: NextRequest) {
  try {
    // Require admin authentication
    const user = await requireAdmin();
    if (user instanceof NextResponse) {
      return user; // Return auth error response
    }

    // Handle both JSON and FormData
    let body: any;
    let coverImageFile: File | null = null;

    const contentType = request.headers.get('content-type');
    if (contentType?.includes('multipart/form-data')) {
      const formData = await request.formData();
      body = {
        title: formData.get('title') as string,
        slug: formData.get('slug') as string,
        content: formData.get('content') as string,
        excerpt: formData.get('excerpt') as string,
        categoryId: formData.get('categoryId') as string,
        status: formData.get('status') as string || 'draft',
        featured: formData.get('featured') === 'true',
        tags: JSON.parse(formData.get('tags') as string || '[]'),
        metaTitle: formData.get('metaTitle') as string,
        metaDescription: formData.get('metaDescription') as string
      };
      coverImageFile = formData.get('coverImage') as File;
    } else {
      body = await request.json();
    }

    const {
      title,
      slug,
      content,
      excerpt,
      categoryId,
      status = 'draft',
      featured = false,
      tags = [],
      metaTitle,
      metaDescription
    } = body;

    // Validation
    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 }
      );
    }

    // Generate slug if not provided
    let finalSlug = slug;
    if (!finalSlug) {
      finalSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
    }

    // Check if slug is unique
    const existingBlog = await prisma.blog.findUnique({
      where: { slug: finalSlug }
    });

    if (existingBlog) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      );
    }

    // Handle cover image upload if provided
    let coverImageId: string | null = null;
    if (coverImageFile && coverImageFile.size > 0) {
      // Validate file type
      if (!coverImageFile.type.startsWith('image/')) {
        return NextResponse.json(
          { error: 'Cover image must be an image file' },
          { status: 400 }
        );
      }

      // Validate file size (10MB limit)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (coverImageFile.size > maxSize) {
        return NextResponse.json(
          { error: 'Cover image size must be less than 10MB' },
          { status: 400 }
        );
      }

      // Convert file to buffer and save
      const bytes = await coverImageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const coverImage = await prisma.blogImage.create({
        data: {
          filename: coverImageFile.name,
          data: buffer,
          mimeType: coverImageFile.type,
          size: coverImageFile.size,
          alt: `Cover image for ${title}`
        }
      });

      coverImageId = coverImage.id;
    }

    const blog = await prisma.blog.create({
      data: {
        title,
        slug: finalSlug,
        content,
        excerpt: excerpt || null,
        coverImageId,
        categoryId: categoryId || null,
        authorId: user.id,
        status,
        featured,
        tags,
        metaTitle: metaTitle || null,
        metaDescription: metaDescription || null,
        publishedAt: status === 'published' ? new Date() : null
      }
    });

    // Get author separately
    const author = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true
      }
    });

    // Get category if provided
    const category = blog.categoryId ? await prisma.blogCategory.findUnique({
      where: { id: blog.categoryId },
      select: {
        id: true,
        name: true,
        slug: true,
        color: true
      }
    }) : null;

    const blogWithAuthor = {
      ...blog,
      author: author || {
        id: user.id,
        name: 'Unknown User',
        email: '',
        image: null
      },
      category
    };

    return NextResponse.json(blogWithAuthor, { status: 201 });
  } catch (error) {
    console.error('Blog POST error:', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create blog' },
      { status: 500 }
    );
  }
}
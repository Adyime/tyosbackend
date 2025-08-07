import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-middleware';

// GET /api/admin/blogs/[id] - Get single blog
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

    const blogData = await prisma.blog.findUnique({
      where: { id: params.id }
    });

    if (!blogData) {
      return NextResponse.json(
        { error: 'Blog not found' },
        { status: 404 }
      );
    }

    // Get author separately
    const author = await prisma.user.findUnique({
      where: { id: blogData.authorId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true
      }
    });

    // Get category if exists
    const category = blogData.categoryId ? await prisma.blogCategory.findUnique({
      where: { id: blogData.categoryId },
      select: {
        id: true,
        name: true,
        slug: true,
        color: true
      }
    }) : null;

    const blog = {
      ...blogData,
      author: author || {
        id: blogData.authorId,
        name: 'Unknown User',
        email: '',
        image: null
      },
      category
    };

    return NextResponse.json(blog);
  } catch (error) {
    console.error('Blog GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blog' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/blogs/[id] - Update blog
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
        status: formData.get('status') as string,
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
      status,
      featured,
      tags,
      metaTitle,
      metaDescription
    } = body;

    // Check if blog exists
    const existingBlog = await prisma.blog.findUnique({
      where: { id: params.id }
    });

    if (!existingBlog) {
      return NextResponse.json(
        { error: 'Blog not found' },
        { status: 404 }
      );
    }

    // If slug is being changed, check for uniqueness
    if (slug && slug !== existingBlog.slug) {
      const slugExists = await prisma.blog.findUnique({
        where: { slug }
      });

      if (slugExists) {
        return NextResponse.json(
          { error: 'Slug already exists' },
          { status: 400 }
        );
      }
    }

    // Determine if publishedAt should be updated
    let publishedAt = existingBlog.publishedAt;
    if (status === 'published' && existingBlog.status !== 'published') {
      publishedAt = new Date();
    } else if (status !== 'published') {
      publishedAt = null;
    }

    // Handle cover image upload if provided
    let coverImageId = existingBlog.coverImageId;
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

      // Delete old cover image if it exists
      if (existingBlog.coverImageId) {
        await prisma.blogImage.delete({
          where: { id: existingBlog.coverImageId }
        }).catch(() => {}); // Ignore errors if image doesn't exist
      }

      // Convert file to buffer and save new image
      const bytes = await coverImageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const newCoverImage = await prisma.blogImage.create({
        data: {
          filename: coverImageFile.name,
          data: buffer,
          mimeType: coverImageFile.type,
          size: coverImageFile.size,
          alt: `Cover image for ${title || existingBlog.title}`
        }
      });

      coverImageId = newCoverImage.id;
    }

    const updatedBlogData = await prisma.blog.update({
      where: { id: params.id },
      data: {
        ...(title && { title }),
        ...(slug && { slug }),
        ...(content && { content }),
        ...(excerpt !== undefined && { excerpt: excerpt || null }),
        ...(coverImageId !== existingBlog.coverImageId && { coverImageId }),
        ...(categoryId !== undefined && { categoryId: categoryId === 'no-category' ? null : categoryId || null }),
        ...(status && { status }),
        ...(featured !== undefined && { featured }),
        ...(tags && { tags }),
        ...(metaTitle !== undefined && { metaTitle: metaTitle || null }),
        ...(metaDescription !== undefined && { metaDescription: metaDescription || null }),
        publishedAt
      }
    });

    // Get author separately
    const author = await prisma.user.findUnique({
      where: { id: updatedBlogData.authorId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true
      }
    });

    // Get updated category if exists
    const updatedCategory = updatedBlogData.categoryId ? await prisma.blogCategory.findUnique({
      where: { id: updatedBlogData.categoryId },
      select: {
        id: true,
        name: true,
        slug: true,
        color: true
      }
    }) : null;

    const updatedBlog = {
      ...updatedBlogData,
      author: author || {
        id: updatedBlogData.authorId,
        name: 'Unknown User',
        email: '',
        image: null
      },
      category: updatedCategory
    };

    return NextResponse.json(updatedBlog);
  } catch (error) {
    console.error('Blog PUT error:', error);
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Slug already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update blog' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/blogs/[id] - Delete blog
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

    // Check if blog exists
    const blog = await prisma.blog.findUnique({
      where: { id: params.id }
    });

    if (!blog) {
      return NextResponse.json(
        { error: 'Blog not found' },
        { status: 404 }
      );
    }

    await prisma.blog.delete({
      where: { id: params.id }
    });

    return NextResponse.json(
      { message: 'Blog deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Blog DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete blog' },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// GET /api/admin/profile - Get admin profile
export async function GET(request: NextRequest) {
  try {
    // Get admin user from session/auth - simplified for demo
    const adminId = request.headers.get('x-admin-id') || 'admin-1'; // Temporary fallback for demo
    
    const admin = await prisma.user.findFirst({
      where: { 
        role: 'admin'
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        bio: true,
        image: true,
        createdAt: true,
        updatedAt: true,
        sessions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true }
        }
      }
    });

    if (!admin) {
      // Create a default admin user for demo purposes
      const defaultAdmin = await prisma.user.create({
        data: {
          name: 'Admin User',
          email: 'admin@example.com',
          phone: '+1-555-0123',
          bio: 'System administrator with 5+ years of experience in e-commerce management.',
          role: 'admin',
          emailVerified: true
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          bio: true,
          image: true,
          createdAt: true,
          updatedAt: true,
          sessions: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { createdAt: true }
          }
        }
      });
      return NextResponse.json(defaultAdmin);
    }

    return NextResponse.json(admin);
  } catch (error) {
    console.error('Profile GET error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}

// PUT /api/admin/profile - Update admin profile
export async function PUT(request: NextRequest) {
  try {
    const adminId = request.headers.get('x-admin-id'); // In real app, get from auth session
    const contentType = request.headers.get('content-type');

    let updateData: {
      name?: string;
      email?: string;
      phone?: string | null;
      bio?: string | null;
      image?: string | null;
    } = {};

    // Handle both JSON and FormData
    if (contentType?.includes('multipart/form-data')) {
      const formData = await request.formData();
      const name = formData.get('name') as string;
      const email = formData.get('email') as string;
      const phone = formData.get('phone') as string;
      const bio = formData.get('bio') as string;
      const imageFile = formData.get('image') as File;
      const removeImage = formData.get('removeImage') === 'true';

      updateData = {
        name,
        email,
        phone: phone || null,
        bio: bio || null
      };

      // Handle image upload
      if (removeImage) {
        updateData.image = null;
      } else if (imageFile && imageFile.size > 0) {
        // Validate image
        if (imageFile.size > 5 * 1024 * 1024) { // 5MB limit
          return NextResponse.json(
            { error: 'Image must be less than 5MB' },
            { status: 400 }
          );
        }
        if (!imageFile.type.startsWith('image/')) {
          return NextResponse.json(
            { error: 'Please select a valid image file' },
            { status: 400 }
          );
        }

        // Convert image to base64 for storage (in production, use cloud storage)
        const bytes = await imageFile.arrayBuffer();
        const buffer = Buffer.from(bytes);
        const base64 = buffer.toString('base64');
        updateData.image = `data:${imageFile.type};base64,${base64}`;
      }
    } else {
      // Handle JSON request
      const body = await request.json();
      const { name, email, phone, bio } = body;
      updateData = {
        name,
        email,
        phone: phone || null,
        bio: bio || null
      };
    }

    // Validation
    if (!updateData.name || !updateData.email) {
      return NextResponse.json(
        { error: 'Name and email are required' },
        { status: 400 }
      );
    }

    // Find admin user (for demo, get first admin)
    const admin = await prisma.user.findFirst({
      where: { role: 'admin' }
    });

    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      );
    }

    // Check if email is already taken by another user
    if (updateData.email !== admin.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: updateData.email }
      });

      if (existingUser && existingUser.id !== admin.id) {
        return NextResponse.json(
          { error: 'Email already in use' },
          { status: 400 }
        );
      }
    }

    const updatedAdmin = await prisma.user.update({
      where: { id: admin.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        bio: true,
        image: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return NextResponse.json(updatedAdmin);
  } catch (error) {
    console.error('Profile PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    );
  }
} 
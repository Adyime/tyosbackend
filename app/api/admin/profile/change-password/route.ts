import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

// POST /api/admin/profile/change-password - Change admin password
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: 'All password fields are required' },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New passwords do not match' },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    // Password strength validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
    if (!passwordRegex.test(newPassword)) {
      return NextResponse.json(
        { error: 'Password must contain uppercase, lowercase, number and special character' },
        { status: 400 }
      );
    }

    // Find admin user (for demo, get first admin)
    const admin = await prisma.user.findFirst({
      where: { role: 'admin' },
      include: {
        accounts: { where: { providerId: 'credential' } }
      }
    });

    if (!admin) {
      return NextResponse.json(
        { error: 'Admin not found' },
        { status: 404 }
      );
    }

    // Check if user has a credential account (password-based login)
    const credentialAccount = admin.accounts.find(acc => acc.providerId === 'credential');
    
    if (!credentialAccount) {
      // Create a credential account for the admin user
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      
      await prisma.account.create({
        data: {
          userId: admin.id,
          accountId: admin.id,
          providerId: 'credential',
          password: hashedPassword
        }
      });

      return NextResponse.json({ message: 'Password set successfully' });
    }

    // Verify current password if account exists and has password
    if (credentialAccount.password) {
      const isValidPassword = await bcrypt.compare(currentPassword, credentialAccount.password);
      if (!isValidPassword) {
        return NextResponse.json(
          { error: 'Current password is incorrect' },
          { status: 400 }
        );
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // Update password in account
    await prisma.account.update({
      where: { id: credentialAccount.id },
      data: { password: hashedPassword }
    });

    return NextResponse.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Password change error:', error);
    return NextResponse.json(
      { error: 'Failed to change password' },
      { status: 500 }
    );
  }
} 
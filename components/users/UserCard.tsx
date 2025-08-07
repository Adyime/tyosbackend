'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  User,
  Mail,
  Calendar,
  ShoppingCart,
  MessageSquare,
  Heart,
  Settings,
  Trash2,
  Shield,
  ShieldCheck,
  Crown,
  CheckCircle,
  XCircle,
  Eye,
  Edit
} from 'lucide-react';
import DeleteConfirmDialog from '../categories/DeleteConfirmDialog';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string;
  role: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    orders: number;
    reviews: number;
    wishlistItems: number;
    cartItems: number;
    sessions?: number;
  };
}

interface UserCardProps {
  user: AdminUser;
  onEdit: (user: AdminUser) => void;
  onDelete: (userId: string) => Promise<void>;
  onToggleEmailVerification: (userId: string, currentStatus: boolean) => void;
  onUpdateRole: (userId: string, newRole: string) => void;
}

export default function UserCard({
  user,
  onEdit,
  onDelete,
  onToggleEmailVerification,
  onUpdateRole
}: UserCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(user.id);
      setShowDeleteDialog(false);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'moderator':
        return 'bg-purple-100 text-purple-800';
      case 'user':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin':
        return <Crown className="h-3 w-3" />;
      case 'moderator':
        return <ShieldCheck className="h-3 w-3" />;
      case 'user':
        return <User className="h-3 w-3" />;
      default:
        return <User className="h-3 w-3" />;
    }
  };

  const totalActivityScore = (Number(user._count?.orders) || 0) * 10 + (Number(user._count?.reviews) || 0) * 5 + (Number(user._count?.wishlistItems) || 0);

  return (
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                {user.image ? (
                  <img 
                    src={user.image} 
                    alt={user.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <User className="h-6 w-6 text-gray-400" />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{user.name}</h3>
                <div className="flex items-center gap-2">
                  <Badge className={getRoleColor(user.role)}>
                    {getRoleIcon(user.role)}
                    {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </Badge>
                  {user.emailVerified ? (
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  ) : (
                    <Badge className="bg-yellow-100 text-yellow-800">
                      <XCircle className="h-3 w-3 mr-1" />
                      Unverified
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Activity Score</div>
              <div className="text-xl font-bold text-gray-900">{totalActivityScore}</div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Contact Info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-gray-400" />
              <span className="text-gray-900">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-gray-400" />
              <span className="text-gray-600">Joined {formatDate(user.createdAt)}</span>
            </div>
          </div>

          {/* Activity Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <ShoppingCart className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-700">Orders</span>
              </div>
              <div className="text-2xl font-bold text-blue-600">{user._count.orders}</div>
            </div>

            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <MessageSquare className="h-4 w-4 text-green-600" />
                <span className="text-sm font-medium text-gray-700">Reviews</span>
              </div>
              <div className="text-2xl font-bold text-green-600">{user._count.reviews}</div>
            </div>

            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Heart className="h-4 w-4 text-pink-600" />
                <span className="text-sm font-medium text-gray-700">Wishlist</span>
              </div>
              <div className="text-2xl font-bold text-pink-600">{user._count.wishlistItems}</div>
            </div>

            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 mb-1">
                <Settings className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium text-gray-700">Cart Items</span>
              </div>
              <div className="text-2xl font-bold text-purple-600">{user._count.cartItems}</div>
            </div>
          </div>

          {/* User Status */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-700">Account Status</h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className={`p-2 rounded ${user.emailVerified ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                Email: {user.emailVerified ? 'Verified' : 'Pending'}
              </div>
              <div className="p-2 rounded bg-blue-50 text-blue-700">
                Role: {user.role}
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="pt-2 border-t border-gray-100">
            <div className="text-xs text-gray-500">
              Last updated: {formatDate(user.updatedAt)}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-gray-50 border-t">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onEdit(user)}
                className="text-xs"
              >
                <Edit className="h-3 w-3 mr-1" />
                Edit
              </Button>

              {user.role !== 'admin' && (
                <Button
                  size="sm"
                  variant={user.emailVerified ? "outline" : "secondary"}
                  onClick={() => onToggleEmailVerification(user.id, user.emailVerified)}
                  className="text-xs"
                >
                  {user.emailVerified ? (
                    <>
                      <XCircle className="h-3 w-3 mr-1" />
                      Unverify
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verify
                    </>
                  )}
                </Button>
              )}

              {user.role !== 'admin' && (
                <select
                  value={user.role}
                  onChange={(e) => onUpdateRole(user.id, e.target.value)}
                  className="text-xs px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="user">User</option>
                  <option value="moderator">Moderator</option>
                </select>
              )}
            </div>

            {user.role !== 'admin' && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleDeleteClick}
                className="text-xs text-red-600 hover:text-red-700"
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </Card>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete User"
        itemName={user.name}
        loading={isDeleting}
      />
    </>
  );
} 
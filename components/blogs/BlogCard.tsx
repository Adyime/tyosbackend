'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff, 
  Star,
  Calendar,
  User,
  FileText,
  Tag,
  Globe
} from 'lucide-react';
import DeleteConfirmDialog from '../categories/DeleteConfirmDialog';

export interface Blog {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  coverImageId?: string;
  authorId: string;
  categoryId?: string;
  status: string;
  featured: boolean;
  tags: string[];
  metaTitle?: string;
  metaDescription?: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    name: string;
    email: string;
    image?: string;
  };
  category?: {
    id: string;
    name: string;
    slug: string;
    color?: string;
  };
  coverImage?: {
    id: string;
    filename: string;
    data: Buffer;
    mimeType: string;
  };
}

interface BlogCardProps {
  blog: Blog;
  onEdit: (blog: Blog) => void;
  onDelete: (blogId: string) => Promise<void>;
  onToggleStatus: (blogId: string, field: 'status' | 'featured', currentValue: any) => void;
  viewMode?: 'grid' | 'list';
}

export default function BlogCard({
  blog,
  onEdit,
  onDelete,
  onToggleStatus,
  viewMode = 'grid'
}: BlogCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(blog.id);
      setShowDeleteDialog(false);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Published</Badge>;
      case 'draft':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Draft</Badge>;
      case 'archived':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Archived</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">{status}</Badge>;
    }
  };

  const formatDate = (date: Date | undefined) => {
    if (!date) return 'Not published';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const truncateContent = (content: string, maxLength: number = 150) => {
    // Remove HTML tags for excerpt
    const textContent = content.replace(/<[^>]*>/g, '');
    if (textContent.length <= maxLength) return textContent;
    return textContent.substring(0, maxLength) + '...';
  };

  if (viewMode === 'list') {
    return (
      <>
        <Card className="p-4 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-semibold text-gray-900 truncate">
                  {blog.title}
                </h3>
                {getStatusBadge(blog.status)}
                {blog.featured && (
                  <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                    <Star className="h-3 w-3 mr-1" />
                    Featured
                  </Badge>
                )}
              </div>
              
              <div className="flex items-center gap-4 text-sm text-gray-500 mb-2">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  {blog.author.name}
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatDate(blog.publishedAt)}
                </div>
                <div className="flex items-center gap-1">
                  <Globe className="h-4 w-4" />
                  /{blog.slug}
                </div>
              </div>

              {blog.excerpt && (
                <p className="text-sm text-gray-600 mb-2">
                  {blog.excerpt}
                </p>
              )}

              {blog.tags.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  <Tag className="h-3 w-3 text-gray-400" />
                  {blog.tags.slice(0, 3).map((tag, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {blog.tags.length > 3 && (
                    <span className="text-xs text-gray-500">+{blog.tags.length - 3} more</span>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 ml-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleStatus(blog.id, 'featured', blog.featured)}
                className="shrink-0"
              >
                {blog.featured ? <Star className="h-4 w-4 fill-current" /> : <Star className="h-4 w-4" />}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleStatus(blog.id, 'status', blog.status)}
                className="shrink-0"
              >
                {blog.status === 'published' ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(blog)}
                className="shrink-0"
              >
                <Edit className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleDeleteClick}
                className="shrink-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>

        <DeleteConfirmDialog
          open={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          onConfirm={handleDeleteConfirm}
          loading={isDeleting}
          title="Delete Blog"
          description={`Are you sure you want to delete "${blog.title}"? This action cannot be undone.`}
        />
      </>
    );
  }

  // Grid view
  return (
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow">
        {blog.coverImageId && (
          <div className="aspect-video bg-gray-100 overflow-hidden">
            <img
              src={`/api/admin/blog-images/${blog.coverImageId}`}
              alt={blog.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        
        <div className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">
                {blog.title}
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                {getStatusBadge(blog.status)}
                {blog.featured && (
                  <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">
                    <Star className="h-3 w-3 mr-1" />
                    Featured
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {blog.excerpt ? (
            <p className="text-sm text-gray-600 mb-3 line-clamp-3">
              {blog.excerpt}
            </p>
          ) : (
            <p className="text-sm text-gray-600 mb-3 line-clamp-3">
              {truncateContent(blog.content)}
            </p>
          )}

          <div className="space-y-2 mb-4 text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              {blog.author.name}
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(blog.publishedAt)}
            </div>
            <div className="flex items-center gap-1">
              <Globe className="h-3 w-3" />
              /{blog.slug}
            </div>
          </div>

          {blog.tags.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap mb-4">
              <Tag className="h-3 w-3 text-gray-400" />
              {blog.tags.slice(0, 2).map((tag, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {blog.tags.length > 2 && (
                <span className="text-xs text-gray-500">+{blog.tags.length - 2}</span>
              )}
            </div>
          )}

          <div className="flex justify-between items-center pt-3 border-t border-gray-100">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleStatus(blog.id, 'featured', blog.featured)}
              >
                {blog.featured ? <Star className="h-4 w-4 fill-current" /> : <Star className="h-4 w-4" />}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleStatus(blog.id, 'status', blog.status)}
              >
                {blog.status === 'published' ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </Button>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(blog)}
              >
                <Edit className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleDeleteClick}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        loading={isDeleting}
        title="Delete Blog"
        description={`Are you sure you want to delete "${blog.title}"? This action cannot be undone.`}
      />
    </>
  );
}
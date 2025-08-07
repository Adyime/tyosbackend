'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  FolderOpen, 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff, 
  Image as ImageIcon,
  MoreVertical
} from 'lucide-react';
import { Category } from './CategoryForm';
import DeleteConfirmDialog from './DeleteConfirmDialog';

interface CategoryCardProps {
  category: Category;
  onEdit: (category: Category) => void;
  onDelete: (categoryId: string) => Promise<void>;
  onToggleStatus: (categoryId: string, currentStatus: boolean) => void;
  parentCategories: Category[];
}

export default function CategoryCard({
  category,
  onEdit,
  onDelete,
  onToggleStatus,
  parentCategories
}: CategoryCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const parentCategory = parentCategories.find(c => c.id === category.parentId);

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(category.id);
      setShowDeleteDialog(false);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 group">
      {/* Image Section */}
      <div className="aspect-video bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center relative overflow-hidden">
        {category.image ? (
          <img 
            src={category.image} 
            alt={category.name} 
            className="w-full h-full object-cover"
          />
        ) : (
          <FolderOpen className="h-12 w-12 text-slate-400" />
        )}
        
        {/* Overlay actions */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onEdit(category)}
            className="h-8 w-8 p-0"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => onToggleStatus(category.id, category.isActive)}
            className="h-8 w-8 p-0"
          >
            {category.isActive ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={handleDeleteClick}
            className="h-8 w-8 p-0"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Status badge */}
        <div className="absolute top-3 right-3">
          <Badge 
            variant={category.isActive ? "default" : "secondary"}
            className="text-xs"
          >
            {category.isActive ? 'Active' : 'Inactive'}
          </Badge>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-gray-900 dark:text-gray-100 truncate">
              {category.name}
            </h3>
            
            {/* Parent category indicator */}
            {parentCategory && (
              <p className="text-sm text-blue-600 dark:text-blue-400 mb-1">
                Subcategory of {parentCategory.name}
              </p>
            )}
            
            {/* Description */}
            {category.description && (
              <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-2 mt-1">
                {category.description}
              </p>
            )}
          </div>

          {/* Quick actions dropdown */}
          <div className="flex items-center gap-1 ml-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(category)}
              className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Stats section */}
        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-4">
          <div className="flex items-center gap-4">
            <span>{category._count?.products || 0} products</span>
            {category._count?.children !== undefined && category._count.children > 0 && (
              <span>{category._count.children} subcategories</span>
            )}
          </div>
          <span>Order: {category.sortOrder}</span>
        </div>

        {/* Footer with metadata */}
        <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Slug: {category.slug}</span>
            <span>{new Date(category.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        itemName={category.name}
        loading={isDeleting}
      />
    </Card>
  );
} 
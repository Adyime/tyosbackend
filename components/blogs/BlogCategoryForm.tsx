'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { Tag, Palette, Check } from 'lucide-react';

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogCategoryFormData {
  name: string;
  slug: string;
  description?: string;
  color?: string;
  isActive: boolean;
}

interface BlogCategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: BlogCategoryFormData) => Promise<void>;
  category?: BlogCategory | null;
  isLoading?: boolean;
}

const predefinedColors = [
  '#ef4444', // red
  '#f97316', // orange  
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#64748b', // slate
  '#f59e0b', // amber
];

export default function BlogCategoryForm({
  isOpen,
  onClose,
  onSubmit,
  category,
  isLoading = false
}: BlogCategoryFormProps) {
  const [formData, setFormData] = useState<BlogCategoryFormData>({
    name: '',
    slug: '',
    description: '',
    color: predefinedColors[0],
    isActive: true
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [customColor, setCustomColor] = useState('');
  const [showCustomColor, setShowCustomColor] = useState(false);

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        color: category.color || predefinedColors[0],
        isActive: category.isActive
      });
      if (category.color && !predefinedColors.includes(category.color)) {
        setCustomColor(category.color);
        setShowCustomColor(true);
      }
    } else {
      setFormData({
        name: '',
        slug: '',
        description: '',
        color: predefinedColors[0],
        isActive: true
      });
      setCustomColor('');
      setShowCustomColor(false);
    }
    setErrors({});
  }, [category, isOpen]);

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const handleNameChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      name: value,
      slug: !category ? generateSlug(value) : prev.slug // Only auto-generate slug for new categories
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Category name is required';
    }

    if (!formData.slug.trim()) {
      newErrors.slug = 'Slug is required';
    } else if (!/^[a-z0-9-]+$/.test(formData.slug)) {
      newErrors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = 'Description should be less than 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      const finalColor = showCustomColor && customColor 
        ? customColor 
        : formData.color;
      
      await onSubmit({
        ...formData,
        color: finalColor
      });
      onClose();
    } catch (error) {
      console.error('Form submission error:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5" />
            {category ? 'Edit Category' : 'Create New Category'}
          </DialogTitle>
          <DialogDescription>
            {category ? 'Update the category details below.' : 'Fill in the details to create a new blog category.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <Label htmlFor="name">Category Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Enter category name"
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && (
              <p className="text-sm text-red-500 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Slug */}
          <div>
            <Label htmlFor="slug">URL Slug *</Label>
            <Input
              id="slug"
              value={formData.slug}
              onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
              placeholder="url-friendly-slug"
              className={errors.slug ? 'border-red-500' : ''}
            />
            {errors.slug && (
              <p className="text-sm text-red-500 mt-1">{errors.slug}</p>
            )}
            <p className="text-sm text-gray-500 mt-1">
              URL: /blog/category/{formData.slug}
            </p>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description of the category (optional)"
              rows={3}
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && (
              <p className="text-sm text-red-500 mt-1">{errors.description}</p>
            )}
            <p className="text-sm text-gray-500 mt-1">
              {formData.description?.length || 0}/500 characters
            </p>
          </div>

          {/* Color */}
          <div>
            <Label className="flex items-center gap-1">
              <Palette className="h-4 w-4" />
              Category Color
            </Label>
            
            {/* Predefined Colors */}
            <div className="grid grid-cols-5 gap-2 mt-2">
              {predefinedColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                    formData.color === color && !showCustomColor
                      ? 'border-gray-900 scale-110' 
                      : 'border-gray-300 hover:border-gray-500'
                  }`}
                  style={{ backgroundColor: color }}
                  onClick={() => {
                    setFormData(prev => ({ ...prev, color }));
                    setShowCustomColor(false);
                  }}
                >
                  {formData.color === color && !showCustomColor && (
                    <Check className="h-4 w-4 text-white drop-shadow" />
                  )}
                </button>
              ))}
            </div>

            {/* Custom Color */}
            <div className="mt-3">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="customColor"
                  checked={showCustomColor}
                  onChange={(e) => setShowCustomColor(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="customColor" className="text-sm">
                  Use custom color
                </Label>
              </div>
              
              {showCustomColor && (
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="color"
                    value={customColor || '#000000'}
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="w-8 h-8 rounded border border-gray-300"
                  />
                  <Input
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    placeholder="#000000"
                    className="flex-1"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Active Status */}
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
              className="rounded border-gray-300"
            />
            <Label htmlFor="isActive">
              Active Category
            </Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isLoading}
              className="min-w-[100px]"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  {category ? 'Updating...' : 'Creating...'}
                </div>
              ) : (
                category ? 'Update Category' : 'Create Category'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
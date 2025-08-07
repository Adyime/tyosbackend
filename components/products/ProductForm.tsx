'use client';

import React, { useState, useEffect, useRef } from 'react';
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
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Upload, X, Star, Package } from 'lucide-react';

export interface ProductFormData {
  name: string;
  description: string;
  sku: string;
  price: number;
  comparePrice?: number;
  costPrice?: number;
  stock: number;
  lowStock: number;
  categoryId: string;
  isActive: boolean;
  isFeatured: boolean;
  weight?: number;
  tags: string[];
  metaTitle?: string;
  metaDesc?: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  comparePrice?: number;
  costPrice?: number;
  stock: number;
  lowStock: number;
  slug: string;
  isActive: boolean;
  isFeatured: boolean;
  weight?: number;
  categoryId: string;
  tags: string[];
  metaTitle?: string;
  metaDesc?: string;
  createdAt: string;
  updatedAt: string;
  images: ProductImage[];
  category: {
    id: string;
    name: string;
  };
  _count?: {
    orderItems: number;
    wishlistItems: number;
  };
}

export interface ProductImage {
  id: string;
  imageData: string; // base64 or URL
  altText?: string;
  sortOrder: number;
}

export interface Category {
  id: string;
  name: string;
}

interface ProductFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: ProductFormData, images?: File[], removedImageIds?: string[]) => Promise<void>;
  product?: Product;
  categories: Category[];
  loading?: boolean;
}

export default function ProductForm({
  open,
  onClose,
  onSubmit,
  product,
  categories,
  loading = false
}: ProductFormProps) {
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    sku: '',
    price: 0,
    stock: 0,
    lowStock: 5,
    categoryId: '',
    isActive: true,
    isFeatured: false,
    tags: [],
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'basic' | 'pricing' | 'inventory' | 'seo'>('basic');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate slug from name
  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  // Generate SKU from name
  const generateSKU = (name: string) => {
    return name
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, '')
      .replace(/\s+/g, '-')
      .substring(0, 20);
  };

  // Reset form when dialog opens/closes or product changes
  useEffect(() => {
    if (open) {
      if (product) {
        setFormData({
          name: product.name,
          description: product.description,
          sku: product.sku,
          price: product.price,
          comparePrice: product.comparePrice,
          costPrice: product.costPrice,
          stock: product.stock,
          lowStock: product.lowStock,
          categoryId: product.categoryId,
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          weight: product.weight,
          tags: product.tags,
          metaTitle: product.metaTitle,
          metaDesc: product.metaDesc,
        });
        // Set existing images
        setExistingImages(product.images || []);
        setImageFiles([]);
        setImagePreviews([]);
        setRemovedImageIds([]);
      } else {
        setFormData({
          name: '',
          description: '',
          sku: '',
          price: 0,
          stock: 0,
          lowStock: 5,
          categoryId: '',
          isActive: true,
          isFeatured: false,
          tags: [],
        });
        setExistingImages([]);
        setImageFiles([]);
        setImagePreviews([]);
        setRemovedImageIds([]);
      }
      setErrors({});
      setActiveTab('basic');
    } else {
      setFormData({
        name: '',
        description: '',
        sku: '',
        price: 0,
        stock: 0,
        lowStock: 5,
        categoryId: '',
        isActive: true,
        isFeatured: false,
        tags: [],
      });
      setExistingImages([]);
      setImageFiles([]);
      setImagePreviews([]);
      setRemovedImageIds([]);
      setTagInput('');
      setErrors({});
    }
  }, [open, product]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required';
    } else if (formData.name.length > 200) {
      newErrors.name = 'Name must be less than 200 characters';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.sku.trim()) {
      newErrors.sku = 'SKU is required';
    } else if (formData.sku.length > 50) {
      newErrors.sku = 'SKU must be less than 50 characters';
    }

    if (formData.price <= 0) {
      newErrors.price = 'Price must be greater than 0';
    }

    if (formData.stock < 0) {
      newErrors.stock = 'Stock must be positive';
    }

    if (formData.lowStock < 0) {
      newErrors.lowStock = 'Low stock threshold must be positive';
    }

    if (!formData.categoryId) {
      newErrors.categoryId = 'Category is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Validate files
    const validFiles = files.filter(file => {
      if (file.size > 20 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, images: `${file.name} is too large (max 20MB)` }));
        return false;
      }
      if (!file.type.startsWith('image/')) {
        setErrors(prev => ({ ...prev, images: `${file.name} is not a valid image` }));
        return false;
      }
      return true;
    });

    const totalImages = existingImages.length - removedImageIds.length + imageFiles.length + validFiles.length;
    if (totalImages > 10) {
      setErrors(prev => ({ ...prev, images: 'Maximum 10 images allowed' }));
      return;
    }

    setImageFiles(prev => [...prev, ...validFiles]);
    
    // Create previews
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        const result = e.target?.result;
        if (typeof result === 'string') {
          setImagePreviews(prev => [...prev, result]);
        }
      };
      reader.readAsDataURL(file);
    });

    // Clear error if successful
    setErrors(prev => ({ ...prev, images: '' }));
  };

  const removeExistingImage = (imageId: string) => {
    setRemovedImageIds(prev => [...prev, imageId]);
  };

  const removeNewImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(
        formData, 
        imageFiles.length > 0 ? imageFiles : undefined,
        removedImageIds.length > 0 ? removedImageIds : undefined
      );
      onClose();
    } catch (error) {
      setErrors(prev => ({ 
        ...prev, 
        submit: error instanceof Error ? error.message : 'An error occurred' 
      }));
    }
  };

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: Package },
    { id: 'pricing', label: 'Pricing', icon: Star },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'seo', label: 'SEO', icon: Package },
  ];

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {product ? 'Edit Product' : 'Add New Product'}
          </DialogTitle>
          <DialogDescription>
            {product 
              ? 'Update the product information below.' 
              : 'Create a new product for your catalog.'
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Tab Navigation */}
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as 'basic' | 'pricing' | 'inventory' | 'seo')}
                  className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          {activeTab === 'basic' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name *</Label>
                  <Input
                    id="name"
                    placeholder="iPhone 15 Pro, MacBook Air, etc."
                    value={formData.name}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        name: value,
                        sku: prev.sku || generateSKU(value)
                      }));
                    }}
                    className={errors.name ? 'border-red-500' : ''}
                  />
                  {formData.name && (
                    <p className="text-xs text-gray-500">
                      Slug: {generateSlug(formData.name)}
                    </p>
                  )}
                  {errors.name && (
                    <p className="text-red-500 text-sm">{errors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sku">SKU *</Label>
                  <Input
                    id="sku"
                    placeholder="IPH15P-128-TIT"
                    value={formData.sku}
                    onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                    className={errors.sku ? 'border-red-500' : ''}
                  />
                  {errors.sku && (
                    <p className="text-red-500 text-sm">{errors.sku}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="categoryId">Category *</Label>
                  <Select 
                    value={formData.categoryId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: value }))}
                  >
                    <SelectTrigger className={errors.categoryId ? 'border-red-500' : ''}>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.categoryId && (
                    <p className="text-red-500 text-sm">{errors.categoryId}</p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea 
                    id="description"
                    placeholder="Detailed product description..."
                    className={`min-h-[120px] ${errors.description ? 'border-red-500' : ''}`}
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                  {errors.description && (
                    <p className="text-red-500 text-sm">{errors.description}</p>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label className="text-base">Product Status</Label>
                    <p className="text-xs text-gray-500">
                      Active products are visible to customers
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label className="text-base">Featured Product</Label>
                    <p className="text-xs text-gray-500">
                      Featured products are highlighted on homepage
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData(prev => ({ ...prev, isFeatured: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="999.99"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                    className={errors.price ? 'border-red-500' : ''}
                  />
                  {errors.price && (
                    <p className="text-red-500 text-sm">{errors.price}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comparePrice">Compare Price</Label>
                  <Input
                    id="comparePrice"
                    type="number"
                    step="0.01"
                    placeholder="1099.99"
                    value={formData.comparePrice || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, comparePrice: parseFloat(e.target.value) || undefined }))}
                  />
                  <p className="text-xs text-gray-500">
                    Shows as strikethrough price for discounts
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="costPrice">Cost Price</Label>
                  <Input
                    id="costPrice"
                    type="number"
                    step="0.01"
                    placeholder="650.00"
                    value={formData.costPrice || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, costPrice: parseFloat(e.target.value) || undefined }))}
                  />
                  <p className="text-xs text-gray-500">
                    Internal cost for profit margin calculations
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.001"
                    placeholder="0.187"
                    value={formData.weight || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, weight: parseFloat(e.target.value) || undefined }))}
                  />
                  <p className="text-xs text-gray-500">
                    Used for shipping calculations
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="stock">Stock Quantity *</Label>
                  <Input
                    id="stock"
                    type="number"
                    placeholder="25"
                    value={formData.stock}
                    onChange={(e) => setFormData(prev => ({ ...prev, stock: parseInt(e.target.value) || 0 }))}
                    className={errors.stock ? 'border-red-500' : ''}
                  />
                  {errors.stock && (
                    <p className="text-red-500 text-sm">{errors.stock}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lowStock">Low Stock Threshold</Label>
                  <Input
                    id="lowStock"
                    type="number"
                    placeholder="5"
                    value={formData.lowStock}
                    onChange={(e) => setFormData(prev => ({ ...prev, lowStock: parseInt(e.target.value) || 5 }))}
                    className={errors.lowStock ? 'border-red-500' : ''}
                  />
                  <p className="text-xs text-gray-500">
                    Alert when stock falls below this level
                  </p>
                  {errors.lowStock && (
                    <p className="text-red-500 text-sm">{errors.lowStock}</p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Product Tags</Label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.tags.map((tag, index) => (
                      <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm flex items-center gap-1">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      placeholder="smartphone, apple, premium..."
                    />
                    <Button type="button" onClick={addTag} variant="outline">Add</Button>
                  </div>
                  <p className="text-xs text-gray-500">
                    Tags help customers find your products
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'seo' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="metaTitle">Meta Title</Label>
                <Input
                  id="metaTitle"
                  placeholder="iPhone 15 Pro - Premium Smartphone"
                  value={formData.metaTitle || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, metaTitle: e.target.value }))}
                />
                <p className="text-xs text-gray-500">
                  Appears in search engine results (recommended: 50-60 characters)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="metaDesc">Meta Description</Label>
                <Textarea 
                  id="metaDesc"
                  placeholder="Experience the latest iPhone with advanced features and titanium design..."
                  className="min-h-[80px]"
                  value={formData.metaDesc || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, metaDesc: e.target.value }))}
                />
                <p className="text-xs text-gray-500">
                  Brief description for search engines (recommended: 150-160 characters)
                </p>
              </div>
            </div>
          )}

          {/* Product Images - Always visible */}
          <div className="space-y-4 border-t pt-6">
            <Label>Product Images</Label>
            <div>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-2 w-full"
                >
                  <Upload className="h-8 w-8 text-gray-400" />
                  <p className="text-sm text-gray-600">Click to upload images or drag and drop</p>
                  <p className="text-xs text-gray-500">Maximum 10 images, 20MB each</p>
                </button>
              </div>
              
              {(existingImages.length > 0 || imagePreviews.length > 0) && (
                <div className="grid grid-cols-5 gap-4 mt-4">
                  {/* Existing Images */}
                  {existingImages
                    .filter(img => !removedImageIds.includes(img.id))
                    .map((image) => (
                    <div key={`existing-${image.id}`} className="relative">
                      <img 
                        src={image.imageData} 
                        alt={image.altText || `Product image`} 
                        className="w-full aspect-square object-cover rounded border"
                      />
                      <button
                        type="button"
                        onClick={() => removeExistingImage(image.id)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="absolute bottom-1 left-1 bg-black bg-opacity-50 text-white text-xs px-1 rounded">
                        Existing
                      </div>
                    </div>
                  ))}
                  
                  {/* New Image Previews */}
                  {imagePreviews.map((preview, index) => (
                    <div key={`new-${index}`} className="relative">
                      <img 
                        src={preview} 
                        alt={`New image ${index + 1}`} 
                        className="w-full aspect-square object-cover rounded border"
                      />
                      <button
                        type="button"
                        onClick={() => removeNewImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="absolute bottom-1 left-1 bg-green-500 text-white text-xs px-1 rounded">
                        New
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {errors.images && (
                <p className="text-red-500 text-sm mt-2">{errors.images}</p>
              )}
            </div>
          </div>

          {errors.submit && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-600 text-sm">{errors.submit}</p>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
} 
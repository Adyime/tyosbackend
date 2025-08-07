'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff, 
  Star,
  AlertTriangle,
  ShoppingCart,
  Heart,
  DollarSign
} from 'lucide-react';
import { Product } from './ProductForm';
import DeleteConfirmDialog from '../categories/DeleteConfirmDialog';

interface ProductCardProps {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (productId: string) => Promise<void>;
  onToggleStatus: (productId: string, field: 'isActive' | 'isFeatured', currentValue: boolean) => void;
  viewMode?: 'grid' | 'list';
}

export default function ProductCard({
  product,
  onEdit,
  onDelete,
  onToggleStatus,
  viewMode = 'grid'
}: ProductCardProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(product.id);
      setShowDeleteDialog(false);
    } catch (error) {
      // Error handling is done in the parent component
    } finally {
      setIsDeleting(false);
    }
  };

  const isLowStock = product.stock <= product.lowStock;
  const hasDiscount = product.comparePrice && product.comparePrice > product.price;
  const discountPercentage = hasDiscount 
    ? Math.round(((Number(product.comparePrice) - Number(product.price)) / Number(product.comparePrice)) * 100)
    : 0;

  if (viewMode === 'list') {
    return (
      <>
        <Card className="overflow-hidden hover:shadow-md transition-shadow">
          <div className="p-4">
            <div className="flex items-center gap-4">
              {/* Image */}
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden">
                  {product.images.length > 0 ? (
                    <img 
                      src={product.images[0].imageData} 
                      alt={product.images[0].altText || product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="h-8 w-8 text-gray-400" />
                  )}
                </div>
              </div>

              {/* Product Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                    <p className="text-sm text-gray-600 truncate">SKU: {product.sku}</p>
                    <p className="text-sm text-blue-600">{product.category.name}</p>
                  </div>
                  
                  <div className="flex items-center gap-2 ml-4">
                    {product.isFeatured && (
                      <Star className="h-4 w-4 text-yellow-500 fill-current" />
                    )}
                    {isLowStock && (
                      <Badge variant="destructive" className="text-xs">
                        Low Stock
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="font-bold text-lg">₹{product.price}</span>
                      {hasDiscount && (
                        <span className="text-sm text-gray-500 line-through">
                          ₹{product.comparePrice}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Package className="h-4 w-4" />
                      <span className={isLowStock ? 'text-red-600 font-medium' : ''}>
                        {product.stock}
                      </span>
                    </div>

                    {product._count && (
                      <div className="flex items-center gap-3 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <ShoppingCart className="h-4 w-4" />
                          <span>{product._count.orderItems}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Heart className="h-4 w-4" />
                          <span>{product._count.wishlistItems}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Badge variant={product.isActive ? "default" : "secondary"} className="text-xs">
                      {product.isActive ? 'Active' : 'Inactive'}
                    </Badge>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onToggleStatus(product.id, 'isActive', product.isActive)}
                      className="h-8 w-8 p-0"
                    >
                      {product.isActive ? (
                        <Eye className="h-4 w-4 text-green-600" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onToggleStatus(product.id, 'isFeatured', product.isFeatured)}
                      className="h-8 w-8 p-0"
                    >
                      <Star className={`h-4 w-4 ${product.isFeatured ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(product)}
                      className="h-8 w-8 p-0"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDeleteClick}
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <DeleteConfirmDialog
          open={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          onConfirm={handleDeleteConfirm}
          title="Delete Product"
          itemName={product.name}
          loading={isDeleting}
        />
      </>
    );
  }

  // Grid view
  return (
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-200 group">
        {/* Image Section */}
        <div className="aspect-square bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center relative overflow-hidden">
          {product.images.length > 0 ? (
            <img 
              src={product.images[0].imageData} 
              alt={product.images[0].altText || product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <Package className="h-12 w-12 text-slate-400" />
          )}
          
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {product.isFeatured && (
              <Badge className="bg-yellow-500 text-white">
                <Star className="h-3 w-3 mr-1 fill-current" />
                Featured
              </Badge>
            )}
            {hasDiscount && (
              <Badge className="bg-red-500 text-white">
                -{discountPercentage}%
              </Badge>
            )}
          </div>

          <div className="absolute top-3 right-3">
            {isLowStock && (
              <Badge variant="destructive" className="text-xs">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Low Stock
              </Badge>
            )}
          </div>
          
          {/* Overlay actions */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onEdit(product)}
              className="h-8 w-8 p-0"
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onToggleStatus(product.id, 'isActive', product.isActive)}
              className="h-8 w-8 p-0"
            >
              {product.isActive ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onToggleStatus(product.id, 'isFeatured', product.isFeatured)}
              className="h-8 w-8 p-0"
            >
              <Star className={`h-4 w-4 ${product.isFeatured ? 'fill-current' : ''}`} />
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
          <div className="absolute bottom-3 right-3">
            <Badge 
              variant={product.isActive ? "default" : "secondary"}
              className="text-xs"
            >
              {product.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-4">
          <div className="mb-3">
            <h3 className="font-semibold text-lg text-gray-900 dark:text-gray-100 line-clamp-2 mb-1">
              {product.name}
            </h3>
            
            <p className="text-sm text-blue-600 dark:text-blue-400 mb-1">
              {product.category.name}
            </p>
            
            <p className="text-xs text-gray-500 mb-2">
              SKU: {product.sku}
            </p>
          </div>

          {/* Pricing */}
          <div className="mb-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl font-bold text-gray-900 dark:text-gray-100">
                ₹{product.price}
              </span>
              {hasDiscount && (
                <span className="text-sm text-gray-500 line-through">
                  ₹{product.comparePrice}
                </span>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 mb-3">
            <div className="flex items-center gap-3">
              <span className={isLowStock ? 'text-red-600 font-medium' : ''}>
                Stock: {product.stock}
              </span>
              {product._count && (
                <>
                  <span>Orders: {product._count.orderItems}</span>
                  <span>♡ {product._count.wishlistItems}</span>
                </>
              )}
            </div>
          </div>

          {/* Tags */}
          {product.tags.length > 0 && (
            <div className="mb-3">
              <div className="flex flex-wrap gap-1">
                {product.tags.slice(0, 3).map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
                {product.tags.length > 3 && (
                  <Badge variant="outline" className="text-xs">
                    +{product.tags.length - 3}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Footer with metadata */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Created: {new Date(product.createdAt).toLocaleDateString()}</span>
              <span>Updated: {new Date(product.updatedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </Card>

      <DeleteConfirmDialog
        open={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Product"
        itemName={product.name}
        loading={isDeleting}
      />
    </>
  );
} 
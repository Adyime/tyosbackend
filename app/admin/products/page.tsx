'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  SortAsc,
  SortDesc,
  Package,
  Loader2,
  RefreshCw,
  Filter,
  AlertTriangle,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Star,
  DollarSign,
  Hash
} from 'lucide-react';

// Import modular components
import ProductForm, { ProductFormData, Product, Category } from '@/components/products/ProductForm';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'featured' | 'low-stock'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'stock' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const itemsPerPage = 12;

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [currentPage, searchTerm, filterCategory, filterStatus]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(filterCategory !== 'all' && { categoryId: filterCategory }),
        ...(filterStatus === 'active' && { isActive: 'true' }),
        ...(filterStatus === 'inactive' && { isActive: 'false' }),
        ...(filterStatus === 'featured' && { isFeatured: 'true' }),
        ...(filterStatus === 'low-stock' && { lowStock: 'true' }),
      });

      const response = await fetch(`/api/admin/products?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }

      const data = await response.json();
      setProducts(data.products || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotalProducts(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch products:', error);
      toast.error('Failed to load products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/admin/categories');
      
      if (!response.ok) {
        throw new Error('Failed to fetch categories');
      }

      const data = await response.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const filteredAndSortedProducts = products
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'stock':
          comparison = a.stock - b.stock;
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

  const handleCreateProduct = async (data: ProductFormData, images?: File[], removedImageIds?: string[]) => {
    try {
      setFormLoading(true);

      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('description', data.description);
      formData.append('sku', data.sku);
      formData.append('price', data.price.toString());
      if (data.comparePrice) formData.append('comparePrice', data.comparePrice.toString());
      if (data.costPrice) formData.append('costPrice', data.costPrice.toString());
      formData.append('stock', data.stock.toString());
      formData.append('lowStock', data.lowStock.toString());
      formData.append('categoryId', data.categoryId);
      formData.append('isActive', data.isActive.toString());
      formData.append('isFeatured', data.isFeatured.toString());
      if (data.weight) formData.append('weight', data.weight.toString());
      if (data.tags.length > 0) formData.append('tags', data.tags.join(','));
      if (data.metaTitle) formData.append('metaTitle', data.metaTitle);
      if (data.metaDesc) formData.append('metaDesc', data.metaDesc);

      // Add images
      if (images && images.length > 0) {
        images.forEach((image, index) => {
          formData.append('images', image);
        });
      }

      const response = await fetch('/api/admin/products', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create product');
      }

      const newProduct = await response.json();
      setProducts(prev => [newProduct, ...prev]);
      setTotalProducts(prev => prev + 1);
      toast.success('Product created successfully');
      setIsFormOpen(false);
    } catch (error) {
      console.error('Failed to create product:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create product');
      throw error;
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateProduct = async (data: ProductFormData, images?: File[], removedImageIds?: string[]) => {
    if (!editingProduct) return;

    try {
      setFormLoading(true);

      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('description', data.description);
      formData.append('sku', data.sku);
      formData.append('price', data.price.toString());
      if (data.comparePrice) formData.append('comparePrice', data.comparePrice.toString());
      if (data.costPrice) formData.append('costPrice', data.costPrice.toString());
      formData.append('stock', data.stock.toString());
      formData.append('lowStock', data.lowStock.toString());
      formData.append('categoryId', data.categoryId);
      formData.append('isActive', data.isActive.toString());
      formData.append('isFeatured', data.isFeatured.toString());
      if (data.weight) formData.append('weight', data.weight.toString());
      if (data.tags.length > 0) formData.append('tags', data.tags.join(','));
      if (data.metaTitle) formData.append('metaTitle', data.metaTitle);
      if (data.metaDesc) formData.append('metaDesc', data.metaDesc);

      // Add images if provided
      if (images && images.length > 0) {
        images.forEach((image, index) => {
          formData.append('images', image);
        });
      }

      // Add removed image IDs if provided
      if (removedImageIds && removedImageIds.length > 0) {
        formData.append('removedImageIds', removedImageIds.join(','));
      }

      const response = await fetch(`/api/admin/products/${editingProduct.id}`, {
        method: 'PUT',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update product');
      }

      const updatedProduct = await response.json();
      setProducts(prev => prev.map(prod => 
        prod.id === editingProduct.id ? updatedProduct : prod
      ));
      toast.success('Product updated successfully');
      setIsFormOpen(false);
      setEditingProduct(null);
    } catch (error) {
      console.error('Failed to update product:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update product');
      throw error;
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete product');
      }

      setProducts(prev => prev.filter(prod => prod.id !== productId));
      setTotalProducts(prev => prev - 1);
      toast.success('Product deleted successfully');
    } catch (error) {
      console.error('Failed to delete product:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete product');
    }
  };

  const handleToggleStatus = async (productId: string, field: 'isActive' | 'isFeatured', currentValue: boolean) => {
    try {
      // Find the product to get its current data
      const product = products.find(prod => prod.id === productId);
      if (!product) {
        toast.error('Product not found');
        return;
      }

      const formData = new FormData();
      formData.append('name', product.name);
      formData.append('description', product.description);
      formData.append('sku', product.sku);
      formData.append('price', product.price.toString());
      if (product.comparePrice) formData.append('comparePrice', product.comparePrice.toString());
      if (product.costPrice) formData.append('costPrice', product.costPrice.toString());
      formData.append('stock', product.stock.toString());
      formData.append('lowStock', product.lowStock.toString());
      formData.append('categoryId', product.categoryId);
      formData.append('isActive', (field === 'isActive' ? !currentValue : product.isActive).toString());
      formData.append('isFeatured', (field === 'isFeatured' ? !currentValue : product.isFeatured).toString());
      if (product.weight) formData.append('weight', product.weight.toString());
      if (product.tags.length > 0) formData.append('tags', product.tags.join(','));
      if (product.metaTitle) formData.append('metaTitle', product.metaTitle);
      if (product.metaDesc) formData.append('metaDesc', product.metaDesc);

      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'PUT',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update product status');
      }

      const updatedProduct = await response.json();
      setProducts(prev => prev.map(prod => 
        prod.id === productId ? updatedProduct : prod
      ));
      
      const action = field === 'isActive' 
        ? (!currentValue ? 'activated' : 'deactivated')
        : (!currentValue ? 'featured' : 'unfeatured');
      
      toast.success(`Product ${action}`);
    } catch (error) {
      console.error('Failed to toggle product status:', error);
      toast.error('Failed to update product status');
    }
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (data: ProductFormData, images?: File[], removedImageIds?: string[]) => {
    if (editingProduct) {
      await handleUpdateProduct(data, images, removedImageIds);
    } else {
      await handleCreateProduct(data, images, removedImageIds);
    }
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    fetchProducts();
  };

  const getStatusBadge = (product: Product) => {
    const badges = [];
    
    if (product.isFeatured) {
      badges.push(<Badge key="featured" variant="default" className="flex items-center gap-1"><Star className="h-3 w-3" />Featured</Badge>);
    }
    
    if (product.isActive) {
      badges.push(<Badge key="active" variant="secondary">Active</Badge>);
    } else {
      badges.push(<Badge key="inactive" variant="outline">Inactive</Badge>);
    }
    
    if (product.stock <= product.lowStock) {
      badges.push(<Badge key="low-stock" variant="destructive" className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Low Stock</Badge>);
    }
    
    return <div className="flex flex-wrap gap-1">{badges}</div>;
  };

  const formatPrice = (price: number, comparePrice?: number) => {
    return (
      <div className="flex flex-col">
        <span className="font-semibold">₹{price}</span>
        {comparePrice && comparePrice > price && (
          <span className="text-sm text-gray-500 line-through">₹{comparePrice}</span>
        )}
      </div>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.name || 'Unknown';
  };

  // Count products by status
  const activeProducts = products.filter(p => p.isActive).length;
  const inactiveProducts = products.filter(p => !p.isActive).length;
  const featuredProducts = products.filter(p => p.isFeatured).length;
  const lowStockProducts = products.filter(p => p.stock <= p.lowStock).length;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Products</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage your product catalog and inventory
          </p>
          {totalProducts > 0 && (
            <div className="flex items-center gap-4 mt-2 text-sm">
              <span className="text-gray-500">{totalProducts} total products</span>
              <span className="text-green-600">{activeProducts} active</span>
              <span className="text-gray-500">{inactiveProducts} inactive</span>
              <span className="text-yellow-600">{featuredProducts} featured</span>
              {lowStockProducts > 0 && (
                <span className="text-red-600 flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4" />
                  {lowStockProducts} low stock
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button onClick={handleAddNew} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Filters and Search */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search products by name, SKU, or description..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1); // Reset to first page when searching
              }}
              className="pl-10"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={filterCategory} onValueChange={(value: string) => setFilterCategory(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
              {categories.map(category => (
                  <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={filterStatus} onValueChange={(value: typeof filterStatus) => setFilterStatus(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="low-stock">Low Stock</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={(value: typeof sortBy) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">Created Date</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="price">Price</SelectItem>
                <SelectItem value="stock">Stock</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            >
              {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </Card>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      )}

      {/* Products Table */}
      {!loading && (
        <>
          {filteredAndSortedProducts.length > 0 ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {product.images && product.images.length > 0 ? (
                            <img
                              src={product.images[0].imageData}
                              alt={product.images[0].altText || product.name}
                              className="h-12 w-12 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="h-12 w-12 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                              <Package className="h-6 w-6 text-gray-400" />
                            </div>
                          )}
                          <div>
                            <div className="font-medium">{product.name}</div>
                            {product.description && (
                              <div className="text-sm text-gray-500 truncate max-w-[200px]">
                                {product.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                          {product.sku}
                        </code>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{getCategoryName(product.categoryId)}</span>
                      </TableCell>
                      <TableCell>
                        {formatPrice(product.price, product.comparePrice)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={product.stock <= product.lowStock ? 'text-red-600 font-medium' : ''}>
                            {product.stock}
                          </span>
                          {product.stock <= product.lowStock && (
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(product)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-500">
                          {formatDate(product.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(product.id, 'isFeatured', product.isFeatured)}
                            className="h-8 w-8 p-0"
                            title={product.isFeatured ? 'Remove from featured' : 'Add to featured'}
                          >
                            <Star className={`h-4 w-4 ${product.isFeatured ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(product.id, 'isActive', product.isActive)}
                            className="h-8 w-8 p-0"
                          >
                            {product.isActive ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(product)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ) : (
        <Card className="p-12 text-center">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">
                No products found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
            {searchTerm || filterCategory !== 'all' || filterStatus !== 'all'
              ? 'Try adjusting your search or filters' 
              : 'Get started by adding your first product'}
          </p>
          {!searchTerm && filterCategory === 'all' && filterStatus === 'all' && (
                <Button onClick={handleAddNew} size="lg">
                  <Plus className="h-5 w-5 mr-2" />
                  Add Your First Product
            </Button>
          )}
        </Card>
      )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalProducts)} of {totalProducts} products
              </p>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <div className="flex items-center space-x-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(page => 
                      page === 1 || 
                      page === totalPages || 
                      Math.abs(page - currentPage) <= 2
                    )
                    .map((page, index, array) => (
                      <div key={page} className="flex items-center">
                        {index > 0 && array[index - 1] !== page - 1 && (
                          <span className="px-2 text-gray-400">...</span>
                        )}
                        <Button
                          variant={currentPage === page ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </Button>
              </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
          </div>
          )}
        </>
      )}

      {/* Product Form Modal */}
      <ProductForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleFormSubmit}
        product={editingProduct || undefined}
        categories={categories}
        loading={formLoading}
      />
    </div>
  );
} 
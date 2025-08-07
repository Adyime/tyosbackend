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
  Loader2,
  RefreshCw,
  Ticket,
  TrendingUp,
  Users,
  AlertTriangle,
  Clock,
  CheckCircle,
  Percent,
  DollarSign,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Calendar
} from 'lucide-react';

// Import modular components
import CouponForm, { CouponFormData, Coupon } from '@/components/coupons/CouponForm';

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'PERCENTAGE' | 'FIXED'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'expired' | 'scheduled'>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'value' | 'usageCount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCoupons, setTotalCoupons] = useState(0);
  const itemsPerPage = 12;

  useEffect(() => {
    fetchCoupons();
  }, [currentPage, searchTerm, filterType, filterStatus]);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(filterType !== 'all' && { type: filterType }),
        ...(filterStatus === 'active' && { isActive: 'true' }),
        ...(filterStatus === 'inactive' && { isActive: 'false' }),
      });

      const response = await fetch(`/api/admin/coupons?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch coupons');
      }

      const data = await response.json();
      setCoupons(data.coupons || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotalCoupons(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch coupons:', error);
      toast.error('Failed to load coupons');
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredAndSortedCoupons = coupons
    .filter(coupon => {
      // Additional client-side filtering for complex statuses
      const now = new Date();
      const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < now;
      const isScheduled = coupon.startsAt && new Date(coupon.startsAt) > now;

      if (filterStatus === 'expired') return isExpired;
      if (filterStatus === 'scheduled') return isScheduled;
      
      return true;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'value':
          comparison = a.value - b.value;
          break;
        case 'usageCount':
          comparison = a.usageCount - b.usageCount;
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

  const handleCreateCoupon = async (data: CouponFormData) => {
    try {
      setFormLoading(true);

      const response = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create coupon');
      }

      const newCoupon = await response.json();
      setCoupons(prev => [newCoupon, ...prev]);
      setTotalCoupons(prev => prev + 1);
      toast.success('Coupon created successfully');
      setIsFormOpen(false);
    } catch (error) {
      console.error('Failed to create coupon:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create coupon');
      throw error;
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateCoupon = async (data: CouponFormData) => {
    if (!editingCoupon) return;

    try {
      setFormLoading(true);

      const response = await fetch(`/api/admin/coupons/${editingCoupon.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update coupon');
      }

      const updatedCoupon = await response.json();
      setCoupons(prev => prev.map(coupon => 
        coupon.id === editingCoupon.id ? updatedCoupon : coupon
      ));
      toast.success('Coupon updated successfully');
      setIsFormOpen(false);
      setEditingCoupon(null);
    } catch (error) {
      console.error('Failed to update coupon:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update coupon');
      throw error;
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return;

    try {
      const response = await fetch(`/api/admin/coupons/${couponId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete coupon');
      }

      setCoupons(prev => prev.filter(coupon => coupon.id !== couponId));
      setTotalCoupons(prev => prev - 1);
      toast.success('Coupon deleted successfully');
    } catch (error) {
      console.error('Failed to delete coupon:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete coupon');
    }
  };

  const handleToggleStatus = async (couponId: string, currentStatus: boolean) => {
    try {
      // Find the coupon to get its current data
      const coupon = coupons.find(c => c.id === couponId);
      if (!coupon) {
        toast.error('Coupon not found');
        return;
      }

      const response = await fetch(`/api/admin/coupons/${couponId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...coupon,
          isActive: !currentStatus,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update coupon status');
      }

      const updatedCoupon = await response.json();
      setCoupons(prev => prev.map(c => 
        c.id === couponId ? updatedCoupon : c
      ));
      
      toast.success(`Coupon ${!currentStatus ? 'activated' : 'deactivated'}`);
    } catch (error) {
      console.error('Failed to toggle coupon status:', error);
      toast.error('Failed to update coupon status');
    }
  };

  const handleEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setIsFormOpen(true);
  };

  const handleAddNew = () => {
    setEditingCoupon(null);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (data: CouponFormData) => {
    if (editingCoupon) {
      await handleUpdateCoupon(data);
    } else {
      await handleCreateCoupon(data);
    }
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    fetchCoupons();
  };

  const copyCouponCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Coupon code copied to clipboard');
  };

  const getStatusBadge = (coupon: Coupon) => {
    const now = new Date();
    const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < now;
    const isScheduled = coupon.startsAt && new Date(coupon.startsAt) > now;

    if (isExpired) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    if (isScheduled) {
      return <Badge variant="secondary">Scheduled</Badge>;
    }
    if (coupon.isActive) {
      return <Badge variant="default">Active</Badge>;
    }
    return <Badge variant="outline">Inactive</Badge>;
  };

  const formatDate = (date: string | null | undefined) => {
    if (!date) return 'No limit';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatValue = (coupon: Coupon) => {
    if (coupon.type === 'PERCENTAGE') {
      return `${coupon.value}%`;
    }
    return `₹${coupon.value}`;
  };

  // Count coupons by status
  const now = new Date();
  const activeCoupons = coupons.filter(c => c.isActive && (!c.expiresAt || new Date(c.expiresAt) > now)).length;
  const inactiveCoupons = coupons.filter(c => !c.isActive).length;
  const expiredCoupons = coupons.filter(c => c.expiresAt && new Date(c.expiresAt) < now).length;
  const scheduledCoupons = coupons.filter(c => c.startsAt && new Date(c.startsAt) > now).length;
  const totalUsage = coupons.reduce((sum, c) => sum + (Number(c.usageCount) || 0), 0);
  const percentageCoupons = coupons.filter(c => c.type === 'PERCENTAGE').length;
  const fixedCoupons = coupons.filter(c => c.type === 'FIXED').length;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Coupons</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage discount coupons and promotional codes
          </p>
          {totalCoupons > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-gray-500" />
                <span className="text-gray-500">{totalCoupons} total</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-green-600">{activeCoupons} active</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-600" />
                <span className="text-yellow-600">{scheduledCoupons} scheduled</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <span className="text-red-600">{expiredCoupons} expired</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                <span className="text-blue-600">{totalUsage} uses</span>
              </div>
              <div className="flex items-center gap-2">
                <Percent className="h-4 w-4 text-purple-600" />
                <span className="text-purple-600">{percentageCoupons} %</span>
              </div>
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-600" />
                <span className="text-green-600">{fixedCoupons} ₹</span>
              </div>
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
            Add Coupon
          </Button>
        </div>
      </div>

      {/* Filters and Search */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search coupons by code, name, or description..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={filterType} onValueChange={(value: typeof filterType) => setFilterType(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                <SelectItem value="FIXED">Fixed Amount</SelectItem>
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
                <SelectItem value="expired">Expired</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={(value: typeof sortBy) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">Created Date</SelectItem>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="value">Value</SelectItem>
                <SelectItem value="usageCount">Usage Count</SelectItem>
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

      {/* Coupons Table */}
      {!loading && (
        <>
          {filteredAndSortedCoupons.length > 0 ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Usage</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedCoupons.map((coupon) => (
                    <TableRow key={coupon.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="font-mono text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                            {coupon.code}
                          </code>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyCouponCode(coupon.code)}
                            className="h-6 w-6 p-0"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{coupon.name}</div>
                          {coupon.description && (
                            <div className="text-sm text-gray-500 truncate max-w-[200px]">
                              {coupon.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={coupon.type === 'PERCENTAGE' ? 'secondary' : 'outline'}>
                          {coupon.type === 'PERCENTAGE' ? 'Percentage' : 'Fixed Amount'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-green-600">
                          {formatValue(coupon)}
                        </span>
                        {coupon.minimumAmount && (
                          <div className="text-xs text-gray-500">
                            Min: ${coupon.minimumAmount}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{coupon.usageCount} / {coupon.usageLimit || '∞'}</div>
                          {coupon.usageLimit && (
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 mt-1">
                              <div 
                                className="bg-blue-600 h-1.5 rounded-full" 
                                style={{ 
                                  width: `${Math.min(((Number(coupon.usageCount) || 0) / (Number(coupon.usageLimit) || 1)) * 100, 100)}%` 
                                }}
                              ></div>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(coupon)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatDate(coupon.expiresAt)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-500">
                          {formatDate(coupon.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(coupon.id, coupon.isActive)}
                            className="h-8 w-8 p-0"
                          >
                            {coupon.isActive ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(coupon)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteCoupon(coupon.id)}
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
              <Ticket className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">
                No coupons found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {searchTerm || filterType !== 'all' || filterStatus !== 'all'
                  ? 'Try adjusting your search or filters' 
                  : 'Get started by creating your first discount coupon'}
              </p>
              {!searchTerm && filterType === 'all' && filterStatus === 'all' && (
                <Button onClick={handleAddNew} size="lg">
                  <Plus className="h-5 w-5 mr-2" />
                  Create Your First Coupon
                </Button>
              )}
            </Card>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalCoupons)} of {totalCoupons} coupons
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

      {/* Coupon Form Modal */}
      <CouponForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingCoupon(null);
        }}
        onSubmit={handleFormSubmit}
        coupon={editingCoupon || undefined}
        loading={formLoading}
      />
    </div>
  );
} 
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
  Search,
  SortAsc,
  SortDesc,
  Loader2,
  RefreshCw,
  Star,
  MessageSquare,
  ThumbsUp,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  Filter,
  Trash2,
  User,
  Package,
  Calendar,
  Image as ImageIcon
} from 'lucide-react';

// Import the Review interface
import { Review } from '@/components/reviews/ReviewCard';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRating, setFilterRating] = useState<'all' | '1' | '2' | '3' | '4' | '5'>('all');
  const [filterApproval, setFilterApproval] = useState<'all' | 'approved' | 'pending'>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'rating' | 'helpfulCount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReviews, setTotalReviews] = useState(0);
  const itemsPerPage = 12;

  useEffect(() => {
    fetchReviews();
  }, [currentPage, searchTerm, filterRating, filterApproval]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(filterRating !== 'all' && { rating: filterRating }),
        ...(filterApproval === 'approved' && { isApproved: 'true' }),
        ...(filterApproval === 'pending' && { isApproved: 'false' }),
      });

      const response = await fetch(`/api/admin/reviews?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch reviews');
      }

      const data = await response.json();
      setReviews(data.reviews || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotalReviews(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
      toast.error('Failed to load reviews');
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredAndSortedReviews = reviews
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'rating':
          comparison = a.rating - b.rating;
          break;
        case 'helpfulCount':
          comparison = a.helpfulCount - b.helpfulCount;
          break;
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

  const handleDeleteReview = async (reviewId: string) => {
    if (!confirm('Are you sure you want to delete this review?')) return;

    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete review');
      }

      setReviews(prev => prev.filter(review => review.id !== reviewId));
      setTotalReviews(prev => prev - 1);
      toast.success('Review deleted successfully');
    } catch (error) {
      console.error('Failed to delete review:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete review');
    }
  };

  const handleToggleApproval = async (reviewId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isApproved: !currentStatus }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update review approval');
      }

      const updatedReview = await response.json();
      setReviews(prev => prev.map(review => 
        review.id === reviewId ? updatedReview : review
      ));
      
      toast.success(`Review ${!currentStatus ? 'approved' : 'unapproved'}`);
    } catch (error) {
      console.error('Failed to toggle approval:', error);
      toast.error('Failed to update review approval');
    }
  };

  const handleToggleVerification = async (reviewId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isVerified: !currentStatus }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update review verification');
      }

      const updatedReview = await response.json();
      setReviews(prev => prev.map(review => 
        review.id === reviewId ? updatedReview : review
      ));
      
      toast.success(`Review ${!currentStatus ? 'verified' : 'unverified'}`);
    } catch (error) {
      console.error('Failed to toggle verification:', error);
      toast.error('Failed to update review verification');
    }
  };

  const handleRefresh = () => {
    setCurrentPage(1);
    fetchReviews();
  };

  const getRatingStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            className={`h-4 w-4 ${
              i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
        <span className="ml-1 text-sm font-medium">{rating}</span>
      </div>
    );
  };

  const getApprovalBadge = (isApproved: boolean) => {
    return isApproved 
      ? <Badge variant="default" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Approved</Badge>
      : <Badge variant="secondary" className="flex items-center gap-1"><XCircle className="h-3 w-3" />Pending</Badge>;
  };

  const getVerificationBadge = (isVerified: boolean) => {
    return isVerified 
      ? <Badge variant="outline" className="flex items-center gap-1"><ShieldCheck className="h-3 w-3" />Verified</Badge>
      : null;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Count reviews by status and rating
  const approvedReviews = reviews.filter(r => r.isApproved).length;
  const pendingReviews = reviews.filter(r => !r.isApproved).length;
  const verifiedReviews = reviews.filter(r => r.isVerified).length;
  const averageRating = reviews.length > 0 
    ? reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length 
    : 0;
  const totalHelpful = reviews.reduce((sum, r) => sum + (Number(r.helpfulCount) || 0), 0);
  const fiveStarReviews = reviews.filter(r => r.rating === 5).length;
  const oneStarReviews = reviews.filter(r => r.rating === 1).length;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Reviews</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage customer reviews and ratings
          </p>
          {totalReviews > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-gray-500" />
                <span className="text-gray-500">{totalReviews} total</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-green-600">{approvedReviews} approved</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                <span className="text-red-600">{pendingReviews} pending</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <span className="text-blue-600">{verifiedReviews} verified</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-yellow-600" />
                <span className="text-yellow-600">{(Number(averageRating) || 0).toFixed(1)} avg</span>
              </div>
              <div className="flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-purple-600" />
                <span className="text-purple-600">{totalHelpful} helpful</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-green-600" />
                <span className="text-green-600">{fiveStarReviews} 5-star</span>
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
        </div>
      </div>

      {/* Filters and Search */}
      <Card className="p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search reviews by comment, user, or product..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Select value={filterRating} onValueChange={(value: typeof filterRating) => setFilterRating(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ratings</SelectItem>
                <SelectItem value="5">5 Stars</SelectItem>
                <SelectItem value="4">4 Stars</SelectItem>
                <SelectItem value="3">3 Stars</SelectItem>
                <SelectItem value="2">2 Stars</SelectItem>
                <SelectItem value="1">1 Star</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={filterApproval} onValueChange={(value: typeof filterApproval) => setFilterApproval(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={(value: typeof sortBy) => setSortBy(value)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt">Date Created</SelectItem>
                <SelectItem value="rating">Rating</SelectItem>
                <SelectItem value="helpfulCount">Helpful Count</SelectItem>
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

      {/* Reviews Table */}
      {!loading && (
        <>
          {filteredAndSortedReviews.length > 0 ? (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Review</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Helpful</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAndSortedReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {review.user.image ? (
                            <img
                              src={review.user.image}
                              alt={review.user.name}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-sm font-medium">
                              {getInitials(review.user.name)}
                            </div>
                          )}
                          <div>
                            <div className="font-medium">{review.user.name}</div>
                            <div className="text-sm text-gray-500">{review.user.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {review.product.images && review.product.images.length > 0 ? (
                            <img
                              src={review.product.images[0].imageData}
                              alt={review.product.name}
                              className="h-10 w-10 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="h-10 w-10 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                              <Package className="h-5 w-5 text-gray-400" />
                            </div>
                          )}
                          <div>
                            <div className="font-medium truncate max-w-[150px]">{review.product.name}</div>
                            <div className="text-sm text-gray-500">{review.product.sku}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getRatingStars(review.rating)}
                      </TableCell>
                      <TableCell>
                        <div className="max-w-[300px]">
                          {review.title && (
                            <div className="font-medium text-sm mb-1">{truncateText(review.title, 50)}</div>
                          )}
                          <p className="text-sm text-gray-600">{truncateText(review.comment, 100)}</p>
                          {review.images && review.images.length > 0 && (
                            <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                              <ImageIcon className="h-3 w-3" />
                              <span>{review.images.length} image{review.images.length > 1 ? 's' : ''}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {getApprovalBadge(review.isApproved)}
                          {getVerificationBadge(review.isVerified)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <ThumbsUp className="h-4 w-4 text-gray-400" />
                          <span>{review.helpfulCount}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-500">
                          {formatDate(review.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleVerification(review.id, review.isVerified)}
                            className="h-8 w-8 p-0"
                            title={review.isVerified ? 'Remove verification' : 'Mark as verified'}
                          >
                            <ShieldCheck className={`h-4 w-4 ${review.isVerified ? 'text-blue-600' : 'text-gray-400'}`} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleApproval(review.id, review.isApproved)}
                            className="h-8 w-8 p-0"
                            title={review.isApproved ? 'Unapprove' : 'Approve'}
                          >
                            {review.isApproved ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteReview(review.id)}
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
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">
                No reviews found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {searchTerm || filterRating !== 'all' || filterApproval !== 'all'
                  ? 'Try adjusting your search or filters' 
                  : 'Customer reviews will appear here once they start leaving feedback'}
              </p>
            </Card>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalReviews)} of {totalReviews} reviews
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
    </div>
  );
} 
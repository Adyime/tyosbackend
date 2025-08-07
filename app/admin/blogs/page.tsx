'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Plus, 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  RefreshCw,
  FileText,
  Star,
  Eye,
  Users
} from 'lucide-react';
import { toast } from 'sonner';
import BlogCard, { Blog } from '@/components/blogs/BlogCard';
import BlogForm, { BlogFormData } from '@/components/blogs/BlogForm';

interface BlogsPaginationInfo {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface BlogsResponse {
  blogs: Blog[];
  pagination: BlogsPaginationInfo;
}

export default function BlogsPage() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [featuredFilter, setFeaturedFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<BlogsPaginationInfo>({
    page: 1,
    limit: 12,
    total: 0,
    pages: 0
  });
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchBlogs();
  }, [currentPage, searchTerm, statusFilter, featuredFilter]);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pagination.limit.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(featuredFilter !== 'all' && { featured: featuredFilter })
      });

      const response = await fetch(`/api/admin/blogs?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch blogs');
      }

      const data: BlogsResponse = await response.json();
      setBlogs(data.blogs);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error fetching blogs:', error);
      toast.error('Failed to load blogs');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBlog = () => {
    setEditingBlog(null);
    setShowForm(true);
  };

  const handleEditBlog = (blog: Blog) => {
    setEditingBlog(blog);
    setShowForm(true);
  };

  const handleFormSubmit = async (formData: BlogFormData) => {
    try {
      setFormLoading(true);
      const url = editingBlog 
        ? `/api/admin/blogs/${editingBlog.id}`
        : '/api/admin/blogs';
      
      const method = editingBlog ? 'PUT' : 'POST';

      // Create FormData for file upload
      const form = new FormData();
      form.append('title', formData.title);
      form.append('slug', formData.slug);
      form.append('content', formData.content);
      form.append('excerpt', formData.excerpt || '');
      form.append('categoryId', formData.categoryId === 'no-category' ? '' : formData.categoryId || '');
      form.append('status', formData.status);
      form.append('featured', formData.featured.toString());
      form.append('tags', JSON.stringify(formData.tags));
      form.append('metaTitle', formData.metaTitle || '');
      form.append('metaDescription', formData.metaDescription || '');
      
      if (formData.coverImage) {
        form.append('coverImage', formData.coverImage);
      }

      const response = await fetch(url, {
        method,
        body: form
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save blog');
      }

      const savedBlog = await response.json();
      
      if (editingBlog) {
        setBlogs(prev => prev.map(blog => 
          blog.id === editingBlog.id ? savedBlog : blog
        ));
        toast.success('Blog updated successfully');
      } else {
        // Add new blog to the beginning of the list
        setBlogs(prev => [savedBlog, ...prev]);
        toast.success('Blog created successfully');
      }

      setShowForm(false);
      setEditingBlog(null);
    } catch (error) {
      console.error('Error saving blog:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save blog');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteBlog = async (blogId: string) => {
    try {
      const response = await fetch(`/api/admin/blogs/${blogId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete blog');
      }

      setBlogs(prev => prev.filter(blog => blog.id !== blogId));
      toast.success('Blog deleted successfully');
    } catch (error) {
      console.error('Error deleting blog:', error);
      toast.error('Failed to delete blog');
    }
  };

  const handleToggleStatus = async (blogId: string, field: 'status' | 'featured', currentValue: any) => {
    try {
      let newValue;
      if (field === 'status') {
        newValue = currentValue === 'published' ? 'draft' : 'published';
      } else {
        newValue = !currentValue;
      }

      const response = await fetch(`/api/admin/blogs/${blogId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ [field]: newValue })
      });

      if (!response.ok) {
        throw new Error(`Failed to update ${field}`);
      }

      const updatedBlog = await response.json();
      setBlogs(prev => prev.map(blog => 
        blog.id === blogId ? updatedBlog : blog
      ));

      toast.success(`Blog ${field} updated successfully`);
    } catch (error) {
      console.error(`Error updating ${field}:`, error);
      toast.error(`Failed to update ${field}`);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (filter: string, value: string) => {
    if (filter === 'status') {
      setStatusFilter(value);
    } else if (filter === 'featured') {
      setFeaturedFilter(value);
    }
    setCurrentPage(1);
  };

  const getStatsCards = () => {
    const totalBlogs = pagination.total;
    const publishedBlogs = blogs.filter(blog => blog.status === 'published').length;
    const draftBlogs = blogs.filter(blog => blog.status === 'draft').length;
    const featuredBlogs = blogs.filter(blog => blog.featured).length;

    return [
      {
        title: 'Total Blogs',
        value: totalBlogs,
        icon: FileText,
        color: 'bg-blue-500'
      },
      {
        title: 'Published',
        value: publishedBlogs,
        icon: Eye,
        color: 'bg-green-500'
      },
      {
        title: 'Drafts',
        value: draftBlogs,
        icon: FileText,
        color: 'bg-yellow-500'
      },
      {
        title: 'Featured',
        value: featuredBlogs,
        icon: Star,
        color: 'bg-purple-500'
      }
    ];
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Blog Management</h1>
          <p className="text-gray-600">Manage your blog posts and content</p>
        </div>
        <Button onClick={handleCreateBlog} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Blog
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {getStatsCards().map((stat, index) => (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters and Controls */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search blogs..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filters */}
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={(value) => handleFilterChange('status', value)}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>

              <Select value={featuredFilter} onValueChange={(value) => handleFilterChange('featured', value)}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Featured" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Posts</SelectItem>
                  <SelectItem value="true">Featured</SelectItem>
                  <SelectItem value="false">Not Featured</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('/admin/blog-categories', '_blank')}
                className="flex items-center gap-2"
              >
                Manage Categories
              </Button>
            </div>
          </div>

          {/* View Controls */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBlogs}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            
            <div className="flex rounded-md border border-gray-200">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="rounded-r-none border-0"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-l-none border-0"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Blogs Grid/List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : blogs.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No blogs found</h3>
          <p className="text-gray-600 mb-4">
            {searchTerm || statusFilter !== 'all' || featuredFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Get started by creating your first blog post'}
          </p>
          <Button onClick={handleCreateBlog}>
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Blog
          </Button>
        </div>
      ) : (
        <div className={
          viewMode === 'grid' 
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'space-y-4'
        }>
          {blogs.map((blog) => (
            <BlogCard
              key={blog.id}
              blog={blog}
              onEdit={handleEditBlog}
              onDelete={handleDeleteBlog}
              onToggleStatus={handleToggleStatus}
              viewMode={viewMode}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-700">
            Showing {((currentPage - 1) * pagination.limit) + 1} to{' '}
            {Math.min(currentPage * pagination.limit, pagination.total)} of{' '}
            {pagination.total} results
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
            >
              Previous
            </Button>
            {[...Array(pagination.pages)].map((_, index) => {
              const page = index + 1;
              return (
                <Button
                  key={page}
                  variant={currentPage === page ? 'default' : 'outline'}
                  onClick={() => setCurrentPage(page)}
                  className="w-10"
                >
                  {page}
                </Button>
              );
            })}
            <Button
              variant="outline"
              disabled={currentPage === pagination.pages}
              onClick={() => setCurrentPage(prev => prev + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Blog Form Modal */}
      <BlogForm
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingBlog(null);
        }}
        onSubmit={handleFormSubmit}
        blog={editingBlog}
        isLoading={formLoading}
      />
    </div>
  );
}
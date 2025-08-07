'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  Package, 
  ShoppingCart, 
  Users, 
  FolderOpen,
  Clock,
  DollarSign,
  ArrowRight,
  Loader2
} from 'lucide-react';

type SearchResult = {
  id: string;
  name: string;
  type: 'product' | 'order' | 'user' | 'category';
  sku?: string;
  price?: number;
  orderNumber?: string;
  customerName?: string;
  total?: number;
  email?: string;
  orderCount?: number;
  productCount?: number;
  description?: string;
};

type SearchData = {
  products: SearchResult[];
  orders: SearchResult[];
  users: SearchResult[];
  categories: SearchResult[];
  total: number;
  query: string;
};

export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.length >= 2) {
        performSearch(query);
      } else {
        setResults(null);
        setIsOpen(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const performSearch = async (searchQuery: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/admin/search?q=${encodeURIComponent(searchQuery)}&limit=5`);
      if (response.ok) {
        const data = await response.json();
        setResults(data);
        setIsOpen(true);
        setSelectedIndex(-1);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!results || !isOpen) return;

    const allResults = [
      ...results.products,
      ...results.orders, 
      ...results.users,
      ...results.categories
    ];

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, allResults.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < allResults.length) {
          navigateToResult(allResults[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setSelectedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  const navigateToResult = (result: SearchResult) => {
    setIsOpen(false);
    setQuery('');
    setSelectedIndex(-1);
    
    switch (result.type) {
      case 'product':
        router.push(`/admin/products?search=${result.name}`);
        break;
      case 'order':
        router.push(`/admin/orders?search=${result.orderNumber || result.id}`);
        break;
      case 'user':
        router.push(`/admin/users?search=${result.email}`);
        break;
      case 'category':
        router.push(`/admin/categories?search=${result.name}`);
        break;
    }
  };

  const getResultIcon = (type: string) => {
    switch (type) {
      case 'product': return Package;
      case 'order': return ShoppingCart;
      case 'user': return Users;
      case 'category': return FolderOpen;
      default: return Search;
    }
  };

  const formatResultSubtitle = (result: SearchResult) => {
    switch (result.type) {
      case 'product':
        return `SKU: ${result.sku} • ₹${result.price}`;
      case 'order':
        return `${result.customerName} • ₹${result.total}`;
      case 'user':
        return `${result.email} • ${result.orderCount} orders`;
      case 'category':
        return `${result.productCount} products`;
      default:
        return '';
    }
  };

  const allResults = results ? [
    ...results.products,
    ...results.orders,
    ...results.users,
    ...results.categories
  ] : [];

  return (
    <div ref={searchRef} className="relative w-full max-w-lg">
      <div className="relative">
        <Search className="absolute left-3 h-5 w-5 text-gray-400 top-1/2 transform -translate-y-1/2" />
        <input
          ref={inputRef}
          type="search"
          placeholder="Search products, orders, users..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
          className="block w-full rounded-md border-0 bg-gray-50 py-1.5 pl-10 pr-3 text-gray-900 placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-blue-600 sm:text-sm sm:leading-6"
        />
        {loading && (
          <Loader2 className="absolute right-3 h-4 w-4 text-gray-400 animate-spin top-1/2 transform -translate-y-1/2" />
        )}
      </div>

      {/* Search Results Dropdown */}
      {isOpen && results && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-md shadow-lg border border-gray-200 z-50 max-h-96 overflow-y-auto">
          {results.total === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <Search className="h-8 w-8 mx-auto mb-2 text-gray-300" />
              <p>No results found for &ldquo;{results.query}&rdquo;</p>
            </div>
          ) : (
            <>
              {/* Results by category */}
              {results.products.length > 0 && (
                <div className="border-b border-gray-100">
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-50">
                    Products ({results.products.length})
                  </div>
                  {results.products.map((result, index) => {
                    const globalIndex = index;
                    const Icon = getResultIcon(result.type);
                    return (
                      <button
                        key={result.id}
                        onClick={() => navigateToResult(result)}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 ${
                          selectedIndex === globalIndex ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                        }`}
                      >
                        <Icon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{result.name}</p>
                          <p className="text-xs text-gray-500 truncate">{formatResultSubtitle(result)}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-300 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              {results.orders.length > 0 && (
                <div className="border-b border-gray-100">
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-50">
                    Orders ({results.orders.length})
                  </div>
                  {results.orders.map((result, index) => {
                    const globalIndex = results.products.length + index;
                    const Icon = getResultIcon(result.type);
                    return (
                      <button
                        key={result.id}
                        onClick={() => navigateToResult(result)}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 ${
                          selectedIndex === globalIndex ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                        }`}
                      >
                        <Icon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{result.orderNumber}</p>
                          <p className="text-xs text-gray-500 truncate">{formatResultSubtitle(result)}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-300 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              {results.users.length > 0 && (
                <div className="border-b border-gray-100">
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-50">
                    Users ({results.users.length})
                  </div>
                  {results.users.map((result, index) => {
                    const globalIndex = results.products.length + results.orders.length + index;
                    const Icon = getResultIcon(result.type);
                    return (
                      <button
                        key={result.id}
                        onClick={() => navigateToResult(result)}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 ${
                          selectedIndex === globalIndex ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                        }`}
                      >
                        <Icon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{result.name}</p>
                          <p className="text-xs text-gray-500 truncate">{formatResultSubtitle(result)}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-300 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              {results.categories.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 bg-gray-50">
                    Categories ({results.categories.length})
                  </div>
                  {results.categories.map((result, index) => {
                    const globalIndex = results.products.length + results.orders.length + results.users.length + index;
                    const Icon = getResultIcon(result.type);
                    return (
                      <button
                        key={result.id}
                        onClick={() => navigateToResult(result)}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 ${
                          selectedIndex === globalIndex ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                        }`}
                      >
                        <Icon className="h-4 w-4 text-gray-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{result.name}</p>
                          <p className="text-xs text-gray-500 truncate">{formatResultSubtitle(result)}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-gray-300 flex-shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* View all results footer */}
              <div className="border-t border-gray-100 px-4 py-2 bg-gray-50">
                <p className="text-xs text-gray-500 text-center">
                  Showing {Math.min(allResults.length, 20)} of {results.total} results
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
} 
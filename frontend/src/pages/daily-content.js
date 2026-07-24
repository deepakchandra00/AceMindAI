import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import {
  NewspaperIcon,
  BookOpenIcon,
  LightBulbIcon,
  TrendingUpIcon,
  CalendarIcon,
  TagIcon,
  MagnifyingGlassIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

const ContentCard = ({ content, onRead }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'news':
        return NewspaperIcon;
      case 'concept':
        return BookOpenIcon;
      case 'tip':
        return LightBulbIcon;
      case 'market_update':
        return TrendingUpIcon;
      default:
        return BookOpenIcon;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'news':
        return 'bg-blue-100 text-blue-800';
      case 'concept':
        return 'bg-green-100 text-green-800';
      case 'tip':
        return 'bg-purple-100 text-purple-800';
      case 'market_update':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const Icon = getIcon(content.content_type);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="card-hover cursor-pointer"
      onClick={() => onRead(content)}
    >
      <div className="flex items-start space-x-4">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
            <Icon className="w-5 h-5 text-primary-600" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-2">
            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getTypeColor(content.content_type)}`}>
              {content.content_type.replace('_', ' ').toUpperCase()}
            </span>
            {content.is_featured && (
              <StarIcon className="w-4 h-4 text-yellow-500" />
            )}
          </div>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
            {content.title}
          </h3>
          
          <p className="text-gray-600 text-sm mb-3 line-clamp-3">
            {content.content.substring(0, 150)}...
          </p>
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <CalendarIcon className="w-4 h-4 mr-1" />
                {new Date(content.publish_date).toLocaleDateString()}
              </div>
              {content.category && (
                <div className="flex items-center">
                  <TagIcon className="w-4 h-4 mr-1" />
                  {content.category}
                </div>
              )}
            </div>
            <span className="text-primary-600 font-medium">Read more →</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ContentModal = ({ content, isOpen, onClose }) => {
  if (!isOpen || !content) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'news':
        return NewspaperIcon;
      case 'concept':
        return BookOpenIcon;
      case 'tip':
        return LightBulbIcon;
      case 'market_update':
        return TrendingUpIcon;
      default:
        return BookOpenIcon;
    }
  };

  const Icon = getIcon(content.content_type);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onClose}></div>
        
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="inline-block w-full max-w-2xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl"
        >
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <Icon className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">{content.title}</h3>
              <div className="flex items-center space-x-2 mt-1">
                <span className="text-sm text-gray-500">{content.category}</span>
                <span className="text-gray-300">•</span>
                <span className="text-sm text-gray-500">
                  {new Date(content.publish_date).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
          
          <div className="prose prose-sm max-w-none mb-6">
            <div className="whitespace-pre-line text-gray-700">
              {content.content}
            </div>
          </div>
          
          {content.source_url && (
            <div className="mb-4">
              <a
                href={content.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                Read original source →
              </a>
            </div>
          )}
          
          {content.tags && content.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {content.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          
          <div className="flex justify-end">
            <button onClick={onClose} className="btn-primary">
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default function DailyContent() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedContent, setSelectedContent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filters, setFilters] = useState({
    contentType: '',
    category: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    pages: 0
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    fetchContent();
  }, [isAuthenticated, filters, pagination.page]);

  const fetchContent = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(filters.contentType && { contentType: filters.contentType }),
        ...(filters.category && { category: filters.category })
      });

      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/content/daily?${params}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setContent(response.data.content);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        pages: response.data.pagination.pages
      }));
    } catch (error) {
      console.error('Error fetching content:', error);
      setError('Failed to load daily content');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!filters.search.trim()) {
      fetchContent();
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/content/search`,
        {
          query: filters.search,
          limit: pagination.limit
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setContent(response.data.results);
      setPagination(prev => ({
        ...prev,
        total: response.data.count,
        pages: Math.ceil(response.data.count / pagination.limit)
      }));
    } catch (error) {
      console.error('Error searching content:', error);
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReadContent = (contentItem) => {
    setSelectedContent(contentItem);
    setIsModalOpen(true);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  if (loading && content.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center mb-4">
              <button
                onClick={() => router.back()}
                className="mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Daily Updates</h1>
                <p className="text-gray-600">Stay updated with current affairs, study tips, and market insights</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="card mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Search content..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="input-field pl-10"
              />
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            </div>
            
            <select
              value={filters.contentType}
              onChange={(e) => handleFilterChange('contentType', e.target.value)}
              className="input-field"
            >
              <option value="">All Types</option>
              <option value="news">News</option>
              <option value="concept">Concepts</option>
              <option value="tip">Study Tips</option>
              <option value="market_update">Market Updates</option>
            </select>
            
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="input-field"
            >
              <option value="">All Categories</option>
              <option value="Current Affairs">Current Affairs</option>
              <option value="Economics">Economics</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="Study Tips">Study Tips</option>
              <option value="Polity">Polity</option>
            </select>
            
            <button onClick={handleSearch} className="btn-primary">
              Search
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Content Grid */}
        {content.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {content.map((item, index) => (
                <ContentCard
                  key={item.id}
                  content={item}
                  onRead={handleReadContent}
                />
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center space-x-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                <div className="flex space-x-1">
                  {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`px-3 py-2 text-sm rounded-lg ${
                          pagination.page === page
                            ? 'bg-primary-600 text-white'
                            : 'bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}
                </div>
                
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.pages}
                  className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <BookOpenIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No content found</h3>
            <p className="text-gray-500">Try adjusting your filters or search terms.</p>
          </div>
        )}
      </div>

      {/* Content Modal */}
      <ContentModal
        content={selectedContent}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
import { useState, useEffect } from 'react';
import { PlayIcon, PauseIcon, EyeIcon, PlusIcon, CogIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';
import axios from 'axios';
import useAuthStore from '../../store/authStore';

export default function AdminCrawling() {
  const { token } = useAuthStore();
  const [crawlStatus, setCrawlStatus] = useState([]);
  const [recentContent, setRecentContent] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('status');
  const [showAddSource, setShowAddSource] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      if (activeTab === 'status') {
        const response = await axios.get('/api/crawling/status', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setCrawlStatus(response.data);
      } else if (activeTab === 'content') {
        const response = await axios.get('/api/crawling/recent', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRecentContent(response.data);
      } else if (activeTab === 'sources') {
        const response = await axios.get('/api/crawling/sources', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setSources(response.data);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
    }
  };

  const triggerCrawl = async () => {
    try {
      await axios.post('/api/crawling/trigger', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Crawl triggered successfully!');
      fetchData();
    } catch (error) {
      console.error('Error triggering crawl:', error);
      alert('Failed to trigger crawl');
    }
  };

  const toggleSource = async (sourceId, active) => {
    try {
      await axios.put(`/api/crawling/sources/${sourceId}`, 
        { active: !active },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchData();
    } catch (error) {
      console.error('Error updating source:', error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Content Crawling</h1>
            <p className="text-neutral-600">Manage automated content collection and processing</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={triggerCrawl}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <PlayIcon className="w-5 h-5 mr-2" />
              Trigger Crawl
            </button>
            {activeTab === 'sources' && (
              <button
                onClick={() => setShowAddSource(true)}
                className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                Add Source
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'status', name: 'Crawl Status' },
              { id: 'content', name: 'Recent Content' },
              { id: 'sources', name: 'Content Sources' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <>
          {activeTab === 'status' && (
            <div className="space-y-4">
              {crawlStatus.map((source) => (
                <div key={source.name} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-neutral-900">{source.name}</h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      source.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {source.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-neutral-500">Total Runs</p>
                      <p className="text-xl font-bold text-neutral-900">{source.total_runs || 0}</p>
                    </div>
                    <div>
                      <p className="text-sm text-neutral-500">Successful</p>
                      <p className="text-xl font-bold text-green-600">{source.successful_runs || 0}</p>
                    </div>
                    <div>
                      <p className="text-sm text-neutral-500">Failed</p>
                      <p className="text-xl font-bold text-red-600">{source.failed_runs || 0}</p>
                    </div>
                    <div>
                      <p className="text-sm text-neutral-500">Last Crawl</p>
                      <p className="text-sm text-neutral-900">
                        {source.last_crawl_at ? new Date(source.last_crawl_at).toLocaleDateString() : 'Never'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'content' && (
            <div className="bg-white rounded-lg shadow-sm border border-neutral-200">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-neutral-200">
                  <thead className="bg-neutral-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Title</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Source</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Quality</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Crawled</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-neutral-200">
                    {recentContent.map((item) => (
                      <tr key={item.id} className="hover:bg-neutral-50">
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-neutral-900 truncate max-w-xs">
                            {item.title || 'Untitled'}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-neutral-600">{item.source_name}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {item.processed_type || item.content_type}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {item.quality_score && (
                            <div className="flex items-center">
                              <div className="w-16 bg-neutral-200 rounded-full h-2 mr-2">
                                <div 
                                  className="bg-green-600 h-2 rounded-full"
                                  style={{ width: `${item.quality_score * 100}%` }}
                                />
                              </div>
                              <span className="text-xs text-neutral-600">
                                {Math.round(item.quality_score * 100)}%
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-sm text-neutral-500">
                          {new Date(item.crawled_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4">
                          <button className="p-1 text-neutral-400 hover:text-neutral-600">
                            <EyeIcon className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'sources' && (
            <div className="space-y-4">
              {sources.map((source) => (
                <div key={source.id} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-neutral-900">{source.name}</h3>
                      <p className="text-sm text-neutral-600">{source.base_url}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => toggleSource(source.id, source.active)}
                        className={`p-2 rounded-lg ${
                          source.active 
                            ? 'bg-green-100 text-green-600 hover:bg-green-200' 
                            : 'bg-red-100 text-red-600 hover:bg-red-200'
                        }`}
                      >
                        {source.active ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4" />}
                      </button>
                      <button className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100">
                        <CogIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-neutral-500">Type:</span>
                      <span className="ml-2 font-medium">{source.source_type}</span>
                    </div>
                    <div>
                      <span className="text-neutral-500">Category:</span>
                      <span className="ml-2 font-medium">{source.exam_category}</span>
                    </div>
                    <div>
                      <span className="text-neutral-500">Interval:</span>
                      <span className="ml-2 font-medium">{source.crawl_interval_hours}h</span>
                    </div>
                    <div>
                      <span className="text-neutral-500">Total Runs:</span>
                      <span className="ml-2 font-medium">{source.total_runs || 0}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add Source Modal */}
      {showAddSource && (
        <AddSourceModal
          onClose={() => setShowAddSource(false)}
          onSuccess={() => {
            setShowAddSource(false);
            fetchData();
          }}
          token={token}
        />
      )}
    </div>
  );
}

function AddSourceModal({ onClose, onSuccess, token }) {
  const [formData, setFormData] = useState({
    name: '',
    base_url: '',
    source_type: 'html',
    exam_category: '',
    crawl_interval_hours: 24
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('/api/crawling/sources', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onSuccess();
    } catch (error) {
      console.error('Error adding source:', error);
      alert('Failed to add source');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">Add Content Source</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              placeholder="Source Name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
            
            <input
              type="url"
              placeholder="Base URL"
              value={formData.base_url}
              onChange={(e) => setFormData({...formData, base_url: e.target.value})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />

            <select
              value={formData.source_type}
              onChange={(e) => setFormData({...formData, source_type: e.target.value})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="html">HTML</option>
              <option value="rss">RSS Feed</option>
              <option value="sitemap">Sitemap</option>
            </select>

            <input
              type="text"
              placeholder="Exam Category (e.g., UPSC, SSC)"
              value={formData.exam_category}
              onChange={(e) => setFormData({...formData, exam_category: e.target.value})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />

            <input
              type="number"
              placeholder="Crawl Interval (hours)"
              value={formData.crawl_interval_hours}
              onChange={(e) => setFormData({...formData, crawl_interval_hours: parseInt(e.target.value)})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              min="1"
            />
            
            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                {loading ? 'Adding...' : 'Add Source'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
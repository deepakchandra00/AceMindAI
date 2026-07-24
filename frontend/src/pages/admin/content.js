import { useState, useEffect } from 'react';
import { PlusIcon, SparklesIcon, EyeIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';

export default function AdminContent() {
  const [activeTab, setActiveTab] = useState('cards');
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchContent();
  }, [activeTab]);

  const fetchContent = async () => {
    try {
      setLoading(true);
      // Mock data
      const mockCards = [
        {
          id: 1,
          title: "India's Digital Economy Growth",
          category: "Economy",
          status: "published",
          created_at: new Date(),
          publish_date: new Date()
        },
        {
          id: 2,
          title: "Climate Change Impact",
          category: "Environment", 
          status: "draft",
          created_at: new Date(),
          publish_date: null
        }
      ];
      
      setCards(mockCards);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching content:', error);
      setLoading(false);
    }
  };

  const handlePublish = async (id) => {
    try {
      // API call to publish content
      setCards(prev => prev.map(card => 
        card.id === id ? { ...card, status: 'published', publish_date: new Date() } : card
      ));
    } catch (error) {
      console.error('Error publishing content:', error);
    }
  };

  const handleDelete = async (id) => {
    if (confirm('Are you sure you want to delete this content?')) {
      try {
        // API call to delete content
        setCards(prev => prev.filter(card => card.id !== id));
      } catch (error) {
        console.error('Error deleting content:', error);
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Content Management</h1>
            <p className="text-neutral-600">Manage daily cards, questions, and AI content</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Content
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'cards', name: 'Daily Cards' },
              { id: 'questions', name: 'Questions' },
              { id: 'ai-content', name: 'AI Generated' }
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

      {/* Content List */}
      <div className="bg-white rounded-lg shadow-sm border border-neutral-200">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-neutral-200">
            <thead className="bg-neutral-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Created</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-neutral-200">
              {cards.map((card) => (
                <tr key={card.id} className="hover:bg-neutral-50">
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-neutral-900">{card.title}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                      {card.category}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      card.status === 'published' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {card.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-500">
                    {card.created_at.toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button className="p-1 text-neutral-400 hover:text-neutral-600">
                        <EyeIcon className="w-4 h-4" />
                      </button>
                      <button className="p-1 text-neutral-400 hover:text-neutral-600">
                        <PencilIcon className="w-4 h-4" />
                      </button>
                      {card.status === 'draft' && (
                        <button
                          onClick={() => handlePublish(card.id)}
                          className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(card.id)}
                        className="p-1 text-red-400 hover:text-red-600"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Content Modal */}
      {showCreateModal && (
        <CreateContentModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchContent();
          }}
        />
      )}
    </div>
  );
}

function CreateContentModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    body: '',
    useAI: false
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // API call to create content
      setTimeout(() => {
        onSuccess();
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error creating content:', error);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
        <div className="p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">Create New Content</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              placeholder="Content Title"
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
            
            <select
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            >
              <option value="">Select Category</option>
              <option value="Economy">Economy</option>
              <option value="Environment">Environment</option>
              <option value="Politics">Politics</option>
              <option value="Science">Science</option>
            </select>

            <textarea
              placeholder="Content Body"
              value={formData.body}
              onChange={(e) => setFormData({...formData, body: e.target.value})}
              rows={6}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="useAI"
                checked={formData.useAI}
                onChange={(e) => setFormData({...formData, useAI: e.target.checked})}
                className="rounded"
              />
              <label htmlFor="useAI" className="text-sm font-medium flex items-center">
                <SparklesIcon className="w-4 h-4 mr-1" />
                Generate with AI
              </label>
            </div>
            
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
                {loading ? 'Creating...' : 'Create Content'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
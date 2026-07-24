import { useState, useEffect } from 'react';
import { DocumentTextIcon, EyeIcon, DownloadIcon } from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function Library() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    type: '',
    subject: '',
    search: ''
  });

  useEffect(() => {
    fetchDocuments();
  }, [filters]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      // Mock data - replace with actual API call
      const mockDocs = [
        {
          id: 1,
          title: "NCERT History Class 11",
          file_type: "pdf",
          exam_name: "UPSC",
          subject_name: "History",
          created_at: new Date(),
          file_size: 2048000
        },
        {
          id: 2,
          title: "Geography Notes",
          file_type: "pdf", 
          exam_name: "UPSC",
          subject_name: "Geography",
          created_at: new Date(),
          file_size: 1024000
        }
      ];
      
      setDocuments(mockDocs);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching documents:', error);
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">Library</h1>
        <p className="text-neutral-600">Access study materials and documents</p>
      </div>

      {/* Filters */}
      <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <input
          type="text"
          placeholder="Search documents..."
          value={filters.search}
          onChange={(e) => setFilters({...filters, search: e.target.value})}
          className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        
        <select
          value={filters.type}
          onChange={(e) => setFilters({...filters, type: e.target.value})}
          className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="">All Types</option>
          <option value="pdf">PDF</option>
          <option value="doc">Document</option>
          <option value="video">Video</option>
        </select>

        <select
          value={filters.subject}
          onChange={(e) => setFilters({...filters, subject: e.target.value})}
          className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="">All Subjects</option>
          <option value="history">History</option>
          <option value="geography">Geography</option>
          <option value="polity">Polity</option>
        </select>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.map((doc) => (
          <div key={doc.id} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <DocumentTextIcon className="w-8 h-8 text-primary-600" />
              <span className="text-xs text-neutral-500 uppercase">{doc.file_type}</span>
            </div>
            
            <h3 className="text-lg font-semibold text-neutral-900 mb-2">{doc.title}</h3>
            
            <div className="space-y-1 mb-4">
              <p className="text-sm text-neutral-600">Subject: {doc.subject_name}</p>
              <p className="text-sm text-neutral-600">Exam: {doc.exam_name}</p>
              <p className="text-sm text-neutral-600">Size: {formatFileSize(doc.file_size)}</p>
            </div>
            
            <div className="flex space-x-2">
              <button className="flex-1 flex items-center justify-center px-3 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700">
                <EyeIcon className="w-4 h-4 mr-2" />
                View
              </button>
              <button className="px-3 py-2 text-neutral-600 border border-neutral-300 text-sm rounded-lg hover:bg-neutral-50">
                <DownloadIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {documents.length === 0 && (
        <div className="text-center py-12">
          <DocumentTextIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No Documents Found</h3>
          <p className="text-neutral-600">No documents match your current filters.</p>
        </div>
      )}
    </div>
  );
}
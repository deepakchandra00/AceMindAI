import React, { useState, useEffect } from 'react';
import { Settings, Users, Building, FileText, CheckCircle, XCircle } from 'lucide-react';

const SuperAdminDashboard = () => {
  const [institutes, setInstitutes] = useState([]);
  const [pendingUploads, setPendingUploads] = useState([]);
  const [featureAccess, setFeatureAccess] = useState([]);
  const [activeTab, setActiveTab] = useState('institutes');

  useEffect(() => {
    fetchInstitutes();
    fetchPendingUploads();
    fetchFeatureAccess();
  }, []);

  const fetchInstitutes = async () => {
    try {
      const response = await fetch('/api/super-admin/institutes', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      setInstitutes(data.institutes || []);
    } catch (error) {
      console.error('Error fetching institutes:', error);
    }
  };

  const fetchPendingUploads = async () => {
    try {
      const response = await fetch('/api/pdf-bulk-upload/pending', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setPendingUploads(data.data);
      }
    } catch (error) {
      console.error('Error fetching pending uploads:', error);
    }
  };

  const fetchFeatureAccess = async () => {
    try {
      const response = await fetch('/api/super-admin/feature-access?featureName=pdf_bulk_upload', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setFeatureAccess(data.data);
      }
    } catch (error) {
      console.error('Error fetching feature access:', error);
    }
  };

  const handleApproveUpload = async (uploadId, approved) => {
    try {
      const response = await fetch(`/api/pdf-bulk-upload/approve/${uploadId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ approved })
      });

      const data = await response.json();
      if (data.success) {
        fetchPendingUploads();
        alert(data.message);
      }
    } catch (error) {
      console.error('Error approving upload:', error);
    }
  };

  const handleToggleFeatureAccess = async (instituteId, isEnabled) => {
    try {
      const response = await fetch('/api/super-admin/feature-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          instituteId,
          featureName: 'pdf_bulk_upload',
          isEnabled
        })
      });

      const data = await response.json();
      if (data.success) {
        fetchFeatureAccess();
        alert(data.message);
      }
    } catch (error) {
      console.error('Error toggling feature access:', error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Super Admin Dashboard</h1>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('institutes')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'institutes'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Building className="w-5 h-5 inline mr-2" />
            Institutes
          </button>
          <button
            onClick={() => setActiveTab('uploads')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'uploads'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            Pending Uploads ({pendingUploads.length})
          </button>
          <button
            onClick={() => setActiveTab('features')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'features'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Settings className="w-5 h-5 inline mr-2" />
            Feature Access
          </button>
          <button
            onClick={() => setActiveTab('pdf-upload')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'pdf-upload'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            PDF Upload
          </button>
        </nav>
      </div>

      {/* Institutes Tab */}
      {activeTab === 'institutes' && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium">Institute Management</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Institute
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Students
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    PDF Upload Access
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {institutes.map((institute) => {
                  const access = featureAccess.find(fa => fa.institute_id === institute.id);
                  return (
                    <tr key={institute.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {institute.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {institute.admin_name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {institute.student_count || 0}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          institute.status === 'approved' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {institute.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleFeatureAccess(
                            institute.id, 
                            !access?.is_enabled
                          )}
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                            access?.is_enabled
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {access?.is_enabled ? (
                            <>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Enabled
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 mr-1" />
                              Disabled
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pending Uploads Tab */}
      {activeTab === 'uploads' && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium">Pending PDF Uploads</h2>
            <p className="text-sm text-gray-600">
              Review and approve PDF uploads before they become available to all institutes
            </p>
          </div>
          <div className="divide-y divide-gray-200">
            {pendingUploads.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-500">
                No pending uploads
              </div>
            ) : (
              pendingUploads.map((upload) => (
                <div key={upload.id} className="px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-sm font-medium text-gray-900">
                        {upload.original_name}
                      </h3>
                      <div className="mt-1 text-sm text-gray-500">
                        <span className="inline-flex items-center">
                          Category: {upload.category_name}
                          {upload.subcategory_name && ` > ${upload.subcategory_name}`}
                        </span>
                        <span className="ml-4">
                          Questions: {upload.questions_count}
                        </span>
                        <span className="ml-4">
                          Uploaded: {new Date(upload.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleApproveUpload(upload.id, true)}
                        className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </button>
                      <button
                        onClick={() => handleApproveUpload(upload.id, false)}
                        className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Feature Access Tab */}
      {activeTab === 'features' && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium">PDF Bulk Upload Feature Access</h2>
            <p className="text-sm text-gray-600">
              Control which institutes can access the PDF bulk upload feature
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Institute
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Access Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Updated
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {institutes.map((institute) => {
                  const access = featureAccess.find(fa => fa.institute_id === institute.id);
                  return (
                    <tr key={institute.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {institute.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          access?.is_enabled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {access?.is_enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {access?.updated_at 
                          ? new Date(access.updated_at).toLocaleDateString()
                          : 'Never'
                        }
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => handleToggleFeatureAccess(
                            institute.id, 
                            !access?.is_enabled
                          )}
                          className={`text-sm font-medium ${
                            access?.is_enabled
                              ? 'text-red-600 hover:text-red-900'
                              : 'text-green-600 hover:text-green-900'
                          }`}
                        >
                          {access?.is_enabled ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PDF Upload Tab */}
      {activeTab === 'pdf-upload' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-medium">PDF Bulk Upload</h2>
            <a 
              href="/admin/pdf-upload" 
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <FileText className="w-4 h-4 mr-2" />
              Go to Upload Page
            </a>
          </div>
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Upload PDF Files</h3>
            <p className="text-gray-600 mb-6">
              Upload multiple exam PDFs at once. AI will extract questions and generate answers automatically.
            </p>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium text-gray-900">1. Select Category</h4>
                  <p className="text-sm text-gray-600">Choose exam category or create new one</p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium text-gray-900">2. Upload PDFs</h4>
                  <p className="text-sm text-gray-600">Upload up to 10 PDF files at once</p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium text-gray-900">3. AI Processing</h4>
                  <p className="text-sm text-gray-600">AI extracts questions and generates answers</p>
                </div>
              </div>
              <a 
                href="/admin/pdf-upload" 
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                <FileText className="w-5 h-5 mr-2" />
                Start Uploading PDFs
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminDashboard;
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import useAuthStore from '../../store/authStore';
import DashboardLayout from '../../components/layouts/DashboardLayout';

export default function AdminInstitutes() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [institutes, setInstitutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedInstitute, setSelectedInstitute] = useState(null);
  const [filters, setFilters] = useState({
    status: '',
    page: 1,
    limit: 20
  });

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.push('/dashboard');
      return;
    }
    fetchInstitutes();
  }, [user, filters]);

  const fetchInstitutes = async () => {
    try {
      const params = new URLSearchParams(filters);
      const response = await fetch(`http://localhost:5001/api/institutes?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setInstitutes(data.institutes || []);
    } catch (error) {
      console.error('Failed to fetch institutes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInstitute = async (formData) => {
    try {
      const response = await fetch('http://localhost:5001/api/institutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const result = await response.json();
        alert(`Institute created successfully! Admin credentials: ${result.admin?.email} / ${result.admin?.tempPassword}`);
        setShowCreateForm(false);
        fetchInstitutes();
      } else {
        const error = await response.json();
        alert('Failed to create institute: ' + error.error);
      }
    } catch (error) {
      console.error('Create institute error:', error);
      alert('Failed to create institute');
    }
  };

  const viewInstituteDetails = async (instituteId) => {
    try {
      const response = await fetch(`http://localhost:5001/api/institutes/${instituteId}/details`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setSelectedInstitute(data);
    } catch (error) {
      console.error('Failed to fetch institute details:', error);
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Institute Management</h1>
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Create Institute
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value, page: 1 }))}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Institutes Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Institute
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Admin
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Students
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Tests
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {institutes.map((institute) => (
                <tr key={institute.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {institute.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {institute.contact_email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {institute.admin_name || 'No admin assigned'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {institute.student_count || 0}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {institute.test_count || 0}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      institute.status === 'approved' ? 'bg-green-100 text-green-800' :
                      institute.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {institute.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">
                    <button
                      onClick={() => viewInstituteDetails(institute.id)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => router.push(`/admin/institutes/${institute.id}/edit`)}
                      className="text-green-600 hover:text-green-900"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Create Institute Modal */}
        {showCreateForm && (
          <CreateInstituteModal
            onClose={() => setShowCreateForm(false)}
            onSubmit={handleCreateInstitute}
          />
        )}

        {/* Institute Details Modal */}
        {selectedInstitute && (
          <InstituteDetailsModal
            institute={selectedInstitute}
            onClose={() => setSelectedInstitute(null)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}

function CreateInstituteModal({ onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    name: '',
    contactEmail: '',
    contactPhone: '',
    description: '',
    adminEmail: '',
    adminFirstName: '',
    adminLastName: '',
    adminPassword: '',
    seatsPurchased: 10
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">Create New Institute</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Institute Name"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="email"
              placeholder="Contact Email"
              value={formData.contactEmail}
              onChange={(e) => setFormData({...formData, contactEmail: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-lg"
              required
            />
            <input
              type="tel"
              placeholder="Contact Phone"
              value={formData.contactPhone}
              onChange={(e) => setFormData({...formData, contactPhone: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="number"
              placeholder="Seats to Purchase"
              value={formData.seatsPurchased}
              onChange={(e) => setFormData({...formData, seatsPurchased: parseInt(e.target.value)})}
              className="px-3 py-2 border border-gray-300 rounded-lg"
              min="1"
            />
          </div>
          
          <textarea
            placeholder="Description"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg"
            rows="3"
          />

          <div className="border-t pt-4">
            <h3 className="font-semibold mb-2">Admin User (Optional)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                placeholder="Admin First Name"
                value={formData.adminFirstName}
                onChange={(e) => setFormData({...formData, adminFirstName: e.target.value})}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <input
                type="text"
                placeholder="Admin Last Name"
                value={formData.adminLastName}
                onChange={(e) => setFormData({...formData, adminLastName: e.target.value})}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
              <input
                type="email"
                placeholder="Admin Email"
                value={formData.adminEmail}
                onChange={(e) => setFormData({...formData, adminEmail: e.target.value})}
                className="px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 gap-4">
              <input
                type="password"
                placeholder="Admin Password (optional - will generate if empty)"
                value={formData.adminPassword}
                onChange={(e) => setFormData({...formData, adminPassword: e.target.value})}
                className="px-3 py-2 border border-gray-300 rounded-lg"
                minLength="6"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create Institute
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InstituteDetailsModal({ institute, onClose }) {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg max-w-6xl w-full mx-4 max-h-screen overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{institute.institute.name} - Details</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview' },
              { id: 'students', name: `Students (${institute.students.length})` },
              { id: 'tests', name: `Tests (${institute.tests.length})` },
              { id: 'documents', name: `Documents (${institute.documents.length})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-2">Institute Information</h3>
              <div className="space-y-2 text-sm">
                <p><strong>Email:</strong> {institute.institute.contact_email}</p>
                <p><strong>Phone:</strong> {institute.institute.contact_phone}</p>
                <p><strong>Status:</strong> {institute.institute.status}</p>
                <p><strong>Seats:</strong> {institute.institute.seats_used}/{institute.institute.seats_purchased}</p>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-2">AI Generation Stats</h3>
              <div className="space-y-2 text-sm">
                <p><strong>Total Jobs:</strong> {institute.aiStats.total_jobs || 0}</p>
                <p><strong>Questions Generated:</strong> {institute.aiStats.total_questions_generated || 0}</p>
                <p><strong>Tokens Used:</strong> {institute.aiStats.total_tokens_used || 0}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Roll No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Test Attempts</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {institute.students.map((student) => (
                  <tr key={student.id}>
                    <td className="px-6 py-4 text-sm">{student.first_name} {student.last_name}</td>
                    <td className="px-6 py-4 text-sm">{student.email}</td>
                    <td className="px-6 py-4 text-sm">{student.roll_number || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm">{student.test_attempts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'tests' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Test Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attempts</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {institute.tests.map((test) => (
                  <tr key={test.id}>
                    <td className="px-6 py-4 text-sm">{test.title}</td>
                    <td className="px-6 py-4 text-sm">{test.test_type}</td>
                    <td className="px-6 py-4 text-sm">{test.status}</td>
                    <td className="px-6 py-4 text-sm">{test.attempt_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Document</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chunks</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Uploaded</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {institute.documents.map((doc) => (
                  <tr key={doc.id}>
                    <td className="px-6 py-4 text-sm">{doc.original_filename}</td>
                    <td className="px-6 py-4 text-sm">{doc.status}</td>
                    <td className="px-6 py-4 text-sm">{doc.chunks_count}</td>
                    <td className="px-6 py-4 text-sm">{new Date(doc.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
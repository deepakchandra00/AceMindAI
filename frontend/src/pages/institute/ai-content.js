import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import useAuthStore from '../../store/authStore';
import DashboardLayout from '../../components/layouts/DashboardLayout';

export default function AIContentPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('documents');
  const [documents, setDocuments] = useState([]);
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  const [generationJobs, setGenerationJobs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.institute_id) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [user, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'documents') {
        await fetchDocuments();
      } else if (activeTab === 'questions') {
        await fetchSuggestedQuestions();
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    const response = await fetch(`/api/ai-content/institutes/${user.institute_id}/documents`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    const data = await response.json();
    setDocuments(data.documents || []);
  };

  const fetchSuggestedQuestions = async () => {
    const response = await fetch(`/api/ai-content/institutes/${user.institute_id}/suggested-questions`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    const data = await response.json();
    setSuggestedQuestions(data.questions || []);
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    const formData = new FormData();
    files.forEach(file => formData.append('documents', file));

    try {
      setLoading(true);
      const response = await fetch(`/api/ai-content/institutes/${user.institute_id}/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });

      const result = await response.json();
      if (response.ok) {
        alert(`${result.results.length} files uploaded successfully`);
        fetchDocuments();
      } else {
        alert('Upload failed: ' + result.error);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuestions = async () => {
    const selectedDocs = documents.filter(d => d.selected).map(d => d.id);
    if (selectedDocs.length === 0) {
      alert('Please select at least one document');
      return;
    }

    const count = parseInt(prompt('How many questions to generate?', '10'));
    if (!count || count < 1 || count > 100) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/ai-content/institutes/${user.institute_id}/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          sources: selectedDocs,
          count,
          type: 'mcq',
          difficultyMix: { easy: 30, medium: 50, hard: 20 }
        })
      });

      const result = await response.json();
      if (response.ok) {
        alert(`Question generation started! Job ID: ${result.jobId}`);
        // Poll for job status
        pollJobStatus(result.jobId);
      } else {
        alert('Generation failed: ' + result.error);
      }
    } catch (error) {
      console.error('Generation error:', error);
      alert('Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const pollJobStatus = async (jobId) => {
    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/ai-content/ai/jobs/${jobId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        
        if (data.job.status === 'completed') {
          alert(`✅ Generated ${data.job.results_count} questions successfully!`);
          if (activeTab === 'questions') fetchSuggestedQuestions();
        } else if (data.job.status === 'failed') {
          alert('❌ Generation failed: ' + data.job.error_message);
        } else {
          setTimeout(checkStatus, 3000); // Check again in 3 seconds
        }
      } catch (error) {
        console.error('Status check error:', error);
      }
    };
    
    setTimeout(checkStatus, 2000); // Start checking after 2 seconds
  };

  const handleQuestionEdit = async (questionId, updates) => {
    try {
      const response = await fetch(`/api/ai-content/suggested-questions/${questionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(updates)
      });

      if (response.ok) {
        fetchSuggestedQuestions();
      } else {
        alert('Failed to update question');
      }
    } catch (error) {
      console.error('Edit error:', error);
      alert('Failed to update question');
    }
  };

  const handleQuestionApproval = async (questionId, status) => {
    const reason = status === 'rejected' ? prompt('Reason for rejection:') : 'Approved for use';
    
    try {
      const response = await fetch(`/api/ai-content/suggested-questions/${questionId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status, reason })
      });

      if (response.ok) {
        fetchSuggestedQuestions();
      } else {
        alert('Failed to update question status');
      }
    } catch (error) {
      console.error('Approval error:', error);
      alert('Failed to update question status');
    }
  };

  return (
    <DashboardLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">AI Content Generation</h1>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'documents', name: 'Documents', icon: '📄' },
              { id: 'generate', name: 'AI Generate', icon: '🤖' },
              { id: 'questions', name: 'Suggested Questions', icon: '❓' }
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
                {tab.icon} {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload PDF Documents
              </label>
              <input
                type="file"
                multiple
                accept=".pdf"
                onChange={handleFileUpload}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setDocuments(docs => docs.map(d => ({ ...d, selected: checked })));
                        }}
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Document
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Chunks
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Uploaded
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <tr key={doc.id}>
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={doc.selected || false}
                          onChange={(e) => {
                            setDocuments(docs => docs.map(d => 
                              d.id === doc.id ? { ...d, selected: e.target.checked } : d
                            ));
                          }}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">
                          {doc.original_filename}
                        </div>
                        <div className="text-sm text-gray-500">
                          {(doc.file_size / 1024 / 1024).toFixed(1)} MB
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          doc.status === 'parsed' ? 'bg-green-100 text-green-800' :
                          doc.status === 'parsing' ? 'bg-yellow-100 text-yellow-800' :
                          doc.status === 'failed' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {doc.chunks_count || 0}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AI Generate Tab */}
        {activeTab === 'generate' && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-4">Generate Questions from Documents</h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">
                Selected documents: {documents.filter(d => d.selected).length}
              </p>
              <button
                onClick={handleGenerateQuestions}
                disabled={loading || documents.filter(d => d.selected).length === 0}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Generating...' : 'Generate Questions'}
              </button>
            </div>

            <div className="text-sm text-gray-500">
              <p>• Select documents from the Documents tab</p>
              <p>• AI will generate MCQ questions with explanations</p>
              <p>• Generated questions will appear in Suggested Questions tab</p>
              <p>• You can edit and approve questions before publishing</p>
            </div>
          </div>
        )}

        {/* Suggested Questions Tab */}
        {activeTab === 'questions' && (
          <div>
            <div className="space-y-4">
              {suggestedQuestions.map((question) => (
                <div key={question.id} className="bg-white p-6 rounded-lg shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h4 className="text-lg font-medium text-gray-900 mb-2">
                        {question.question_text}
                      </h4>
                      
                      {question.options && (
                        <div className="grid grid-cols-2 gap-2 mb-4">
                          {JSON.parse(question.options).map((option, index) => (
                            <div
                              key={index}
                              className={`p-2 rounded border ${
                                index === question.correct_option_idx
                                  ? 'bg-green-50 border-green-200'
                                  : 'bg-gray-50 border-gray-200'
                              }`}
                            >
                              {String.fromCharCode(65 + index)}. {option}
                            </div>
                          ))}
                        </div>
                      )}

                      {question.explanation && (
                        <div className="mb-4">
                          <strong>Explanation:</strong> {question.explanation}
                        </div>
                      )}

                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>Difficulty: {question.difficulty}</span>
                        <span>Confidence: {(question.confidence * 100).toFixed(0)}%</span>
                        <span>Status: {question.status}</span>
                      </div>
                    </div>

                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => {
                          const newText = prompt('Edit question:', question.question_text);
                          if (newText) {
                            handleQuestionEdit(question.id, { questionText: newText });
                          }
                        }}
                        className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      >
                        Edit
                      </button>
                      
                      {question.status === 'draft' && (
                        <>
                          <button
                            onClick={() => handleQuestionApproval(question.id, 'approved')}
                            className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleQuestionApproval(question.id, 'rejected')}
                            className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {suggestedQuestions.length === 0 && !loading && (
                <div className="text-center py-8 text-gray-500">
                  No suggested questions yet. Generate some from your documents!
                </div>
              )}
            </div>
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
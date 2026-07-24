import { useState, useEffect } from 'react';
import { CheckIcon, XMarkIcon, EyeIcon, SparklesIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';

export default function AdminQuestions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    fetchQuestions();
  }, [activeTab]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      // Mock data
      const mockQuestions = [
        {
          id: 1,
          question_text: "What is the capital of India?",
          subject: "Geography",
          difficulty_level: 2,
          status: 'pending',
          source_type: 'ai',
          created_at: new Date(),
          created_by_name: 'AI Generator'
        },
        {
          id: 2,
          question_text: "Who wrote the Indian Constitution?",
          subject: "Polity",
          difficulty_level: 3,
          status: 'approved',
          source_type: 'manual',
          created_at: new Date(),
          created_by_name: 'John Doe'
        }
      ];
      
      setQuestions(mockQuestions.filter(q => q.status === activeTab));
      setLoading(false);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setLoading(false);
    }
  };

  const handleApprove = async (questionId) => {
    try {
      setQuestions(prev => prev.filter(q => q.id !== questionId));
    } catch (error) {
      console.error('Error approving question:', error);
    }
  };

  const handleReject = async (questionId) => {
    try {
      setQuestions(prev => prev.filter(q => q.id !== questionId));
    } catch (error) {
      console.error('Error rejecting question:', error);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <div className="mt-4">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">Question Management</h1>
          <p className="text-neutral-600">Review and approve questions from various sources</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'pending', name: 'Pending Review', count: 15 },
              { id: 'approved', name: 'Approved', count: 1247 },
              { id: 'rejected', name: 'Rejected', count: 23 }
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
                {tab.name} ({tab.count})
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((question) => (
          <div key={question.id} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    question.source_type === 'ai' ? 'bg-purple-100 text-purple-800' :
                    question.source_type === 'manual' ? 'bg-blue-100 text-blue-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {question.source_type === 'ai' && <SparklesIcon className="w-3 h-3 mr-1" />}
                    {question.source_type}
                  </span>
                  <span className="text-sm text-neutral-500">{question.subject}</span>
                  <span className="text-sm text-neutral-500">Difficulty: {question.difficulty_level}/5</span>
                </div>
                
                <h3 className="text-lg font-medium text-neutral-900 mb-2">
                  {question.question_text}
                </h3>
                
                <div className="text-sm text-neutral-500">
                  Created by {question.created_by_name} on {question.created_at.toLocaleDateString()}
                </div>
              </div>
              
              <div className="flex items-center space-x-2 ml-4">
                <button className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100">
                  <EyeIcon className="w-5 h-5" />
                </button>
                
                {activeTab === 'pending' && (
                  <>
                    <button
                      onClick={() => handleApprove(question.id)}
                      className="flex items-center px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700"
                    >
                      <CheckIcon className="w-4 h-4 mr-1" />
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(question.id)}
                      className="flex items-center px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700"
                    >
                      <XMarkIcon className="w-4 h-4 mr-1" />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {questions.length === 0 && (
        <div className="text-center py-12">
          <div className="text-neutral-400 mb-4">
            <SparklesIcon className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">
            No {activeTab} questions
          </h3>
          <p className="text-neutral-600">
            {activeTab === 'pending' ? 'All questions have been reviewed!' : `No ${activeTab} questions found.`}
          </p>
        </div>
      )}
    </div>
  );
}
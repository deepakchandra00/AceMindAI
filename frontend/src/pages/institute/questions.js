import { useState, useEffect } from 'react';
import { PlusIcon, EyeIcon, PencilIcon, TrashIcon, SparklesIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';
import { useRouter } from 'next/router';

export default function InstituteQuestions() {
  const router = useRouter();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    subject: '',
    difficulty: '',
    search: ''
  });

  useEffect(() => {
    fetchQuestions();
  }, [filters]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      // Mock data
      const mockQuestions = [
        {
          id: 1,
          question_text: "Who was the first President of India?",
          subject: "History",
          difficulty_level: 2,
          question_type: "mcq",
          options: ["Dr. Rajendra Prasad", "Jawaharlal Nehru", "Mahatma Gandhi", "Sardar Patel"],
          correct_answer: "A",
          created_at: new Date(),
          source: "Manual Entry"
        },
        {
          id: 2,
          question_text: "Which is the longest river in India?",
          subject: "Geography",
          difficulty_level: 1,
          question_type: "mcq",
          options: ["Yamuna", "Ganga", "Godavari", "Krishna"],
          correct_answer: "B",
          created_at: new Date(),
          source: "AI Generated"
        },
        {
          id: 3,
          question_text: "The Indian Constitution was adopted on which date?",
          subject: "Polity",
          difficulty_level: 3,
          question_type: "mcq",
          options: ["26 January 1950", "15 August 1947", "26 November 1949", "2 October 1948"],
          correct_answer: "C",
          created_at: new Date(),
          source: "Manual Entry"
        }
      ];
      
      let filtered = mockQuestions;
      
      if (filters.subject) {
        filtered = filtered.filter(q => q.subject.toLowerCase().includes(filters.subject.toLowerCase()));
      }
      
      if (filters.difficulty) {
        filtered = filtered.filter(q => q.difficulty_level === parseInt(filters.difficulty));
      }
      
      if (filters.search) {
        filtered = filtered.filter(q => 
          q.question_text.toLowerCase().includes(filters.search.toLowerCase())
        );
      }
      
      setQuestions(filtered);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setLoading(false);
    }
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
        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Question Bank</h1>
            <p className="text-neutral-600">Manage your institute's question collection</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => router.push('/institute/questions/generate')}
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              <SparklesIcon className="w-5 h-5 mr-2" />
              Generate AI
            </button>
            <button
              onClick={() => router.push('/institute/questions/create')}
              className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Add Question
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <input
          type="text"
          placeholder="Search questions..."
          value={filters.search}
          onChange={(e) => setFilters({...filters, search: e.target.value})}
          className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />
        
        <select
          value={filters.subject}
          onChange={(e) => setFilters({...filters, subject: e.target.value})}
          className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="">All Subjects</option>
          <option value="History">History</option>
          <option value="Geography">Geography</option>
          <option value="Polity">Polity</option>
          <option value="Economics">Economics</option>
          <option value="Science">Science</option>
        </select>

        <select
          value={filters.difficulty}
          onChange={(e) => setFilters({...filters, difficulty: e.target.value})}
          className="px-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        >
          <option value="">All Difficulties</option>
          <option value="1">Easy (1)</option>
          <option value="2">Medium (2)</option>
          <option value="3">Hard (3)</option>
          <option value="4">Very Hard (4)</option>
          <option value="5">Expert (5)</option>
        </select>

        <div className="text-sm text-neutral-600 flex items-center">
          Total: {questions.length} questions
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {questions.map((question) => (
          <div key={question.id} className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                    {question.subject}
                  </span>
                  <span className="text-sm text-neutral-500">
                    Difficulty: {question.difficulty_level}/5
                  </span>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    question.source === 'AI Generated' 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {question.source === 'AI Generated' && <SparklesIcon className="w-3 h-3 mr-1" />}
                    {question.source}
                  </span>
                </div>
                
                <h3 className="text-lg font-medium text-neutral-900 mb-3">
                  {question.question_text}
                </h3>
                
                {question.options && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                    {question.options.map((option, index) => (
                      <div 
                        key={index} 
                        className={`p-2 rounded border text-sm ${
                          String.fromCharCode(65 + index) === question.correct_answer
                            ? 'bg-green-50 border-green-200 text-green-800'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-700'
                        }`}
                      >
                        <span className="font-medium">
                          {String.fromCharCode(65 + index)}.
                        </span> {option}
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="text-sm text-neutral-500">
                  Created on {question.created_at.toLocaleDateString()}
                </div>
              </div>
              
              <div className="flex items-center space-x-2 ml-4">
                <button className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100">
                  <EyeIcon className="w-5 h-5" />
                </button>
                <button className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100">
                  <PencilIcon className="w-5 h-5" />
                </button>
                <button className="p-2 text-red-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                  <TrashIcon className="w-5 h-5" />
                </button>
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
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">No questions found</h3>
          <p className="text-neutral-600 mb-4">
            {filters.search || filters.subject || filters.difficulty 
              ? 'Try adjusting your filters to see more questions.'
              : 'Start building your question bank by adding or generating questions.'
            }
          </p>
          <div className="flex justify-center space-x-3">
            <button
              onClick={() => router.push('/institute/questions/generate')}
              className="inline-flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              <SparklesIcon className="w-5 h-5 mr-2" />
              Generate with AI
            </button>
            <button
              onClick={() => router.push('/institute/questions/create')}
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              <PlusIcon className="w-5 h-5 mr-2" />
              Add Manually
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
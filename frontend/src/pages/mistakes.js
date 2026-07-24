import { useState, useEffect } from 'react';
import { 
  BookmarkIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  SparklesIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function MistakeBook() {
  const [mistakes, setMistakes] = useState([]);
  const [srsCards, setSrsCards] = useState([]);
  const [activeTab, setActiveTab] = useState('mistakes');
  const [filters, setFilters] = useState({
    subject: '',
    mastery_level: '',
    resolved: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMistakes();
    fetchSRSCards();
  }, [filters]);

  const fetchMistakes = async () => {
    try {
      // Mock data - replace with actual API call
      const mockMistakes = [
        {
          id: 1,
          question: {
            id: 101,
            question_text: "Which of the following is the capital of Australia?",
            options: ["Sydney", "Melbourne", "Canberra", "Perth"],
            correct_option: 2,
            subject: "Geography",
            topic: "World Capitals"
          },
          mistake_count: 3,
          last_mistake_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          mastery_level: 1,
          next_review_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
          ai_explanation: "Canberra is the capital of Australia. It was chosen as a compromise between Sydney and Melbourne.",
          user_notes: "Remember: Canberra is between Sydney and Melbourne",
          resolved: false
        },
        {
          id: 2,
          question: {
            id: 102,
            question_text: "What is the chemical formula for water?",
            options: ["H2O", "CO2", "NaCl", "CH4"],
            correct_option: 0,
            subject: "Chemistry",
            topic: "Basic Chemistry"
          },
          mistake_count: 1,
          last_mistake_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          mastery_level: 2,
          next_review_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          ai_explanation: "Water consists of two hydrogen atoms and one oxygen atom, hence H2O.",
          user_notes: "",
          resolved: false
        }
      ];
      
      setMistakes(mockMistakes);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching mistakes:', error);
      setLoading(false);
    }
  };

  const fetchSRSCards = async () => {
    try {
      // Mock SRS cards due today
      const mockSRSCards = [
        {
          id: 1,
          question_id: 101,
          due_at: new Date(),
          interval_days: 1,
          ease_factor: 2.5,
          question: {
            question_text: "Which of the following is the capital of Australia?",
            subject: "Geography"
          }
        }
      ];
      
      setSrsCards(mockSRSCards);
    } catch (error) {
      console.error('Error fetching SRS cards:', error);
    }
  };

  const markAsResolved = async (mistakeId) => {
    try {
      setMistakes(prev => 
        prev.map(mistake => 
          mistake.id === mistakeId 
            ? { ...mistake, resolved: true }
            : mistake
        )
      );
    } catch (error) {
      console.error('Error marking as resolved:', error);
    }
  };

  const updateNotes = async (mistakeId, notes) => {
    try {
      setMistakes(prev => 
        prev.map(mistake => 
          mistake.id === mistakeId 
            ? { ...mistake, user_notes: notes }
            : mistake
        )
      );
    } catch (error) {
      console.error('Error updating notes:', error);
    }
  };

  const deleteMistake = async (mistakeId) => {
    try {
      setMistakes(prev => prev.filter(mistake => mistake.id !== mistakeId));
    } catch (error) {
      console.error('Error deleting mistake:', error);
    }
  };

  const completeSRSReview = async (cardId, quality) => {
    try {
      // Remove from SRS cards after review
      setSrsCards(prev => prev.filter(card => card.id !== cardId));
    } catch (error) {
      console.error('Error completing SRS review:', error);
    }
  };

  const getMasteryLevelText = (level) => {
    const levels = {
      0: { text: 'New', color: 'bg-red-100 text-red-800' },
      1: { text: 'Learning', color: 'bg-yellow-100 text-yellow-800' },
      2: { text: 'Review', color: 'bg-blue-100 text-blue-800' },
      3: { text: 'Mastered', color: 'bg-green-100 text-green-800' }
    };
    return levels[level] || levels[0];
  };

  const filteredMistakes = mistakes.filter(mistake => {
    if (filters.subject && mistake.question.subject !== filters.subject) return false;
    if (filters.mastery_level && mistake.mastery_level.toString() !== filters.mastery_level) return false;
    if (filters.resolved && mistake.resolved.toString() !== filters.resolved) return false;
    return true;
  });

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
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">Mistake Book & SRS</h1>
        <p className="text-neutral-600">Review your mistakes and practice with spaced repetition</p>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('mistakes')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'mistakes'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
              }`}
            >
              Mistake Book ({filteredMistakes.length})
            </button>
            <button
              onClick={() => setActiveTab('srs')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'srs'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
              }`}
            >
              SRS Review ({srsCards.length} due)
            </button>
          </nav>
        </div>
      </div>

      {activeTab === 'mistakes' ? (
        <div>
          {/* Filters */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={filters.subject}
              onChange={(e) => setFilters({...filters, subject: e.target.value})}
              className="px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Subjects</option>
              <option value="Geography">Geography</option>
              <option value="Chemistry">Chemistry</option>
              <option value="History">History</option>
            </select>

            <select
              value={filters.mastery_level}
              onChange={(e) => setFilters({...filters, mastery_level: e.target.value})}
              className="px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Mastery Levels</option>
              <option value="0">New</option>
              <option value="1">Learning</option>
              <option value="2">Review</option>
              <option value="3">Mastered</option>
            </select>

            <select
              value={filters.resolved}
              onChange={(e) => setFilters({...filters, resolved: e.target.value})}
              className="px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="false">Unresolved</option>
              <option value="true">Resolved</option>
            </select>

            <button className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              Generate Quiz from Mistakes
            </button>
          </div>

          {/* Mistakes List */}
          <div className="space-y-4">
            {filteredMistakes.map((mistake) => (
              <MistakeCard
                key={mistake.id}
                mistake={mistake}
                onResolve={() => markAsResolved(mistake.id)}
                onUpdateNotes={(notes) => updateNotes(mistake.id, notes)}
                onDelete={() => deleteMistake(mistake.id)}
              />
            ))}
          </div>

          {filteredMistakes.length === 0 && (
            <div className="text-center py-12">
              <BookmarkIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-neutral-900 mb-2">No Mistakes Found</h3>
              <p className="text-neutral-600">Great job! Keep practicing to maintain your performance.</p>
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* SRS Cards */}
          <div className="mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">Spaced Repetition System</h3>
              <p className="text-blue-800">
                Review these cards to strengthen your memory. The system will schedule future reviews based on your performance.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {srsCards.map((card) => (
              <SRSCard
                key={card.id}
                card={card}
                onComplete={(quality) => completeSRSReview(card.id, quality)}
              />
            ))}
          </div>

          {srsCards.length === 0 && (
            <div className="text-center py-12">
              <ClockIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-neutral-900 mb-2">No Reviews Due</h3>
              <p className="text-neutral-600">Check back later for scheduled reviews!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MistakeCard({ mistake, onResolve, onUpdateNotes, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState(mistake.user_notes);
  const masteryLevel = getMasteryLevelText(mistake.mastery_level);

  const handleSaveNotes = () => {
    onUpdateNotes(notes);
    setIsEditing(false);
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border p-6 ${
      mistake.resolved ? 'border-green-200 bg-green-50' : 'border-neutral-200'
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${masteryLevel.color}`}>
              {masteryLevel.text}
            </span>
            <span className="text-sm text-neutral-500">{mistake.question.subject}</span>
            <span className="text-sm text-neutral-500">
              Mistakes: {mistake.mistake_count}
            </span>
          </div>
          
          <h3 className="text-lg font-semibold text-neutral-900 mb-3">
            {mistake.question.question_text}
          </h3>
          
          <div className="space-y-2 mb-4">
            {mistake.question.options.map((option, index) => (
              <div
                key={index}
                className={`p-2 rounded border ${
                  index === mistake.question.correct_option
                    ? 'bg-green-100 border-green-300 text-green-800'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <span className="font-medium mr-2">{String.fromCharCode(65 + index)}.</span>
                {option}
                {index === mistake.question.correct_option && (
                  <CheckCircleIcon className="w-4 h-4 inline ml-2 text-green-600" />
                )}
              </div>
            ))}
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {!mistake.resolved && (
            <button
              onClick={onResolve}
              className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
              title="Mark as resolved"
            >
              <CheckCircleIcon className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
            title="Edit notes"
          >
            <PencilIcon className="w-5 h-5" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
            title="Delete mistake"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* AI Explanation */}
      {mistake.ai_explanation && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center mb-2">
            <SparklesIcon className="w-4 h-4 text-blue-600 mr-2" />
            <span className="text-sm font-medium text-blue-900">AI Explanation</span>
          </div>
          <p className="text-blue-800 text-sm">{mistake.ai_explanation}</p>
        </div>
      )}

      {/* User Notes */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-neutral-700 mb-2">Your Notes</label>
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="Add your notes here..."
            />
            <div className="flex space-x-2">
              <button
                onClick={handleSaveNotes}
                className="px-3 py-1 bg-primary-600 text-white text-sm rounded hover:bg-primary-700"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setNotes(mistake.user_notes);
                }}
                className="px-3 py-1 bg-neutral-300 text-neutral-700 text-sm rounded hover:bg-neutral-400"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-neutral-600 text-sm">
            {mistake.user_notes || "No notes added yet. Click edit to add notes."}
          </p>
        )}
      </div>

      {/* Review Schedule */}
      <div className="text-sm text-neutral-500">
        Next review: {mistake.next_review_date.toLocaleDateString()}
      </div>
    </div>
  );
}

function SRSCard({ card, onComplete }) {
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);

  const handleSubmit = () => {
    setShowResult(true);
  };

  const handleQualitySelect = (quality) => {
    onComplete(quality);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-neutral-500">{card.question.subject}</span>
          <span className="text-sm text-neutral-500">
            Interval: {card.interval_days} days
          </span>
        </div>
        <h3 className="text-lg font-semibold text-neutral-900">
          {card.question.question_text}
        </h3>
      </div>

      {!showResult ? (
        <div className="text-center">
          <button
            onClick={() => setShowResult(true)}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            Show Answer
          </button>
        </div>
      ) : (
        <div>
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800">Review the correct answer and rate your recall quality.</p>
          </div>

          <div className="mb-6">
            <h4 className="font-medium text-neutral-900 mb-3">How well did you remember?</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { quality: 1, label: 'Again', color: 'bg-red-100 text-red-800 hover:bg-red-200' },
                { quality: 2, label: 'Hard', color: 'bg-orange-100 text-orange-800 hover:bg-orange-200' },
                { quality: 3, label: 'Good', color: 'bg-blue-100 text-blue-800 hover:bg-blue-200' },
                { quality: 4, label: 'Easy', color: 'bg-green-100 text-green-800 hover:bg-green-200' }
              ].map((option) => (
                <button
                  key={option.quality}
                  onClick={() => handleQualitySelect(option.quality)}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${option.color}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getMasteryLevelText(level) {
  const levels = {
    0: { text: 'New', color: 'bg-red-100 text-red-800' },
    1: { text: 'Learning', color: 'bg-yellow-100 text-yellow-800' },
    2: { text: 'Review', color: 'bg-blue-100 text-blue-800' },
    3: { text: 'Mastered', color: 'bg-green-100 text-green-800' }
  };
  return levels[level] || levels[0];
}
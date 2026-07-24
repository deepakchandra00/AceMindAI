import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { 
  BookmarkIcon, 
  ShareIcon, 
  PlayIcon,
  HeartIcon,
  ClockIcon,
  TagIcon,
  BookOpenIcon
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function DailyFeed() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedContent, setSelectedContent] = useState(null);
  const [showQuiz, setShowQuiz] = useState(false);

  const subjects = [
    { id: 'all', name: 'All' },
    { id: 'Current Affairs', name: 'Current Affairs' },
    { id: 'Mathematics', name: 'Mathematics' },
    { id: 'Science', name: 'Science' },
    { id: 'History', name: 'History' },
    { id: 'Geography', name: 'Geography' }
  ];

  useEffect(() => {
    fetchContent();
  }, [selectedSubject]);

  const fetchContent = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSubject !== 'all') {
        params.append('subject', selectedSubject);
      }

      const response = await axios.get(`/api/daily-feed?${params}`, {
        headers: isAuthenticated ? { Authorization: `Bearer ${token}` } : {}
      });
      
      setContent(response.data.content);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching content:', error);
      setLoading(false);
    }
  };

  const handleBookmark = async (contentId) => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    try {
      const response = await axios.post(`/api/daily-feed/${contentId}/bookmark`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setContent(content.map(item => 
        item.id === contentId 
          ? { ...item, is_bookmarked: response.data.bookmarked }
          : item
      ));
    } catch (error) {
      console.error('Error bookmarking:', error);
    }
  };

  const handleShare = async (contentItem) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: contentItem.title,
          text: contentItem.content.substring(0, 100) + '...',
          url: window.location.origin + `/daily-feed/${contentItem.id}`
        });

        if (isAuthenticated) {
          await axios.post(`/api/daily-feed/${contentItem.id}/share`, {}, {
            headers: { Authorization: `Bearer ${token}` }
          });
        }
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      // Fallback for browsers without Web Share API
      navigator.clipboard.writeText(window.location.origin + `/daily-feed/${contentItem.id}`);
      alert('Link copied to clipboard!');
    }
  };

  const handleReadMore = async (contentItem) => {
    setSelectedContent(contentItem);
    
    if (isAuthenticated) {
      try {
        const response = await axios.get(`/api/daily-feed/${contentItem.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setSelectedContent(response.data.content);
      } catch (error) {
        console.error('Error fetching content details:', error);
      }
    }
  };

  const startQuiz = async (contentId) => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    try {
      const response = await axios.post(`/api/daily-feed/${contentId}/quiz/start`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setShowQuiz(response.data.questions);
    } catch (error) {
      console.error('Error starting quiz:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-neutral-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-neutral-900 mb-4">Daily Knowledge Feed</h1>
          
          {/* Subject Filter */}
          <div className="flex space-x-2 overflow-x-auto pb-2">
            {subjects.map((subject) => (
              <button
                key={subject.id}
                onClick={() => setSelectedSubject(subject.id)}
                className={`px-4 py-2 text-sm font-medium rounded-full whitespace-nowrap transition-colors ${
                  selectedSubject === subject.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {subject.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content Feed */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="space-y-6">
          {content.map((item, index) => (
            <ContentCard
              key={item.id}
              content={item}
              onBookmark={handleBookmark}
              onShare={handleShare}
              onReadMore={handleReadMore}
              onStartQuiz={startQuiz}
              isAuthenticated={isAuthenticated}
              index={index}
            />
          ))}
        </div>

        {content.length === 0 && (
          <div className="text-center py-12">
            <BookOpenIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-neutral-900 mb-2">No content available</h3>
            <p className="text-neutral-500">Check back later for new updates.</p>
          </div>
        )}
      </div>

      {/* Content Modal */}
      {selectedContent && (
        <ContentModal
          content={selectedContent}
          onClose={() => setSelectedContent(null)}
          onStartQuiz={startQuiz}
          isAuthenticated={isAuthenticated}
        />
      )}

      {/* Quiz Modal */}
      {showQuiz && (
        <QuizModal
          questions={showQuiz}
          contentId={selectedContent?.id}
          onClose={() => setShowQuiz(false)}
          token={token}
        />
      )}
    </div>
  );
}

const ContentCard = ({ content, onBookmark, onShare, onReadMore, onStartQuiz, isAuthenticated, index }) => {
  const getContentTypeColor = (type) => {
    switch (type) {
      case 'news': return 'bg-blue-100 text-blue-800';
      case 'concept': return 'bg-green-100 text-green-800';
      case 'tip': return 'bg-purple-100 text-purple-800';
      default: return 'bg-neutral-100 text-neutral-800';
    }
  };

  const getReadTime = (content) => {
    const words = content.split(' ').length;
    return Math.ceil(words / 200); // Average reading speed
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white rounded-2xl shadow-sm border border-neutral-100 overflow-hidden hover:shadow-md transition-shadow"
    >
      {content.image_url && (
        <div className="aspect-video bg-neutral-100">
          <img
            src={content.image_url}
            alt={content.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${getContentTypeColor(content.content_type)}`}>
              {content.content_type.toUpperCase()}
            </span>
            {content.category && (
              <span className="flex items-center text-xs text-neutral-500">
                <TagIcon className="w-3 h-3 mr-1" />
                {content.category}
              </span>
            )}
          </div>
          
          <div className="flex items-center text-xs text-neutral-500">
            <ClockIcon className="w-3 h-3 mr-1" />
            {getReadTime(content.content)} min read
          </div>
        </div>

        <h2 className="text-xl font-semibold text-neutral-900 mb-3 line-clamp-2">
          {content.title}
        </h2>

        <p className="text-neutral-600 mb-4 line-clamp-3">
          {content.content}
        </p>

        <div className="flex items-center justify-between">
          <button
            onClick={() => onReadMore(content)}
            className="text-primary-600 hover:text-primary-700 font-medium text-sm"
          >
            Read More
          </button>

          <div className="flex items-center space-x-3">
            {content.quiz_count > 0 && (
              <button
                onClick={() => onStartQuiz(content.id)}
                className="flex items-center text-sm text-green-600 hover:text-green-700"
              >
                <PlayIcon className="w-4 h-4 mr-1" />
                Quiz ({content.quiz_count})
              </button>
            )}

            <button
              onClick={() => onShare(content)}
              className="text-neutral-500 hover:text-neutral-700"
            >
              <ShareIcon className="w-5 h-5" />
            </button>

            {isAuthenticated && (
              <button
                onClick={() => onBookmark(content.id)}
                className="text-neutral-500 hover:text-neutral-700"
              >
                {content.is_bookmarked ? (
                  <BookmarkSolidIcon className="w-5 h-5 text-primary-600" />
                ) : (
                  <BookmarkIcon className="w-5 h-5" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ContentModal = ({ content, onClose, onStartQuiz, isAuthenticated }) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-neutral-900">{content.title}</h2>
            <button
              onClick={onClose}
              className="text-neutral-500 hover:text-neutral-700"
            >
              ✕
            </button>
          </div>

          <div className="prose max-w-none mb-6">
            <p className="text-neutral-700 leading-relaxed">{content.content}</p>
          </div>

          {isAuthenticated && content.quiz_count > 0 && (
            <button
              onClick={() => onStartQuiz(content.id)}
              className="btn-primary flex items-center"
            >
              <PlayIcon className="w-5 h-5 mr-2" />
              Take Quiz ({content.quiz_count} questions)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const QuizModal = ({ questions, contentId, onClose, token }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState(null);

  const handleAnswer = (questionId, answer) => {
    setAnswers({ ...answers, [questionId]: answer });
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      submitQuiz();
    }
  };

  const submitQuiz = async () => {
    try {
      const response = await axios.post(`/api/daily-feed/${contentId}/quiz/submit`, {
        answers: Object.entries(answers).map(([questionId, answer]) => ({
          questionId: parseInt(questionId),
          answer
        }))
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setResults(response.data);
      setShowResults(true);
    } catch (error) {
      console.error('Error submitting quiz:', error);
    }
  };

  if (showResults) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-6">
          <h3 className="text-xl font-bold text-center mb-4">Quiz Results</h3>
          
          <div className="text-center mb-6">
            <div className="text-4xl font-bold text-primary-600 mb-2">{results.score}%</div>
            <p className="text-neutral-600">
              {results.correctCount} out of {results.totalQuestions} correct
            </p>
          </div>

          <button onClick={onClose} className="btn-primary w-full">
            Close
          </button>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">
            Question {currentQuestion + 1} of {questions.length}
          </h3>
          <button onClick={onClose} className="text-neutral-500 hover:text-neutral-700">
            ✕
          </button>
        </div>

        <div className="mb-6">
          <h4 className="text-xl font-medium mb-4">{question.question_text}</h4>
          
          <div className="space-y-3">
            {question.options.map((option, index) => {
              const letter = String.fromCharCode(65 + index);
              return (
                <button
                  key={index}
                  onClick={() => handleAnswer(question.id, letter)}
                  className={`w-full p-4 text-left rounded-xl border-2 transition-colors ${
                    answers[question.id] === letter
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <span className="font-medium mr-3">{letter})</span>
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-between">
          <button
            onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
            disabled={currentQuestion === 0}
            className="btn-secondary disabled:opacity-50"
          >
            Previous
          </button>
          
          <button
            onClick={handleNext}
            disabled={!answers[question.id]}
            className="btn-primary disabled:opacity-50"
          >
            {currentQuestion === questions.length - 1 ? 'Submit' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
};
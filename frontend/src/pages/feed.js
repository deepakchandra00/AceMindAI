import { useState, useEffect } from 'react';
import { 
  BookmarkIcon, 
  ShareIcon, 
  SpeakerWaveIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlayIcon
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';

import BackButton from '../components/common/BackButton';

export default function Feed() {
  const [cards, setCards] = useState([]);
  const [currentCard, setCurrentCard] = useState(0);
  const [bookmarked, setBookmarked] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTodaysCards();
  }, []);

  const fetchTodaysCards = async () => {
    try {
      // Mock data - replace with actual API call
      const mockCards = [
        {
          id: 1,
          title: "India's Digital Economy Growth",
          category: "Economy",
          body: "India's digital economy is projected to reach $1 trillion by 2025, driven by increased internet penetration and digital payment adoption. The government's Digital India initiative has accelerated this transformation.",
          image_url: "/images/digital-economy.jpg",
          quiz: {
            question_text: "What is the projected value of India's digital economy by 2025?",
            options: ["$500 billion", "$750 billion", "$1 trillion", "$1.5 trillion"],
            correct_option: 2,
            explanation: "According to recent projections, India's digital economy is expected to reach $1 trillion by 2025."
          }
        },
        {
          id: 2,
          title: "Climate Change Impact on Agriculture",
          category: "Environment",
          body: "Rising temperatures and changing rainfall patterns are significantly affecting crop yields across India. Farmers are adopting climate-resilient practices and drought-resistant crop varieties.",
          image_url: "/images/climate-agriculture.jpg",
          quiz: {
            question_text: "Which factor is NOT mentioned as affecting agriculture due to climate change?",
            options: ["Rising temperatures", "Changing rainfall patterns", "Soil erosion", "Crop yield reduction"],
            correct_option: 2,
            explanation: "The passage mentions rising temperatures, changing rainfall patterns, and crop yield reduction, but not soil erosion specifically."
          }
        }
      ];
      
      setCards(mockCards);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching cards:', error);
      setLoading(false);
    }
  };

  const toggleBookmark = (cardId) => {
    const newBookmarked = new Set(bookmarked);
    if (newBookmarked.has(cardId)) {
      newBookmarked.delete(cardId);
    } else {
      newBookmarked.add(cardId);
    }
    setBookmarked(newBookmarked);
  };

  const shareCard = (card) => {
    if (navigator.share) {
      navigator.share({
        title: card.title,
        text: card.body,
        url: window.location.href
      });
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(`${card.title}\n\n${card.body}\n\n${window.location.href}`);
    }
  };

  const playAudio = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      speechSynthesis.speak(utterance);
    }
  };

  const nextCard = () => {
    setCurrentCard((prev) => (prev + 1) % cards.length);
  };

  const prevCard = () => {
    setCurrentCard((prev) => (prev - 1 + cards.length) % cards.length);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-neutral-900 mb-4">No cards available today</h2>
        <p className="text-neutral-600">Check back later for new content!</p>
      </div>
    );
  }

  const card = cards[currentCard];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">Daily Feed</h1>
        <p className="text-neutral-600">Stay updated with curated content and quick quizzes</p>
      </div>

      {/* Card Navigation */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={prevCard}
          disabled={cards.length <= 1}
          className="flex items-center px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeftIcon className="w-4 h-4 mr-2" />
          Previous
        </button>
        
        <div className="flex space-x-2">
          {cards.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentCard(index)}
              className={`w-3 h-3 rounded-full ${
                index === currentCard ? 'bg-primary-600' : 'bg-neutral-300'
              }`}
            />
          ))}
        </div>
        
        <button
          onClick={nextCard}
          disabled={cards.length <= 1}
          className="flex items-center px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRightIcon className="w-4 h-4 ml-2" />
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Card Header */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex items-center justify-between mb-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800">
              {card.category}
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => playAudio(card.body)}
                className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100"
              >
                <SpeakerWaveIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => toggleBookmark(card.id)}
                className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100"
              >
                {bookmarked.has(card.id) ? (
                  <BookmarkSolidIcon className="w-5 h-5 text-primary-600" />
                ) : (
                  <BookmarkIcon className="w-5 h-5" />
                )}
              </button>
              <button
                onClick={() => shareCard(card)}
                className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100"
              >
                <ShareIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-3">{card.title}</h2>
        </div>

        {/* Card Content */}
        <div className="p-6">
          {card.image_url && (
            <img
              src={card.image_url}
              alt={card.title}
              className="w-full h-48 object-cover rounded-lg mb-4"
            />
          )}
          <p className="text-neutral-700 leading-relaxed text-lg">{card.body}</p>
        </div>

        {/* Quiz Section */}
        {card.quiz && (
          <div className="p-6 bg-neutral-50 border-t border-neutral-200">
            <div className="flex items-center mb-4">
              <PlayIcon className="w-5 h-5 text-primary-600 mr-2" />
              <h3 className="text-lg font-semibold text-neutral-900">Quick Quiz</h3>
            </div>
            <QuizComponent quiz={card.quiz} />
          </div>
        )}
      </div>
    </div>
  );
}

function QuizComponent({ quiz }) {
  const [selectedOption, setSelectedOption] = useState(null);
  const [showResult, setShowResult] = useState(false);

  const handleSubmit = () => {
    if (selectedOption !== null) {
      setShowResult(true);
    }
  };

  const resetQuiz = () => {
    setSelectedOption(null);
    setShowResult(false);
  };

  return (
    <div className="space-y-4">
      <p className="font-medium text-neutral-900">{quiz.question_text}</p>
      
      <div className="space-y-2">
        {quiz.options.map((option, index) => (
          <button
            key={index}
            onClick={() => !showResult && setSelectedOption(index)}
            disabled={showResult}
            className={`w-full text-left p-3 rounded-lg border transition-colors ${
              showResult
                ? index === quiz.correct_option
                  ? 'bg-green-100 border-green-300 text-green-800'
                  : index === selectedOption
                  ? 'bg-red-100 border-red-300 text-red-800'
                  : 'bg-neutral-100 border-neutral-300 text-neutral-600'
                : selectedOption === index
                ? 'bg-primary-100 border-primary-300 text-primary-800'
                : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
            }`}
          >
            <span className="font-medium mr-2">{String.fromCharCode(65 + index)}.</span>
            {option}
          </button>
        ))}
      </div>

      {showResult && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Explanation:</strong> {quiz.explanation}
          </p>
        </div>
      )}

      <div className="flex space-x-3">
        {!showResult ? (
          <button
            onClick={handleSubmit}
            disabled={selectedOption === null}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Submit Answer
          </button>
        ) : (
          <button
            onClick={resetQuiz}
            className="px-4 py-2 bg-neutral-600 text-white rounded-lg hover:bg-neutral-700"
          >
            Try Again
          </button>
        )}
      </div>
    </div>
  );
}
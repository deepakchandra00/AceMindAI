import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { io } from 'socket.io-client';
import {
  ClockIcon,
  UserGroupIcon,
  TrophyIcon,
  CheckCircleIcon,
  XCircleIcon,
  FireIcon
} from '@heroicons/react/24/outline';
import useAuthStore from '../../store/authStore';

const LiveQuiz = ({ testId, onExit }) => {
  const { user, token } = useAuthStore();
  const [socket, setSocket] = useState(null);
  const [quizState, setQuizState] = useState('connecting'); // connecting, waiting, active, finished
  const [quiz, setQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  const timerRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001', {
      auth: { token }
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    // Socket event listeners
    newSocket.on('connect', () => {
      console.log('Connected to quiz server');
      newSocket.emit('join-quiz', { testId });
    });

    newSocket.on('quiz-joined', (data) => {
      setQuiz(data.quiz);
      setParticipants(data.quiz.participants);
      setTotalQuestions(data.quiz.totalQuestions);
      setQuizState(data.quiz.status);
    });

    newSocket.on('participant-joined', (data) => {
      setParticipants(prev => [...prev.filter(p => p.userId !== data.participant.userId), data.participant]);
    });

    newSocket.on('participant-left', (data) => {
      setParticipants(prev => prev.filter(p => p.userId !== data.userId));
    });

    newSocket.on('quiz-started', (data) => {
      setQuizState('active');
      setError('');
    });

    newSocket.on('new-question', (data) => {
      setCurrentQuestion(data.question);
      setQuestionNumber(data.questionNumber);
      setTotalQuestions(data.totalQuestions);
      setTimeLeft(data.timeLimit);
      setSelectedAnswer('');
      setIsSubmitting(false);
      
      // Start countdown timer
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    });

    newSocket.on('answer-submitted', (data) => {
      setScore(data.score);
      setIsSubmitting(false);
    });

    newSocket.on('leaderboard-updated', (data) => {
      setLeaderboard(data.leaderboard);
    });

    newSocket.on('quiz-finished', (data) => {
      setQuizState('finished');
      setLeaderboard(data.finalLeaderboard);
      if (timerRef.current) clearInterval(timerRef.current);
    });

    newSocket.on('quiz-error', (data) => {
      setError(data.message);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from quiz server');
    });

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      newSocket.disconnect();
    };
  }, [testId, token]);

  const submitAnswer = () => {
    if (!selectedAnswer || isSubmitting || !currentQuestion) return;
    
    setIsSubmitting(true);
    const timeSpent = (currentQuestion.timeLimit || 30) - timeLeft;
    
    socket.emit('submit-answer', {
      testId,
      questionId: currentQuestion.id,
      answer: selectedAnswer,
      timeSpent
    });
  };

  const startQuiz = () => {
    socket.emit('start-quiz', { testId });
  };

  const leaveQuiz = () => {
    socket.emit('leave-quiz', { testId });
    onExit();
  };

  const renderConnecting = () => (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="loading-spinner mb-4"></div>
        <p className="text-gray-600">Connecting to quiz...</p>
      </div>
    </div>
  );

  const renderWaiting = () => (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-accent-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="card text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{quiz?.title}</h1>
          <p className="text-gray-600 mb-4">Waiting for quiz to start...</p>
          
          <div className="flex items-center justify-center space-x-6 mb-6">
            <div className="flex items-center text-gray-600">
              <UserGroupIcon className="w-5 h-5 mr-2" />
              {participants.length} participants
            </div>
            <div className="flex items-center text-gray-600">
              <ClockIcon className="w-5 h-5 mr-2" />
              {totalQuestions} questions
            </div>
          </div>

          {user.role === 'admin' || user.role === 'institute' ? (
            <button
              onClick={startQuiz}
              className="btn-primary mb-4"
              disabled={participants.length === 0}
            >
              Start Quiz
            </button>
          ) : (
            <p className="text-gray-500 mb-4">Waiting for instructor to start...</p>
          )}

          <button onClick={leaveQuiz} className="btn-secondary">
            Leave Quiz
          </button>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Participants ({participants.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {participants.map((participant, index) => (
              <div key={participant.userId} className="flex items-center p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3">
                  {participant.name.charAt(0)}
                </div>
                <span className="text-sm font-medium text-gray-900">{participant.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderActiveQuiz = () => (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="card mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                Question {questionNumber} of {totalQuestions}
              </div>
              <div className="flex items-center text-primary-600">
                <TrophyIcon className="w-4 h-4 mr-1" />
                Score: {score}
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className={`flex items-center ${timeLeft <= 10 ? 'text-red-600' : 'text-gray-600'}`}>
                <ClockIcon className="w-4 h-4 mr-1" />
                {timeLeft}s
              </div>
              <div className="flex items-center text-gray-600">
                <UserGroupIcon className="w-4 h-4 mr-1" />
                {participants.length}
              </div>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(questionNumber / totalQuestions) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Question */}
        {currentQuestion && (
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card mb-6"
          >
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              {currentQuestion.text}
            </h2>

            {currentQuestion.type === 'mcq' && (
              <div className="space-y-3">
                {currentQuestion.options.map((option, index) => {
                  const optionLetter = String.fromCharCode(65 + index);
                  return (
                    <motion.button
                      key={index}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedAnswer(optionLetter)}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        selectedAnswer === optionLetter
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      disabled={isSubmitting}
                    >
                      <div className="flex items-center">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-3 ${
                          selectedAnswer === optionLetter
                            ? 'border-primary-500 bg-primary-500 text-white'
                            : 'border-gray-300'
                        }`}>
                          {optionLetter}
                        </div>
                        <span className="text-gray-900">{option}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex justify-between items-center">
              <div className="text-sm text-gray-500">
                {selectedAnswer ? `Selected: ${selectedAnswer}` : 'Select an answer'}
              </div>
              
              <button
                onClick={submitAnswer}
                disabled={!selectedAnswer || isSubmitting}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Answer'}
              </button>
            </div>
          </motion.div>
        )}

        {/* Live Leaderboard */}
        {leaderboard.length > 0 && (
          <div className="card">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <TrophyIcon className="w-5 h-5 mr-2 text-yellow-500" />
              Live Leaderboard
            </h3>
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((participant, index) => (
                <div
                  key={participant.userId}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    participant.userId === user.id ? 'bg-primary-50 border border-primary-200' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold mr-3 ${
                      index === 0 ? 'bg-yellow-500 text-white' :
                      index === 1 ? 'bg-gray-400 text-white' :
                      index === 2 ? 'bg-orange-600 text-white' :
                      'bg-gray-200 text-gray-600'
                    }`}>
                      {index + 1}
                    </div>
                    <span className="font-medium">{participant.name}</span>
                    {participant.userId === user.id && (
                      <span className="ml-2 text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">You</span>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-primary-600">{participant.score}</span>
                    <span className="text-xs text-gray-500">({participant.answersCount} answers)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderFinished = () => (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-accent-50 p-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card text-center mb-6"
        >
          <div className="mb-6">
            <TrophyIcon className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Quiz Completed!</h1>
            <p className="text-gray-600">Great job everyone!</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-primary-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-primary-600">{score}</div>
              <div className="text-sm text-gray-600">Your Score</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {leaderboard.findIndex(p => p.userId === user.id) + 1}
              </div>
              <div className="text-sm text-gray-600">Your Rank</div>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{participants.length}</div>
              <div className="text-sm text-gray-600">Total Participants</div>
            </div>
          </div>

          <button onClick={leaveQuiz} className="btn-primary">
            Back to Dashboard
          </button>
        </motion.div>

        {/* Final Leaderboard */}
        <div className="card">
          <h3 className="text-xl font-semibold mb-6 text-center">Final Leaderboard</h3>
          <div className="space-y-3">
            {leaderboard.map((participant, index) => (
              <motion.div
                key={participant.userId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`flex items-center justify-between p-4 rounded-lg ${
                  participant.userId === user.id ? 'bg-primary-50 border-2 border-primary-200' : 'bg-gray-50'
                }`}
              >
                <div className="flex items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mr-4 ${
                    index === 0 ? 'bg-yellow-500' :
                    index === 1 ? 'bg-gray-400' :
                    index === 2 ? 'bg-orange-600' :
                    'bg-gray-300'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">{participant.name}</div>
                    <div className="text-sm text-gray-500">{participant.answersCount} answers</div>
                  </div>
                  {participant.userId === user.id && (
                    <FireIcon className="w-5 h-5 text-orange-500 ml-2" />
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-primary-600">{participant.score}</div>
                  <div className="text-sm text-gray-500">points</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="card text-center max-w-md">
          <XCircleIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Quiz Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button onClick={onExit} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  switch (quizState) {
    case 'connecting':
      return renderConnecting();
    case 'waiting':
      return renderWaiting();
    case 'active':
      return renderActiveQuiz();
    case 'finished':
      return renderFinished();
    default:
      return renderConnecting();
  }
};

export default LiveQuiz;
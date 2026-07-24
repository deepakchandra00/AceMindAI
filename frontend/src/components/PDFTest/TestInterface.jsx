import React, { useState, useEffect } from 'react';
import { Clock, ChevronLeft, ChevronRight, CheckCircle, AlertCircle } from 'lucide-react';

const TestInterface = ({ testId, mode = 'test' }) => {
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [attemptId, setAttemptId] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    if (mode === 'test') {
      startTest();
    } else {
      loadTestWithSolutions();
    }
  }, [testId, mode]);

  useEffect(() => {
    if (timeLeft > 0 && !isSubmitted) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !isSubmitted && attemptId) {
      handleSubmit();
    }
  }, [timeLeft, isSubmitted, attemptId]);

  const startTest = async () => {
    try {
      const response = await fetch(`/api/pdf-test/tests/${testId}/start`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const data = await response.json();
      if (data.success) {
        setTest(data.data.test);
        setQuestions(data.data.questions);
        setAttemptId(data.data.attemptId);
        setTimeLeft(data.data.test.duration_minutes * 60);
      }
    } catch (error) {
      console.error('Error starting test:', error);
    }
  };

  const loadTestWithSolutions = async () => {
    try {
      const response = await fetch(`/api/pdf-test/tests/${testId}/solutions`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      const data = await response.json();
      if (data.success) {
        setQuestions(data.data);
        setShowSolution(true);
      }
    } catch (error) {
      console.error('Error loading solutions:', error);
    }
  };

  const handleAnswerSelect = (questionId, selectedOption) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: selectedOption
    }));
  };

  const handleSubmit = async () => {
    if (!attemptId) return;

    try {
      const response = await fetch(`/api/pdf-test/tests/${testId}/submit/${attemptId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ answers })
      });
      
      const data = await response.json();
      if (data.success) {
        setResult(data.data);
        setIsSubmitted(true);
      }
    } catch (error) {
      console.error('Error submitting test:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentQ = questions[currentQuestion];

  if (isSubmitted && result) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <CheckCircle className="mx-auto text-green-500 mb-4" size={64} />
          <h2 className="text-3xl font-bold mb-4">Test Completed!</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{result.percentage}%</div>
              <div className="text-sm text-gray-600">Score</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{result.correctAnswers}</div>
              <div className="text-sm text-gray-600">Correct</div>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{result.totalQuestions - result.correctAnswers}</div>
              <div className="text-sm text-gray-600">Incorrect</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-gray-600">{formatTime(result.timeTaken)}</div>
              <div className="text-sm text-gray-600">Time Taken</div>
            </div>
          </div>

          <div className="flex gap-4 justify-center">
            <button
              onClick={() => window.location.href = `/pdf-test/solutions/${testId}`}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
            >
              View Solutions
            </button>
            <button
              onClick={() => window.location.href = '/pdf-test'}
              className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700"
            >
              Back to Tests
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading test...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-4 mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold">{test?.title || 'PDF Test'}</h1>
            <p className="text-gray-600">
              Question {currentQuestion + 1} of {questions.length}
            </p>
          </div>
          
          {mode === 'test' && !isSubmitted && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-red-600">
                <Clock size={20} />
                <span className="font-mono text-lg">{formatTime(timeLeft)}</span>
              </div>
              <button
                onClick={handleSubmit}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
              >
                Submit Test
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Question */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-4">
            Q{currentQuestion + 1}. {currentQ.question_text}
          </h2>
          
          <div className="space-y-3">
            {currentQ.options?.map((option, index) => {
              const optionLetter = String.fromCharCode(65 + index);
              const isSelected = answers[currentQ.id] === optionLetter;
              const isCorrect = showSolution && currentQ.correct_answer === optionLetter;
              const isWrong = showSolution && isSelected && !isCorrect;
              
              return (
                <label
                  key={index}
                  className={`block p-4 border rounded-lg cursor-pointer transition-colors ${
                    isCorrect ? 'bg-green-100 border-green-500' :
                    isWrong ? 'bg-red-100 border-red-500' :
                    isSelected ? 'bg-blue-100 border-blue-500' :
                    'bg-gray-50 border-gray-300 hover:bg-gray-100'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${currentQ.id}`}
                    value={optionLetter}
                    checked={isSelected}
                    onChange={() => !showSolution && handleAnswerSelect(currentQ.id, optionLetter)}
                    className="sr-only"
                    disabled={showSolution}
                  />
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      isCorrect ? 'border-green-500 bg-green-500' :
                      isWrong ? 'border-red-500 bg-red-500' :
                      isSelected ? 'border-blue-500 bg-blue-500' :
                      'border-gray-300'
                    }`}>
                      {(isSelected || isCorrect) && (
                        <div className="w-2 h-2 rounded-full bg-white"></div>
                      )}
                    </div>
                    <span className="text-gray-800">{option}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Solution */}
        {showSolution && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
              <AlertCircle size={20} />
              Solution
            </h3>
            <p className="text-blue-700 mb-3">
              <strong>Correct Answer:</strong> {currentQ.correct_answer}
            </p>
            {currentQ.explanation && (
              <p className="text-blue-700 mb-3">{currentQ.explanation}</p>
            )}
            {currentQ.solution_points && currentQ.solution_points.length > 0 && (
              <div>
                <p className="font-medium text-blue-800 mb-2">Key Points:</p>
                <ul className="list-disc list-inside space-y-1">
                  {currentQ.solution_points.map((point, index) => (
                    <li key={index} className="text-blue-700">{point}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="bg-white rounded-lg shadow-lg p-4">
        <div className="flex justify-between items-center">
          <button
            onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
            disabled={currentQuestion === 0}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={20} />
            Previous
          </button>

          {/* Question Numbers */}
          <div className="flex gap-2 overflow-x-auto max-w-md">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className={`w-10 h-10 rounded-lg font-medium ${
                  index === currentQuestion
                    ? 'bg-blue-600 text-white'
                    : answers[questions[index]?.id]
                    ? 'bg-green-100 text-green-800 border border-green-300'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentQuestion(Math.min(questions.length - 1, currentQuestion + 1))}
            disabled={currentQuestion === questions.length - 1}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Next
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TestInterface;
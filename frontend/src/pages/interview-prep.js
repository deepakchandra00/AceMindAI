import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { 
  MicrophoneIcon, 
  PlayIcon, 
  StopIcon,
  ChartBarIcon,
  ClockIcon,
  UserIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function InterviewPrep() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [currentSession, setCurrentSession] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const [sessionConfig, setSessionConfig] = useState({
    sessionType: 'hr',
    jobRole: '',
    difficultyLevel: 3
  });

  const sessionTypes = [
    { id: 'hr', name: 'HR Interview', description: 'Behavioral and cultural fit questions' },
    { id: 'technical', name: 'Technical Interview', description: 'Role-specific technical questions' },
    { id: 'behavioral', name: 'Behavioral Interview', description: 'STAR method and situational questions' }
  ];

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    fetchSessionHistory();
  }, [isAuthenticated]);

  const fetchSessionHistory = async () => {
    try {
      const response = await axios.get('/api/interview-prep/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSessionHistory(response.data.sessions);
    } catch (error) {
      console.error('Error fetching history:', error);
    }
  };

  const startSession = async () => {
    if (!sessionConfig.jobRole.trim()) {
      alert('Please enter a job role');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/interview-prep/start', sessionConfig, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setCurrentSession(response.data);
      setCurrentQuestion(response.data.openingQuestion);
      setLoading(false);
    } catch (error) {
      console.error('Error starting session:', error);
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!userAnswer.trim()) {
      alert('Please provide an answer');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`/api/interview-prep/${currentSession.sessionId}/answer`, {
        answer: userAnswer,
        questionId: Date.now() // Simple ID for tracking
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setFeedback(response.data.feedback);
      
      if (!response.data.testCompleted) {
        setTimeout(() => {
          setCurrentQuestion(response.data.nextQuestion);
          setUserAnswer('');
          setFeedback(null);
        }, 3000);
      } else {
        // Session completed
        setCurrentSession(null);
        fetchSessionHistory();
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error submitting answer:', error);
      setLoading(false);
    }
  };

  const completeSession = async () => {
    if (!currentSession) return;

    setLoading(true);
    try {
      const response = await axios.post(`/api/interview-prep/${currentSession.sessionId}/complete`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert(`Session completed! Overall Score: ${response.data.overallScore}/100`);
      setCurrentSession(null);
      setCurrentQuestion('');
      setUserAnswer('');
      setFeedback(null);
      fetchSessionHistory();
      setLoading(false);
    } catch (error) {
      console.error('Error completing session:', error);
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <button
              onClick={() => router.back()}
              className="mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            >
              <ArrowLeftIcon className="h-6 w-6" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">Interview Preparation</h1>
              <p className="text-neutral-600">Practice with AI-powered mock interviews</p>
            </div>
          </div>
        </div>

        {!currentSession ? (
          <div className="space-y-6">
            {/* Session Configuration */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Start New Interview Session</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Interview Type
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {sessionTypes.map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setSessionConfig({...sessionConfig, sessionType: type.id})}
                        className={`p-4 text-left rounded-xl border-2 transition-colors ${
                          sessionConfig.sessionType === type.id
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="font-medium text-neutral-900">{type.name}</div>
                        <div className="text-sm text-neutral-500 mt-1">{type.description}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Job Role
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Software Engineer, Product Manager, Data Scientist"
                    value={sessionConfig.jobRole}
                    onChange={(e) => setSessionConfig({...sessionConfig, jobRole: e.target.value})}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Difficulty Level: {sessionConfig.difficultyLevel}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={sessionConfig.difficultyLevel}
                    onChange={(e) => setSessionConfig({...sessionConfig, difficultyLevel: parseInt(e.target.value)})}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-neutral-500 mt-1">
                    <span>Beginner</span>
                    <span>Expert</span>
                  </div>
                </div>

                <button
                  onClick={startSession}
                  disabled={loading || !sessionConfig.jobRole.trim()}
                  className="btn-primary flex items-center disabled:opacity-50"
                >
                  <PlayIcon className="w-5 h-5 mr-2" />
                  {loading ? 'Starting...' : 'Start Interview'}
                </button>
              </div>
            </div>

            {/* Session History */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Previous Sessions</h3>
              
              {sessionHistory.length > 0 ? (
                <div className="space-y-3">
                  {sessionHistory.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl">
                      <div>
                        <div className="font-medium text-neutral-900">
                          {session.session_type.toUpperCase()} - {session.job_role}
                        </div>
                        <div className="text-sm text-neutral-500">
                          {new Date(session.started_at).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        {session.overall_score && (
                          <div className="font-bold text-primary-600">
                            {session.overall_score}/100
                          </div>
                        )}
                        <div className="text-sm text-neutral-500">
                          {session.status === 'completed' ? 'Completed' : 'In Progress'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-neutral-500 text-center py-8">
                  No previous sessions. Start your first interview practice!
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Active Interview Session */
          <div className="space-y-6">
            {/* Interviewer Persona */}
            <div className="card bg-gradient-to-r from-primary-50 to-primary-100">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center">
                  <UserIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-primary-900">
                    {currentSession.persona?.name || 'AI Interviewer'}
                  </div>
                  <div className="text-sm text-primary-700">
                    {currentSession.persona?.background || 'Professional Interviewer'}
                  </div>
                </div>
              </div>
            </div>

            {/* Current Question */}
            <div className="card">
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-primary-600 font-medium text-sm">Q</span>
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-neutral-900 mb-2">Interview Question</h3>
                  <p className="text-neutral-700 leading-relaxed">{currentQuestion}</p>
                </div>
              </div>
            </div>

            {/* Answer Input */}
            <div className="card">
              <div className="flex items-start space-x-4">
                <div className="w-8 h-8 bg-secondary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-secondary-600 font-medium text-sm">A</span>
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-neutral-900 mb-2">Your Answer</h3>
                  <textarea
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    placeholder="Type your answer here... Use the STAR method for behavioral questions."
                    className="input-field"
                    rows={6}
                    disabled={loading}
                  />
                  
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setIsRecording(!isRecording)}
                        className={`p-2 rounded-full transition-colors ${
                          isRecording 
                            ? 'bg-red-500 text-white' 
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                        }`}
                      >
                        <MicrophoneIcon className="w-5 h-5" />
                      </button>
                      <span className="text-sm text-neutral-500">
                        {isRecording ? 'Recording...' : 'Click to record'}
                      </span>
                    </div>
                    
                    <div className="flex space-x-2">
                      <button
                        onClick={completeSession}
                        className="btn-secondary flex items-center"
                      >
                        <StopIcon className="w-4 h-4 mr-1" />
                        End Interview
                      </button>
                      <button
                        onClick={submitAnswer}
                        disabled={loading || !userAnswer.trim()}
                        className="btn-primary disabled:opacity-50"
                      >
                        {loading ? 'Processing...' : 'Submit Answer'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Feedback */}
            {feedback && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card bg-gradient-to-r from-green-50 to-green-100"
              >
                <h3 className="font-semibold text-green-900 mb-3 flex items-center">
                  <ChartBarIcon className="w-5 h-5 mr-2" />
                  Feedback (Score: {feedback.score}/10)
                </h3>
                
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-green-800">Strengths:</h4>
                    <ul className="list-disc list-inside text-green-700 text-sm">
                      {feedback.strengths?.map((strength, index) => (
                        <li key={index}>{strength}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-green-800">Areas for Improvement:</h4>
                    <ul className="list-disc list-inside text-green-700 text-sm">
                      {feedback.improvements?.map((improvement, index) => (
                        <li key={index}>{improvement}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium text-green-800">Tips:</h4>
                    <ul className="list-disc list-inside text-green-700 text-sm">
                      {feedback.specific_tips?.map((tip, index) => (
                        <li key={index}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
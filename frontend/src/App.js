import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import axios from 'axios';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Progress } from './components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Alert, AlertDescription } from './components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { 
  Brain, Trophy, BookOpen, Target, Zap, Users, TrendingUp, Clock, CheckCircle, XCircle, Star, 
  Globe, Newspaper, Calendar, Medal, Crown, Timer, Play, UserPlus, Wifi, WifiOff 
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [user, setUser] = useState(null);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [quizResult, setQuizResult] = useState(null);
  const [userAnswers, setUserAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [examTypes, setExamTypes] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(5);
  const [showResults, setShowResults] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [concepts, setConcepts] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  // New state for real-time features
  const [dailyQuiz, setDailyQuiz] = useState(null);
  const [liveQuizzes, setLiveQuizzes] = useState([]);
  const [currentNews, setCurrentNews] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [groupQuizDialog, setGroupQuizDialog] = useState(false);
  const [joinQuizDialog, setJoinQuizDialog] = useState(false);
  const [selectedLiveQuiz, setSelectedLiveQuiz] = useState(null);
  const [quizMode, setQuizMode] = useState('individual'); // 'individual', 'daily', 'group'
  
  const wsRef = useRef(null);

  useEffect(() => {
    initializeApp();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    if (selectedExam) {
      fetchTopics(selectedExam);
    }
  }, [selectedExam]);

  const initializeApp = async () => {
    try {
      await fetchExamTypes();
      // Create a demo user for MVP
      const demoUser = {
        email: 'demo@example.com',
        name: 'Demo User',
        exam_preferences: ['UPSC', 'SSC']
      };
      const response = await axios.post(`${API}/users`, demoUser);
      setUser(response.data);
      
      // Initialize WebSocket connection
      initWebSocket(response.data.id);
      
      // Fetch initial data
      await Promise.all([
        fetchDashboard(response.data.id),
        fetchDailyQuiz(),
        fetchLiveQuizzes(),
        fetchCurrentNews(),
        fetchLeaderboard()
      ]);
    } catch (error) {
      console.error('Initialization failed:', error);
    }
  };

  const initWebSocket = (userId) => {
    const wsUrl = `wss://learnboost-ai-1.preview.emergentagent.com/ws/${userId}`;
    wsRef.current = new WebSocket(wsUrl);
    
    wsRef.current.onopen = () => {
      setIsConnected(true);
      console.log('WebSocket connected');
    };
    
    wsRef.current.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };
    
    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleWebSocketMessage(data);
    };
    
    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };
  };

  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'user_joined':
        // Update live quiz participant count
        setLiveQuizzes(prev => prev.map(quiz => 
          quiz.id === data.room_id 
            ? { ...quiz, participants: [...quiz.participants, data.user_id] }
            : quiz
        ));
        break;
      case 'answer_submitted':
        // Handle real-time answer updates
        console.log('User answered:', data);
        break;
      case 'leaderboard_update':
        setLeaderboard(data.leaderboard);
        break;
      default:
        console.log('Unknown message type:', data.type);
    }
  };

  const fetchExamTypes = async () => {
    try {
      const response = await axios.get(`${API}/exam-types`);
      setExamTypes(response.data.exam_types);
    } catch (error) {
      console.error('Failed to fetch exam types:', error);
    }
  };

  const fetchTopics = async (examType) => {
    try {
      const response = await axios.get(`${API}/topics/${examType}`);
      setTopics(response.data.topics);
    } catch (error) {
      console.error('Failed to fetch topics:', error);
    }
  };

  const fetchDailyQuiz = async () => {
    try {
      const response = await axios.get(`${API}/quiz/daily`);
      setDailyQuiz(response.data);
    } catch (error) {
      console.error('Failed to fetch daily quiz:', error);
    }
  };

  const fetchLiveQuizzes = async () => {
    try {
      const response = await axios.get(`${API}/quiz/live`);
      setLiveQuizzes(response.data);
    } catch (error) {
      console.error('Failed to fetch live quizzes:', error);
    }
  };

  const fetchCurrentNews = async () => {
    try {
      const response = await axios.get(`${API}/news/current-affairs`);
      setCurrentNews(response.data);
    } catch (error) {
      console.error('Failed to fetch news:', error);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const response = await axios.get(`${API}/leaderboard/daily`);
      setLeaderboard(response.data.leaderboard);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    }
  };

  const generateQuiz = async () => {
    if (!selectedExam || !user) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/generate`, {
        user_id: user.id,
        exam_type: selectedExam,
        topic: selectedTopic || null,
        difficulty: difficulty,
        num_questions: parseInt(numQuestions)
      });
      
      setCurrentQuiz(response.data);
      setUserAnswers(new Array(response.data.questions.length).fill(-1));
      setCurrentQuestionIndex(0);
      setQuizResult(null);
      setShowResults(false);
      setQuizMode('individual');
    } catch (error) {
      console.error('Failed to generate quiz:', error);
    }
    setLoading(false);
  };

  const generateAdaptiveQuiz = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/adaptive/${user.id}?exam_type=${selectedExam || 'UPSC'}&num_questions=${numQuestions}`);
      
      setCurrentQuiz(response.data);
      setUserAnswers(new Array(response.data.questions.length).fill(-1));
      setCurrentQuestionIndex(0);
      setQuizResult(null);
      setShowResults(false);
      setQuizMode('adaptive');
    } catch (error) {
      console.error('Failed to generate adaptive quiz:', error);
    }
    setLoading(false);
  };

  const generateNewsQuiz = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/news/generate-mcqs?num_questions=${numQuestions}`);
      
      const quizData = {
        quiz_id: `news_${Date.now()}`,
        questions: response.data.questions,
        created_at: new Date()
      };
      
      setCurrentQuiz(quizData);
      setUserAnswers(new Array(response.data.questions.length).fill(-1));
      setCurrentQuestionIndex(0);
      setQuizResult(null);
      setShowResults(false);
      setQuizMode('news');
    } catch (error) {
      console.error('Failed to generate news quiz:', error);
    }
    setLoading(false);
  };

  const joinDailyQuiz = async () => {
    if (!dailyQuiz || !user) return;
    
    try {
      // Join the daily quiz room via WebSocket
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'join_room',
          room_id: dailyQuiz.id
        }));
      }
      
      setCurrentQuiz({
        quiz_id: dailyQuiz.id,
        questions: dailyQuiz.questions,
        created_at: dailyQuiz.created_at
      });
      setUserAnswers(new Array(dailyQuiz.questions.length).fill(-1));
      setCurrentQuestionIndex(0);
      setQuizResult(null);
      setShowResults(false);
      setQuizMode('daily');
    } catch (error) {
      console.error('Failed to join daily quiz:', error);
    }
  };

  const createGroupQuiz = async () => {
    if (!user || !selectedExam) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/group/create`, {
        creator_id: user.id,
        title: `${selectedExam} Challenge - ${new Date().toLocaleTimeString()}`,
        exam_type: selectedExam,
        topic: selectedTopic || null,
        difficulty: difficulty,
        num_questions: parseInt(numQuestions),
        max_participants: 10
      });
      
      setSelectedLiveQuiz(response.data);
      setGroupQuizDialog(false);
      await fetchLiveQuizzes();
    } catch (error) {
      console.error('Failed to create group quiz:', error);
    }
    setLoading(false);
  };

  const joinGroupQuiz = async (quizId) => {
    if (!user) return;
    
    try {
      await axios.post(`${API}/quiz/group/${quizId}/join?user_id=${user.id}`);
      
      // Join via WebSocket
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'join_room',
          room_id: quizId
        }));
      }
      
      const quiz = liveQuizzes.find(q => q.id === quizId);
      if (quiz) {
        setCurrentQuiz({
          quiz_id: quiz.id,
          questions: quiz.questions,
          created_at: quiz.created_at
        });
        setUserAnswers(new Array(quiz.questions.length).fill(-1));
        setCurrentQuestionIndex(0);
        setQuizResult(null);
        setShowResults(false);
        setQuizMode('group');
        setJoinQuizDialog(false);
      }
    } catch (error) {
      console.error('Failed to join group quiz:', error);
    }
  };

  const submitQuiz = async () => {
    if (!currentQuiz || !user) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/submit`, {
        quiz_id: currentQuiz.quiz_id,
        user_id: user.id,
        answers: userAnswers,
        submission_time: new Date()
      });
      
      setQuizResult(response.data);
      setShowResults(true);
      fetchDashboard(user.id);
      
      if (['daily', 'group'].includes(quizMode)) {
        fetchLeaderboard();
      }
    } catch (error) {
      console.error('Failed to submit quiz:', error);
    }
    setLoading(false);
  };

  const fetchDashboard = async (userId) => {
    try {
      const response = await axios.get(`${API}/users/${userId}/dashboard`);
      setDashboard(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    }
  };

  const generateConcepts = async () => {
    if (!selectedExam) return;
    
    try {
      await axios.post(`${API}/concept-shorts/generate?exam_type=${selectedExam}`);
      const response = await axios.get(`${API}/concept-shorts/${selectedExam}`);
      setConcepts(response.data);
    } catch (error) {
      console.error('Failed to generate concepts:', error);
    }
  };

  const handleAnswerSelect = (questionIndex, answerIndex) => {
    const newAnswers = [...userAnswers];
    newAnswers[questionIndex] = answerIndex;
    setUserAnswers(newAnswers);
    
    // Send real-time update for live quizzes
    if (['daily', 'group'].includes(quizMode) && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.dumps({
        type: 'quiz_answer',
        room_id: currentQuiz.quiz_id,
        question_index: questionIndex,
        answer_index: answerIndex
      }));
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < currentQuiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const resetQuiz = () => {
    setCurrentQuiz(null);
    setQuizResult(null);
    setUserAnswers([]);
    setCurrentQuestionIndex(0);
    setShowResults(false);
    setQuizMode('individual');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="h-16 w-16 text-blue-600 mx-auto mb-4 animate-pulse" />
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">AI Micro-Learning</h1>
          <p className="text-gray-600">Initializing your learning experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Brain className="h-8 w-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">AI Micro-Learning</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                {isConnected ? (
                  <Wifi className="h-4 w-4 text-green-500" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-500" />
                )}
                <span className="text-sm text-gray-600">
                  {isConnected ? 'Live' : 'Offline'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <span className="font-semibold text-gray-900">{dashboard?.user?.points || 0}</span>
              </div>
              <Badge variant="secondary" className="flex items-center space-x-1">
                <Zap className="h-4 w-4" />
                <span>Streak: {dashboard?.user?.streak || 0}</span>
              </Badge>
              <Badge variant="outline" className="flex items-center space-x-1">
                <Crown className="h-4 w-4" />
                <span>Level: {dashboard?.user?.level || 1}</span>
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!currentQuiz && !showResults && (
          <Tabs defaultValue="quiz" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5 lg:w-auto">
              <TabsTrigger value="quiz" className="flex items-center space-x-2">
                <Target className="h-4 w-4" />
                <span>Quiz</span>
              </TabsTrigger>
              <TabsTrigger value="live" className="flex items-center space-x-2">
                <Users className="h-4 w-4" />
                <span>Live</span>
              </TabsTrigger>
              <TabsTrigger value="news" className="flex items-center space-x-2">
                <Newspaper className="h-4 w-4" />
                <span>News</span>
              </TabsTrigger>
              <TabsTrigger value="dashboard" className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4" />
                <span>Dashboard</span>
              </TabsTrigger>
              <TabsTrigger value="concepts" className="flex items-center space-x-2">
                <BookOpen className="h-4 w-4" />
                <span>Concepts</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="quiz" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Individual Quiz Card */}
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader className="text-center">
                    <CardTitle className="text-xl text-gray-900 flex items-center justify-center space-x-2">
                      <Brain className="h-6 w-6 text-blue-600" />
                      <span>AI Quiz Generator</span>
                    </CardTitle>
                    <CardDescription>
                      Generate personalized practice questions powered by AI
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="exam-select" className="text-sm font-medium">Exam Type</Label>
                        <Select value={selectedExam} onValueChange={setSelectedExam}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select exam type" />
                          </SelectTrigger>
                          <SelectContent>
                            {examTypes.map((exam) => (
                              <SelectItem key={exam} value={exam}>{exam}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="topic-select" className="text-sm font-medium">Topic (Optional)</Label>
                        <Select value={selectedTopic || undefined} onValueChange={(value) => setSelectedTopic(value || '')}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select topic" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Topics</SelectItem>
                            {topics.map((topic) => (
                              <SelectItem key={topic} value={topic}>{topic}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                          <Label htmlFor="difficulty-select" className="text-sm font-medium">Difficulty</Label>
                          <Select value={difficulty} onValueChange={setDifficulty}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="easy">Easy</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="hard">Hard</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="num-questions" className="text-sm font-medium">Questions</Label>
                          <Select value={numQuestions.toString()} onValueChange={(value) => setNumQuestions(parseInt(value))}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="3">3</SelectItem>
                              <SelectItem value="5">5</SelectItem>
                              <SelectItem value="10">10</SelectItem>
                              <SelectItem value="15">15</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Button 
                        onClick={generateQuiz} 
                        disabled={!selectedExam || loading}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
                      >
                        {loading ? (
                          <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Generating...</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <Zap className="h-4 w-4" />
                            <span>Generate Quiz</span>
                          </div>
                        )}
                      </Button>
                      
                      <Button 
                        onClick={generateAdaptiveQuiz} 
                        disabled={!user || loading}
                        variant="outline"
                        className="w-full border-orange-300 text-orange-700 hover:bg-orange-50"
                      >
                        <div className="flex items-center space-x-2">
                          <Target className="h-4 w-4" />
                          <span>Adaptive Quiz (Weak Areas)</span>
                        </div>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Group Quiz Card */}
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader className="text-center">
                    <CardTitle className="text-xl text-gray-900 flex items-center justify-center space-x-2">
                      <Users className="h-6 w-6 text-green-600" />
                      <span>Group Challenge</span>
                    </CardTitle>
                    <CardDescription>
                      Challenge friends or join competitive quizzes
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center space-y-2">
                      <Dialog open={groupQuizDialog} onOpenChange={setGroupQuizDialog}>
                        <DialogTrigger asChild>
                          <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                            <UserPlus className="h-4 w-4 mr-2" />
                            Create Group Quiz
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Create Group Quiz</DialogTitle>
                            <DialogDescription>
                              Create a competitive quiz for up to 10 participants
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label>Exam Type</Label>
                              <Select value={selectedExam} onValueChange={setSelectedExam}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select exam type" />
                                </SelectTrigger>
                                <SelectContent>
                                  {examTypes.map((exam) => (
                                    <SelectItem key={exam} value={exam}>{exam}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <Button 
                              onClick={createGroupQuiz} 
                              disabled={!selectedExam || loading}
                              className="w-full"
                            >
                              {loading ? 'Creating...' : 'Create Quiz'}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                      
                      <p className="text-sm text-gray-600">or</p>
                      
                      <Dialog open={joinQuizDialog} onOpenChange={setJoinQuizDialog}>
                        <DialogTrigger asChild>
                          <Button variant="outline" className="w-full">
                            <Play className="h-4 w-4 mr-2" />
                            Join Active Quiz
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle>Active Group Quizzes</DialogTitle>
                            <DialogDescription>
                              Join an ongoing competitive quiz
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-3 max-h-60 overflow-y-auto">
                            {liveQuizzes.length > 0 ? (
                              liveQuizzes.map((quiz) => (
                                <Card key={quiz.id} className="p-3">
                                  <div className="flex justify-between items-center">
                                    <div>
                                      <h4 className="font-medium text-sm">{quiz.title}</h4>
                                      <p className="text-xs text-gray-600">
                                        {quiz.participants?.length || 0} / {quiz.max_participants} participants
                                      </p>
                                    </div>
                                    <Button 
                                      size="sm" 
                                      onClick={() => joinGroupQuiz(quiz.id)}
                                    >
                                      Join
                                    </Button>
                                  </div>
                                </Card>
                              ))
                            ) : (
                              <p className="text-sm text-gray-500 text-center py-4">
                                No active quizzes available
                              </p>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="live" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Daily Grand Quiz */}
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader className="text-center">
                    <CardTitle className="text-xl text-gray-900 flex items-center justify-center space-x-2">
                      <Calendar className="h-6 w-6 text-purple-600" />
                      <span>Daily Grand Quiz</span>
                    </CardTitle>
                    <CardDescription>
                      Compete with learners nationwide in today's challenge
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {dailyQuiz ? (
                      <div className="text-center space-y-3">
                        <div className="flex justify-between text-sm">
                          <span>Questions: {dailyQuiz.questions?.length || 10}</span>
                          <span>Duration: {dailyQuiz.duration_minutes} min</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Participants: {dailyQuiz.participants?.length || 0}</span>
                          <span>Status: {dailyQuiz.status || 'Active'}</span>
                        </div>
                        <Button 
                          onClick={joinDailyQuiz}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                        >
                          <Medal className="h-4 w-4 mr-2" />
                          Join Daily Quiz
                        </Button>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-gray-600">Daily quiz is being prepared...</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Leaderboard */}
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Trophy className="h-5 w-5 text-amber-500" />
                      <span>Today's Leaderboard</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {leaderboard.length > 0 ? (
                        leaderboard.slice(0, 10).map((entry, index) => (
                          <div key={entry._id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div className="flex items-center space-x-3">
                              <span className="font-semibold text-sm">
                                #{index + 1}
                              </span>
                              <span className="text-sm">{entry.name}</span>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-semibold">{entry.points} pts</div>
                              <div className="text-xs text-gray-600">{entry.avg_percentage.toFixed(1)}%</div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">
                          No leaderboard data yet
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="news" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Current Affairs Quiz */}
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader className="text-center">
                    <CardTitle className="text-xl text-gray-900 flex items-center justify-center space-x-2">
                      <Newspaper className="h-6 w-6 text-red-600" />
                      <span>Current Affairs Quiz</span>
                    </CardTitle>
                    <CardDescription>
                      AI-generated questions from today's news
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Number of Questions</Label>
                      <Select value={numQuestions.toString()} onValueChange={(value) => setNumQuestions(parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3">3 Questions</SelectItem>
                          <SelectItem value="5">5 Questions</SelectItem>
                          <SelectItem value="10">10 Questions</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Button 
                      onClick={generateNewsQuiz} 
                      disabled={loading}
                      className="w-full bg-red-600 hover:bg-red-700 text-white"
                    >
                      {loading ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Generating...</span>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <Globe className="h-4 w-4" />
                          <span>Generate News Quiz</span>
                        </div>
                      )}
                    </Button>
                  </CardContent>
                </Card>

                {/* Latest News */}
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Globe className="h-5 w-5 text-blue-600" />
                      <span>Today's Headlines</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 max-h-48 overflow-y-auto">
                      {currentNews.length > 0 ? (
                        currentNews.slice(0, 5).map((item, index) => (
                          <div key={index} className="p-2 bg-gray-50 rounded text-sm">
                            <h4 className="font-medium text-gray-900 mb-1">{item.title}</h4>
                            <p className="text-xs text-gray-600">Source: {item.source}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Loading latest news...
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-6">
              {dashboard && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Points</CardTitle>
                      <Trophy className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboard.user.points}</div>
                      <p className="text-xs text-muted-foreground">Level {dashboard.user.level}</p>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Quizzes Taken</CardTitle>
                      <Target className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboard.total_quizzes}</div>
                      <p className="text-xs text-muted-foreground">
                        Avg: {dashboard.average_score?.toFixed(1) || 0}%
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                      <Zap className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboard.user.streak}</div>
                      <p className="text-xs text-muted-foreground">Days active</p>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Performance</CardTitle>
                      <TrendingUp className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold capitalize">
                        {dashboard.performance_trend || 'Stable'}
                      </div>
                      <p className="text-xs text-muted-foreground">Trend</p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Weak Areas */}
              {dashboard?.mistakes_by_topic?.length > 0 && (
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Target className="h-5 w-5 text-red-600" />
                      <span>Areas for Improvement</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {dashboard.mistakes_by_topic.slice(0, 5).map((mistake, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border-l-4 border-l-red-500">
                          <div>
                            <p className="font-medium text-red-800">{mistake._id}</p>
                            <p className="text-sm text-red-600">{mistake.count} mistakes</p>
                          </div>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setSelectedExam('UPSC');
                              setSelectedTopic(mistake._id);
                              generateAdaptiveQuiz();
                            }}
                          >
                            Practice
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Performance */}
              {dashboard?.recent_results?.length > 0 && (
                <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                      <span>Recent Performance</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {dashboard.recent_results.map((result, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium">Quiz #{result.quiz_id.slice(0, 8)}</p>
                            <p className="text-sm text-gray-600">{result.score}/{result.total_questions} correct</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-lg">{result.percentage.toFixed(1)}%</p>
                            <Badge variant={result.percentage >= 70 ? "default" : "secondary"}>
                              {result.points_earned} points
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="concepts" className="space-y-6">
              <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <BookOpen className="h-5 w-5 text-green-600" />
                    <span>Daily Concept Shorts</span>
                  </CardTitle>
                  <CardDescription>
                    AI-generated daily learning nuggets
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex space-x-2">
                    <Button onClick={generateConcepts} disabled={!selectedExam} variant="outline">
                      Generate Today's Concepts
                    </Button>
                    <Select value={selectedExam} onValueChange={setSelectedExam}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Select exam type" />
                      </SelectTrigger>
                      <SelectContent>
                        {examTypes.map((exam) => (
                          <SelectItem key={exam} value={exam}>{exam}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {concepts.length > 0 && (
                    <div className="space-y-3">
                      {concepts.map((concept, index) => (
                        <Alert key={index} className="border-l-4 border-l-blue-500">
                          <Star className="h-4 w-4" />
                          <AlertDescription>
                            <strong>{concept.title}</strong> - {concept.content}
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {/* Quiz Interface */}
        {currentQuiz && !showResults && (
          <div className="space-y-6">
            <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl">
                    Question {currentQuestionIndex + 1} of {currentQuiz.questions.length}
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    {quizMode === 'daily' && <Badge variant="outline" className="bg-purple-100">Daily Quiz</Badge>}
                    {quizMode === 'group' && <Badge variant="outline" className="bg-green-100">Group Challenge</Badge>}
                    {quizMode === 'news' && <Badge variant="outline" className="bg-red-100">Current Affairs</Badge>}
                    {quizMode === 'adaptive' && <Badge variant="outline" className="bg-orange-100">Adaptive</Badge>}
                    {isConnected && ['daily', 'group'].includes(quizMode) && (
                      <Badge variant="secondary" className="flex items-center space-x-1">
                        <Wifi className="h-3 w-3" />
                        <span>Live</span>
                      </Badge>
                    )}
                  </div>
                </div>
                <Progress value={((currentQuestionIndex + 1) / currentQuiz.questions.length) * 100} className="mt-2" />
              </CardHeader>
              
              <CardContent className="space-y-6">
                <div className="text-lg font-medium text-gray-900">
                  {currentQuiz.questions[currentQuestionIndex].question_text}
                </div>
                
                <div className="space-y-3">
                  {currentQuiz.questions[currentQuestionIndex].options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center space-x-3">
                      <input
                        type="radio"
                        id={`option-${optionIndex}`}
                        name={`question-${currentQuestionIndex}`}
                        value={optionIndex}
                        checked={userAnswers[currentQuestionIndex] === optionIndex}
                        onChange={() => handleAnswerSelect(currentQuestionIndex, optionIndex)}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor={`option-${optionIndex}`} className="text-gray-700 cursor-pointer flex-1 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                        {option}
                      </label>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between pt-4">
                  <Button 
                    onClick={prevQuestion} 
                    disabled={currentQuestionIndex === 0}
                    variant="outline"
                  >
                    Previous
                  </Button>
                  
                  {currentQuestionIndex === currentQuiz.questions.length - 1 ? (
                    <Button 
                      onClick={submitQuiz}
                      disabled={userAnswers.includes(-1) || loading}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {loading ? "Submitting..." : "Submit Quiz"}
                    </Button>
                  ) : (
                    <Button onClick={nextQuestion}>
                      Next
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Quiz Results */}
        {showResults && quizResult && (
          <div className="space-y-6">
            <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl text-gray-900 flex items-center justify-center space-x-2">
                  <Trophy className="h-8 w-8 text-amber-500" />
                  <span>Quiz Results</span>
                  {quizResult.rank && (
                    <Badge variant="outline" className="ml-2">
                      Rank #{quizResult.rank}
                    </Badge>
                  )}
                </CardTitle>
                <div className="grid grid-cols-3 gap-4 mt-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">{quizResult.score}</div>
                    <div className="text-sm text-gray-600">Correct</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">{quizResult.percentage.toFixed(1)}%</div>
                    <div className="text-sm text-gray-600">Score</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-purple-600">{quizResult.points_earned}</div>
                    <div className="text-sm text-gray-600">Points</div>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Detailed Review</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentQuiz.questions.map((question, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-start space-x-3">
                      {quizResult.correct_answers[index] ? (
                        <CheckCircle className="h-6 w-6 text-green-500 mt-1 flex-shrink-0" />
                      ) : (
                        <XCircle className="h-6 w-6 text-red-500 mt-1 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 mb-2">{question.question_text}</h4>
                        <div className="space-y-1 mb-3">
                          {question.options.map((option, optionIndex) => (
                            <div key={optionIndex} className={`p-2 rounded text-sm ${
                              optionIndex === question.correct_answer 
                                ? 'bg-green-100 text-green-800 font-medium' 
                                : optionIndex === userAnswers[index] && !quizResult.correct_answers[index]
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-50 text-gray-700'
                            }`}>
                              {option} {optionIndex === question.correct_answer && '✓'}
                              {optionIndex === userAnswers[index] && !quizResult.correct_answers[index] && ' ✗'}
                            </div>
                          ))}
                        </div>
                        <div className="bg-blue-50 p-3 rounded text-sm text-blue-800">
                          <strong>Explanation:</strong> {quizResult.explanations[index]}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="flex justify-center space-x-4">
              <Button onClick={resetQuiz} className="bg-blue-600 hover:bg-blue-700">
                Take Another Quiz
              </Button>
              {quizResult.percentage < 70 && (
                <Button 
                  onClick={generateAdaptiveQuiz} 
                  variant="outline"
                  className="border-orange-300 text-orange-700 hover:bg-orange-50"
                >
                  Practice Weak Areas
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
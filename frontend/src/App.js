import React, { useState, useEffect } from 'react';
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
import { Brain, Trophy, BookOpen, Target, Zap, Users, TrendingUp, Clock, CheckCircle, XCircle, Star } from 'lucide-react';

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

  useEffect(() => {
    initializeApp();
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
      fetchDashboard(response.data.id);
    } catch (error) {
      console.error('Initialization failed:', error);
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
    } catch (error) {
      console.error('Failed to generate quiz:', error);
    }
    setLoading(false);
  };

  const submitQuiz = async () => {
    if (!currentQuiz || !user) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/quiz/submit`, {
        quiz_id: currentQuiz.quiz_id,
        user_id: user.id,
        answers: userAnswers
      });
      
      setQuizResult(response.data);
      setShowResults(true);
      fetchDashboard(user.id);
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
                <Trophy className="h-5 w-5 text-amber-500" />
                <span className="font-semibold text-gray-900">{dashboard?.user?.points || 0}</span>
              </div>
              <Badge variant="secondary" className="flex items-center space-x-1">
                <Zap className="h-4 w-4" />
                <span>Streak: {dashboard?.user?.streak || 0}</span>
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!currentQuiz && !showResults && (
          <Tabs defaultValue="quiz" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 lg:w-96">
              <TabsTrigger value="quiz" className="flex items-center space-x-2">
                <Target className="h-4 w-4" />
                <span>Quiz</span>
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
              <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl text-gray-900 flex items-center justify-center space-x-2">
                    <Brain className="h-6 w-6 text-blue-600" />
                    <span>AI Quiz Generator</span>
                  </CardTitle>
                  <CardDescription className="text-lg">
                    Generate personalized practice questions powered by AI
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                      <Label htmlFor="num-questions" className="text-sm font-medium">Number of Questions</Label>
                      <Select value={numQuestions.toString()} onValueChange={(value) => setNumQuestions(parseInt(value))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3">3 Questions</SelectItem>
                          <SelectItem value="5">5 Questions</SelectItem>
                          <SelectItem value="10">10 Questions</SelectItem>
                          <SelectItem value="15">15 Questions</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button 
                    onClick={generateQuiz} 
                    disabled={!selectedExam || loading}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-3"
                  >
                    {loading ? (
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Generating AI Questions...</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Zap className="h-5 w-5" />
                        <span>Generate Quiz</span>
                      </div>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-6">
              {dashboard && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Points</CardTitle>
                      <Trophy className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboard.user.points}</div>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Quizzes Taken</CardTitle>
                      <Target className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboard.total_quizzes}</div>
                    </CardContent>
                  </Card>

                  <Card className="border-0 shadow-xl bg-white/70 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                      <Zap className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{dashboard.user.streak}</div>
                    </CardContent>
                  </Card>
                </div>
              )}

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
                  <Button onClick={generateConcepts} disabled={!selectedExam} variant="outline">
                    Generate Today's Concepts
                  </Button>
                  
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
                  <Badge variant="outline">{selectedExam}</Badge>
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

            <div className="flex justify-center">
              <Button onClick={resetQuiz} className="bg-blue-600 hover:bg-blue-700">
                Take Another Quiz
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
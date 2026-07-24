import { useState, useEffect, useRef } from 'react';
import { 
  PaperAirplaneIcon,
  SparklesIcon,
  MicrophoneIcon,
  DocumentTextIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function AITutor() {
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [scope, setScope] = useState('global');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [currentConversation?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      // Mock data - replace with actual API call
      const mockConversations = [
        {
          id: 1,
          title: "UPSC Polity Doubts",
          type: "doubt_solving",
          messages: [
            {
              role: "user",
              content: "What is the difference between Article 356 and Article 365?",
              timestamp: new Date()
            },
            {
              role: "assistant",
              content: "Article 356 deals with President's Rule (constitutional emergency) while Article 365 deals with failure of states to comply with Union directions. Let me explain the key differences...",
              timestamp: new Date()
            }
          ],
          created_at: new Date()
        }
      ];
      
      setConversations(mockConversations);
      if (mockConversations.length > 0) {
        setCurrentConversation(mockConversations[0]);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  const startNewConversation = () => {
    const newConversation = {
      id: Date.now(),
      title: "New Conversation",
      type: "general",
      messages: [],
      created_at: new Date()
    };
    
    setConversations([newConversation, ...conversations]);
    setCurrentConversation(newConversation);
  };

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userMessage = {
      role: "user",
      content: message,
      timestamp: new Date()
    };

    // Update current conversation
    const updatedConversation = {
      ...currentConversation,
      messages: [...(currentConversation?.messages || []), userMessage]
    };
    
    setCurrentConversation(updatedConversation);
    setMessage('');
    setLoading(true);

    try {
      // Mock AI response - replace with actual API call
      setTimeout(() => {
        const aiResponse = {
          role: "assistant",
          content: "I understand your question. Let me provide a detailed explanation based on the latest curriculum and exam patterns...",
          timestamp: new Date(),
          sources: [
            { title: "NCERT Class 11 Political Science", type: "textbook" },
            { title: "Laxmikanth Indian Polity", type: "reference" }
          ]
        };

        const finalConversation = {
          ...updatedConversation,
          messages: [...updatedConversation.messages, aiResponse],
          title: updatedConversation.title === "New Conversation" 
            ? message.slice(0, 50) + "..." 
            : updatedConversation.title
        };

        setCurrentConversation(finalConversation);
        
        // Update conversations list
        setConversations(prev => 
          prev.map(conv => 
            conv.id === finalConversation.id ? finalConversation : conv
          )
        );
        
        setLoading(false);
      }, 2000);
    } catch (error) {
      console.error('Error sending message:', error);
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-8rem)]">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <h1 className="text-3xl font-bold text-neutral-900 mb-2 mt-4">AI Tutor</h1>
        <p className="text-neutral-600">Get instant help with your studies and exam preparation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
        {/* Conversations Sidebar */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow-sm border border-neutral-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-neutral-900">Conversations</h2>
            <button
              onClick={startNewConversation}
              className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg"
            >
              <SparklesIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Scope Selector */}
          <div className="mb-4">
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="global">Global Knowledge</option>
              <option value="question_bank">Question Bank</option>
              <option value="institute_docs">Institute Documents</option>
            </select>
          </div>

          {/* Conversation List */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setCurrentConversation(conv)}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  currentConversation?.id === conv.id
                    ? 'bg-primary-100 border border-primary-300'
                    : 'hover:bg-neutral-50 border border-transparent'
                }`}
              >
                <div className="font-medium text-sm text-neutral-900 truncate">
                  {conv.title}
                </div>
                <div className="text-xs text-neutral-500 mt-1">
                  {conv.messages.length} messages
                </div>
              </button>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="mt-6 pt-4 border-t border-neutral-200">
            <h3 className="text-sm font-medium text-neutral-700 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <button className="w-full flex items-center px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-50 rounded-lg">
                <AcademicCapIcon className="w-4 h-4 mr-2" />
                Interview Prep
              </button>
              <button className="w-full flex items-center px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-50 rounded-lg">
                <DocumentTextIcon className="w-4 h-4 mr-2" />
                Explain Concept
              </button>
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 bg-white rounded-lg shadow-sm border border-neutral-200 flex flex-col">
          {currentConversation ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-neutral-200">
                <h3 className="text-lg font-semibold text-neutral-900">
                  {currentConversation.title}
                </h3>
                <p className="text-sm text-neutral-500">
                  Searching in: {scope === 'global' ? 'Global Knowledge' : 
                                scope === 'question_bank' ? 'Question Bank' : 'Institute Documents'}
                </p>
              </div>

              {/* Messages */}
              <div className="flex-1 p-4 overflow-y-auto">
                <div className="space-y-4">
                  {currentConversation.messages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-3xl px-4 py-3 rounded-lg ${
                          msg.role === 'user'
                            ? 'bg-primary-600 text-white'
                            : 'bg-neutral-100 text-neutral-900'
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                        
                        {/* Sources */}
                        {msg.sources && (
                          <div className="mt-3 pt-3 border-t border-neutral-300">
                            <p className="text-xs font-medium mb-2">Sources:</p>
                            <div className="space-y-1">
                              {msg.sources.map((source, idx) => (
                                <div key={idx} className="text-xs text-neutral-600">
                                  📚 {source.title} ({source.type})
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        <div className={`text-xs mt-2 ${
                          msg.role === 'user' ? 'text-primary-200' : 'text-neutral-500'
                        }`}>
                          {msg.timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-neutral-100 text-neutral-900 px-4 py-3 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
                          <span>AI is thinking...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-neutral-200">
                <div className="flex items-end space-x-3">
                  <div className="flex-1">
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Ask me anything about your studies..."
                      rows={3}
                      className="w-full px-4 py-3 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                    />
                  </div>
                  <div className="flex flex-col space-y-2">
                    <button
                      onClick={sendMessage}
                      disabled={!message.trim() || loading}
                      className="p-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <PaperAirplaneIcon className="w-5 h-5" />
                    </button>
                    <button className="p-3 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100">
                      <MicrophoneIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                
                <div className="mt-2 text-xs text-neutral-500">
                  Press Enter to send, Shift+Enter for new line
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <SparklesIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-neutral-900 mb-2">
                  Welcome to AI Tutor
                </h3>
                <p className="text-neutral-600 mb-4">
                  Start a new conversation to get help with your studies
                </p>
                <button
                  onClick={startNewConversation}
                  className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Start New Conversation
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
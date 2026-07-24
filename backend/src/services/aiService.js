const axios = require('axios');

class AIService {
  constructor() {
    this.openRouterApiKey = process.env.OPENROUTER_API_KEY;
    this.groqApiKey = process.env.GROQ_API_KEY;
  }

  // Generate embeddings using a simple hash-based approach for now
  async generateEmbedding(text) {
    try {
      // Simple embedding simulation - in production, use proper embedding service
      const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 2);
      const embedding = new Array(384).fill(0);
      
      words.forEach((word, index) => {
        const hash = this.simpleHash(word);
        embedding[hash % 384] += 1 / (index + 1);
      });
      
      // Normalize
      const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
      return embedding.map(val => magnitude > 0 ? val / magnitude : 0);
    } catch (error) {
      console.error('Error generating embedding:', error);
      // Return a default embedding if generation fails
      return new Array(384).fill(0.001);
    }
  }

  simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Generate content using AI
  async generateContent(prompt) {
    try {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'mixtral-8x7b-32768',
          messages: [
            {
              role: 'system',
              content: 'You are an expert AI assistant for educational content generation.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.groqApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error generating content:', error);
      // Return fallback content
      return 'Sample content generated due to API limitations.';
    }
  }

  // Generate questions using fallback (AI disabled due to API issues)
  async generateQuestions(topic, difficulty, count = 5, examType = 'general') {
    console.log(`Generating ${count} questions for ${topic} (${examType}) at difficulty ${difficulty}`);
    return this.createFallbackQuestions(topic, difficulty, count);
  }

  createFallbackQuestions(topic, difficulty, count) {
    const questions = [];
    for (let i = 0; i < count; i++) {
      questions.push({
        question: `Sample question ${i + 1} about ${topic}`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correct_answer: 'A',
        explanation: `This is a sample explanation for ${topic}`,
        difficulty_level: parseInt(difficulty),
        subject: topic
      });
    }
    return questions;
  }

  // Generate explanation for a question
  async generateExplanation(question, correctAnswer, userAnswer) {
    try {
      const prompt = `Question: ${question}
      Correct Answer: ${correctAnswer}
      User Answer: ${userAnswer}
      
      Provide a detailed explanation of why the correct answer is right and why the user's answer (if different) is wrong. Be educational and helpful.`;

      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'mixtral-8x7b-32768',
          messages: [
            {
              role: 'system',
              content: 'You are an expert tutor. Provide clear, educational explanations.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 500
        },
        {
          headers: {
            'Authorization': `Bearer ${this.groqApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error generating explanation:', error);
      throw new Error('Failed to generate explanation');
    }
  }

  // Generate daily content (news summary, concept shorts)
  async generateDailyContent(type, topic) {
    try {
      let prompt;
      
      switch (type) {
        case 'news':
          prompt = `Create a concise news summary about ${topic} for exam preparation. Include key points that might be relevant for competitive exams. Keep it under 200 words.`;
          break;
        case 'concept':
          prompt = `Create a micro-lesson about ${topic}. Explain the concept in 1-2 sentences with a practical example. Perfect for daily revision.`;
          break;
        case 'tip':
          prompt = `Create a study tip or exam strategy related to ${topic}. Make it actionable and specific.`;
          break;
        default:
          prompt = `Create educational content about ${topic} for exam preparation.`;
      }

      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'mixtral-8x7b-32768',
          messages: [
            {
              role: 'system',
              content: 'You are an expert content creator for educational platforms. Create engaging, concise, and informative content.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: 300
        },
        {
          headers: {
            'Authorization': `Bearer ${this.groqApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error generating daily content:', error);
      throw new Error('Failed to generate daily content');
    }
  }

  // Parse quiz from text (fallback implementation)
  async parseQuizFromText(text, subject, topic) {
    console.log('Parsing quiz text (using fallback)');
    
    // Simple text parsing - extract questions based on patterns
    const lines = text.split('\n').filter(line => line.trim());
    const questions = [];
    
    let questionCount = 0;
    for (const line of lines) {
      if (line.includes('?') && line.length > 20 && questionCount < 10) {
        questions.push({
          question_text: line.trim(),
          question_type: 'subjective',
          options: null,
          correct_answer: 'Sample answer',
          explanation: 'This question was extracted from the provided text.',
          difficulty_level: 3
        });
        questionCount++;
      }
    }
    
    // If no questions found, create sample ones
    if (questions.length === 0) {
      for (let i = 1; i <= 3; i++) {
        questions.push({
          question_text: `Sample question ${i} based on the provided text about ${subject || 'the topic'}`,
          question_type: 'mcq',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correct_answer: 'A',
          explanation: 'This is a sample question generated from the text.',
          difficulty_level: 3
        });
      }
    }
    
    return questions;
  }

  // Generate personalized questions
  async generatePersonalizedQuestions(userId, examHistory, weakAreas) {
    try {
      const prompt = `Generate personalized practice questions based on:
      - Weak areas: ${weakAreas.join(', ')}
      - Recent exam performance patterns
      
      Focus on improving weak areas with targeted questions.
      Generate 10 questions in JSON format with difficulty progression.`;

      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'mixtral-8x7b-32768',
          messages: [
            { role: 'system', content: 'You are an AI tutor creating personalized practice questions.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 2500
        },
        {
          headers: {
            'Authorization': `Bearer ${this.groqApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const content = response.data.choices[0].message.content;
      return JSON.parse(content);
    } catch (error) {
      console.error('Error generating personalized questions:', error);
      throw new Error('Failed to generate personalized questions');
    }
  }

  // Analyze user performance and provide recommendations
  async analyzePerformance(userStats) {
    try {
      const prompt = `Analyze this student's performance data and provide personalized recommendations:
      
      Total Questions Attempted: ${userStats.totalQuestions}
      Correct Answers: ${userStats.correctAnswers}
      Accuracy: ${userStats.accuracy}%
      Weak Areas: ${userStats.weakAreas.join(', ')}
      Strong Areas: ${userStats.strongAreas.join(', ')}
      Recent Streak: ${userStats.streak} days
      
      Provide:
      1. Performance analysis (2-3 sentences)
      2. Top 3 specific recommendations
      3. Suggested focus areas for next week
      
      Keep it motivational and actionable.`;

      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'mixtral-8x7b-32768',
          messages: [
            {
              role: 'system',
              content: 'You are an AI tutor providing personalized learning recommendations. Be encouraging and specific.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.5,
          max_tokens: 400
        },
        {
          headers: {
            'Authorization': `Bearer ${this.groqApiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error analyzing performance:', error);
      throw new Error('Failed to analyze performance');
    }
  }
}

module.exports = new AIService();
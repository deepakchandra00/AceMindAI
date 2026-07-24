import { useState } from 'react';
import { useRouter } from 'next/router';

export default function AdminQuizParser() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [questions, setQuestions] = useState([]);

  const handleParse = async () => {
    setParsing(true);
    // Simulate parsing
    setTimeout(() => {
      const mockQuestions = [
        {
          id: 1,
          question: "What is the capital of India?",
          options: ["Mumbai", "Delhi", "Kolkata", "Chennai"],
          answer: "Delhi"
        },
        {
          id: 2,
          question: "Who wrote the Indian Constitution?",
          options: ["Mahatma Gandhi", "Dr. B.R. Ambedkar", "Nehru", "Sardar Patel"],
          answer: "Dr. B.R. Ambedkar"
        }
      ];
      setQuestions(mockQuestions);
      setParsing(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center mb-6">
          <button onClick={() => router.back()} className="mr-4 text-blue-600">← Back</button>
          <h1 className="text-3xl font-bold">Quiz Parser</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Paste Quiz Content</h2>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your quiz content here..."
              className="w-full h-64 border rounded-lg p-3 resize-none"
            />
            <button
              onClick={handleParse}
              disabled={parsing || !text.trim()}
              className="mt-4 w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400"
            >
              {parsing ? 'Parsing...' : 'Parse Questions'}
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Parsed Questions ({questions.length})</h2>
            <div className="space-y-4 max-h-64 overflow-y-auto">
              {questions.map((q, index) => (
                <div key={q.id} className="border rounded-lg p-3">
                  <p className="font-medium">{index + 1}. {q.question}</p>
                  <div className="mt-2 space-y-1">
                    {q.options.map((option, i) => (
                      <p key={i} className={`text-sm ${option === q.answer ? 'text-green-600 font-medium' : 'text-gray-600'}`}>
                        {String.fromCharCode(65 + i)}. {option}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {questions.length > 0 && (
              <button className="mt-4 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700">
                Save Questions
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
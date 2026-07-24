import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import useAuthStore from '../../store/authStore';
import DashboardLayout from '../../components/layouts/DashboardLayout';

export default function AITestBuilder() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [activeStep, setActiveStep] = useState(1);
  const [sources, setSources] = useState({ documents: [], subjects: [], trends: [] });
  const [testConfig, setTestConfig] = useState({
    testName: '',
    description: '',
    selectedSources: [],
    selectedSubjects: [],
    questionCount: 20,
    timeLimit: 60,
    difficultyMix: { easy: 30, medium: 50, hard: 20 },
    includeExplanations: true
  });
  const [generatedTest, setGeneratedTest] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.institute_id) {
      router.push('/login');
      return;
    }
    fetchAISources();
  }, [user]);

  const fetchAISources = async () => {
    try {
      const response = await fetch(`/api/test-builder/institutes/${user.institute_id}/ai-sources`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setSources(data);
    } catch (error) {
      console.error('Failed to fetch AI sources:', error);
    }
  };

  const handleGenerateTest = async () => {
    if (!testConfig.testName || testConfig.selectedSources.length === 0) {
      alert('Please provide test name and select at least one source');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/test-builder/institutes/${user.institute_id}/generate-ai-test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          testName: testConfig.testName,
          description: testConfig.description,
          sources: testConfig.selectedSources,
          subjects: testConfig.selectedSubjects,
          questionCount: testConfig.questionCount,
          difficultyMix: testConfig.difficultyMix,
          timeLimit: testConfig.timeLimit,
          includeExplanations: testConfig.includeExplanations
        })
      });

      const result = await response.json();
      if (response.ok) {
        setGeneratedTest(result);
        setActiveStep(3);
        alert(`✅ Generated ${result.questionsGenerated} questions successfully!`);
      } else {
        alert('Generation failed: ' + result.error);
      }
    } catch (error) {
      console.error('Generation error:', error);
      alert('Failed to generate test');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { id: 1, name: 'Configure Test', icon: '⚙️' },
    { id: 2, name: 'Select Sources', icon: '📚' },
    { id: 3, name: 'Review & Edit', icon: '✏️' },
    { id: 4, name: 'Publish', icon: '🚀' }
  ];

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-2">AI Test Builder</h1>
          <p className="text-gray-600">Create tests from your PDF documents using AI</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  activeStep >= step.id 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'border-gray-300 text-gray-500'
                }`}>
                  {step.icon}
                </div>
                <div className="ml-3">
                  <p className={`text-sm font-medium ${
                    activeStep >= step.id ? 'text-blue-600' : 'text-gray-500'
                  }`}>
                    {step.name}
                  </p>
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-4 ${
                    activeStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step 1: Configure Test */}
        {activeStep === 1 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Test Configuration</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Test Name *
                  </label>
                  <input
                    type="text"
                    value={testConfig.testName}
                    onChange={(e) => setTestConfig({...testConfig, testName: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., UPSC Prelims Mock Test 1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={testConfig.description}
                    onChange={(e) => setTestConfig({...testConfig, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows="3"
                    placeholder="Brief description of the test"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Number of Questions
                  </label>
                  <input
                    type="number"
                    value={testConfig.questionCount}
                    onChange={(e) => setTestConfig({...testConfig, questionCount: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="5"
                    max="100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Time Limit (minutes)
                  </label>
                  <input
                    type="number"
                    value={testConfig.timeLimit}
                    onChange={(e) => setTestConfig({...testConfig, timeLimit: parseInt(e.target.value)})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    min="10"
                    max="300"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Difficulty Distribution
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Easy</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={testConfig.difficultyMix.easy}
                        onChange={(e) => {
                          const easy = parseInt(e.target.value);
                          const remaining = 100 - easy;
                          const medium = Math.min(testConfig.difficultyMix.medium, remaining);
                          const hard = remaining - medium;
                          setTestConfig({
                            ...testConfig,
                            difficultyMix: { easy, medium, hard }
                          });
                        }}
                        className="flex-1 mx-3"
                      />
                      <span className="text-sm w-12">{testConfig.difficultyMix.easy}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Medium</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={testConfig.difficultyMix.medium}
                        onChange={(e) => {
                          const medium = parseInt(e.target.value);
                          const remaining = 100 - medium;
                          const easy = Math.min(testConfig.difficultyMix.easy, remaining);
                          const hard = remaining - easy;
                          setTestConfig({
                            ...testConfig,
                            difficultyMix: { easy, medium, hard }
                          });
                        }}
                        className="flex-1 mx-3"
                      />
                      <span className="text-sm w-12">{testConfig.difficultyMix.medium}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Hard</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={testConfig.difficultyMix.hard}
                        onChange={(e) => {
                          const hard = parseInt(e.target.value);
                          const remaining = 100 - hard;
                          const easy = Math.min(testConfig.difficultyMix.easy, remaining);
                          const medium = remaining - easy;
                          setTestConfig({
                            ...testConfig,
                            difficultyMix: { easy, medium, hard }
                          });
                        }}
                        className="flex-1 mx-3"
                      />
                      <span className="text-sm w-12">{testConfig.difficultyMix.hard}%</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={testConfig.includeExplanations}
                      onChange={(e) => setTestConfig({...testConfig, includeExplanations: e.target.checked})}
                      className="rounded"
                    />
                    <span className="ml-2 text-sm">Include AI-generated explanations</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setActiveStep(2)}
                disabled={!testConfig.testName}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Next: Select Sources
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Select Sources */}
        {activeStep === 2 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Select Content Sources</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Documents */}
              <div>
                <h3 className="font-medium mb-3">📄 Your Documents ({sources.documents.length})</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {sources.documents.map((doc) => (
                    <label key={doc.id} className="flex items-center p-2 border rounded hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={testConfig.selectedSources.includes(doc.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setTestConfig({
                              ...testConfig,
                              selectedSources: [...testConfig.selectedSources, doc.id]
                            });
                          } else {
                            setTestConfig({
                              ...testConfig,
                              selectedSources: testConfig.selectedSources.filter(id => id !== doc.id)
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <div className="ml-2 flex-1">
                        <div className="text-sm font-medium">{doc.original_filename}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(doc.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Subjects */}
              <div>
                <h3 className="font-medium mb-3">📚 Subjects ({sources.subjects.length})</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {sources.subjects.map((subject) => (
                    <label key={subject} className="flex items-center p-2 border rounded hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={testConfig.selectedSubjects.includes(subject)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setTestConfig({
                              ...testConfig,
                              selectedSubjects: [...testConfig.selectedSubjects, subject]
                            });
                          } else {
                            setTestConfig({
                              ...testConfig,
                              selectedSubjects: testConfig.selectedSubjects.filter(s => s !== subject)
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="ml-2 text-sm">{subject}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Trends */}
              <div>
                <h3 className="font-medium mb-3">🔥 Latest Trends</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {sources.trends.map((trend) => (
                    <div key={trend.topic} className="p-2 border rounded bg-blue-50">
                      <div className="text-sm font-medium">{trend.topic}</div>
                      <div className="text-xs text-gray-600">{trend.count} questions available</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setActiveStep(1)}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={handleGenerateTest}
                disabled={loading || testConfig.selectedSources.length === 0}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? 'Generating...' : 'Generate AI Test'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Review Generated Test */}
        {activeStep === 3 && generatedTest && (
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Generated Test: {testConfig.testName}</h2>
              <button
                onClick={() => router.push(`/institute/tests/${generatedTest.testId}/edit`)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Edit Questions
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{generatedTest.questionsGenerated}</div>
                <div className="text-sm text-green-700">Questions Generated</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{testConfig.timeLimit}</div>
                <div className="text-sm text-blue-700">Minutes Duration</div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{testConfig.selectedSources.length}</div>
                <div className="text-sm text-purple-700">Sources Used</div>
              </div>
            </div>

            <div className="text-sm text-gray-600 mb-6">
              ✅ {generatedTest.message}
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => setActiveStep(2)}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Back to Sources
              </button>
              <div className="space-x-3">
                <button
                  onClick={() => router.push(`/institute/tests/${generatedTest.testId}/edit`)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Review & Edit Questions
                </button>
                <button
                  onClick={() => setActiveStep(4)}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Publish Test
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Publish */}
        {activeStep === 4 && generatedTest && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-lg font-semibold mb-4">Publish Test</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Visibility
                </label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                  <option value="institute">Institute Students Only</option>
                  <option value="public">Public (All Users)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Schedule (Optional)
                </label>
                <input
                  type="datetime-local"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setActiveStep(3)}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={() => {
                  alert('Test published successfully!');
                  router.push('/institute/tests');
                }}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Publish Now
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
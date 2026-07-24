import React from 'react';
import { useRouter } from 'next/router';
import TestInterface from '../../../components/PDFTest/TestInterface';

const TakeTestPage = () => {
  const router = useRouter();
  const { testId } = router.query;

  if (!testId) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading test...</p>
        </div>
      </div>
    );
  }

  return <TestInterface testId={testId} mode="test" />;
};

export default TakeTestPage;
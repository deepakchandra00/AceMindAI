import { useState } from 'react';
import useAuthStore from '../../store/authStore';

export default function CSVImport({ onComplete }) {
  const { user } = useAuthStore();
  const [file, setFile] = useState(null);
  const [dryRunResult, setDryRunResult] = useState(null);
  const [importing, setImporting] = useState(false);
  const [step, setStep] = useState('upload'); // upload, preview, importing, complete

  const handleFileUpload = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'text/csv') {
      setFile(selectedFile);
      parseCSV(selectedFile);
    }
  };

  const parseCSV = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const csv = e.target.result;
      const lines = csv.split('\n');
      
      const students = lines.slice(1)
        .filter(line => line.trim())
        .map((line, index) => {
          const values = line.split(',').map(v => v.trim());
          return {
            firstName: values[0] || '',
            lastName: values[1] || '',
            email: values[2] || '',
            phone: values[3] || '',
            rollNumber: values[4] || ''
          };
        });

      performDryRun(students);
    };
    reader.readAsText(file);
  };

  const performDryRun = async (students) => {
    try {
      const response = await fetch(`/api/institutes/${user.institute_id}/students/import/dry-run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ students })
      });

      const result = await response.json();
      setDryRunResult(result);
      setStep('preview');
    } catch (error) {
      console.error('Dry run failed:', error);
    }
  };

  const confirmImport = async () => {
    setImporting(true);
    try {
      const response = await fetch(`/api/institutes/${user.institute_id}/students/import/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ students: dryRunResult.validStudents })
      });

      const result = await response.json();
      setStep('complete');
      onComplete?.(result);
    } catch (error) {
      console.error('Import failed:', error);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-6">Import Students from CSV</h2>

      {step === 'upload' && (
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2">CSV Format</h3>
            <div className="bg-gray-50 p-3 rounded text-sm font-mono">
              First Name, Last Name, Email, Phone, Roll Number
            </div>
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
              id="csv-upload"
            />
            <label htmlFor="csv-upload" className="cursor-pointer">
              <div className="text-4xl mb-4">📄</div>
              <div className="text-lg font-medium mb-2">Choose CSV File</div>
            </label>
          </div>
        </div>
      )}

      {step === 'preview' && dryRunResult && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Import Preview</h3>
          
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded">
              <div className="text-2xl font-bold text-blue-600">{dryRunResult.summary.totalRows}</div>
              <div className="text-sm text-blue-800">Total Rows</div>
            </div>
            <div className="bg-green-50 p-4 rounded">
              <div className="text-2xl font-bold text-green-600">{dryRunResult.summary.validRows}</div>
              <div className="text-sm text-green-800">Valid Students</div>
            </div>
            <div className="bg-red-50 p-4 rounded">
              <div className="text-2xl font-bold text-red-600">{dryRunResult.summary.errorRows}</div>
              <div className="text-sm text-red-800">Errors</div>
            </div>
          </div>

          {dryRunResult.errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 p-4 rounded mb-4">
              <h4 className="font-semibold text-red-800 mb-2">Errors:</h4>
              <div className="max-h-40 overflow-y-auto">
                {dryRunResult.errors.map((error, index) => (
                  <div key={index} className="text-red-700 text-sm mb-1">
                    Row {error.row}: {error.errors.join(', ')}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={confirmImport}
              disabled={importing || dryRunResult.summary.validRows === 0}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {importing ? 'Importing...' : `Import ${dryRunResult.summary.validRows} Students`}
            </button>
            <button
              onClick={() => setStep('upload')}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Upload Different File
            </button>
          </div>
        </div>
      )}

      {step === 'complete' && (
        <div className="bg-white p-6 rounded-lg shadow text-center">
          <div className="text-4xl mb-4">✅</div>
          <h3 className="text-lg font-semibold mb-2">Import Complete!</h3>
          <button
            onClick={() => onComplete?.()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
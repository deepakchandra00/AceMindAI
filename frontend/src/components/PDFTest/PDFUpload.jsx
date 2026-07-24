import React, { useState, useEffect } from 'react';
import { Upload, Plus, X, FileText, Loader } from 'lucide-react';

const PDFUpload = () => {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newSubcategory, setNewSubcategory] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddSubcategory, setShowAddSubcategory] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/pdf-test/categories');
      const data = await response.json();
      if (data.success) {
        setCategories(data.data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    
    try {
      const response = await fetch('/api/pdf-test/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name: newCategory, description: '' })
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchCategories();
        setNewCategory('');
        setShowAddCategory(false);
        setSelectedCategory(data.data.id);
      }
    } catch (error) {
      console.error('Error adding category:', error);
    }
  };

  const handleAddSubcategory = async () => {
    if (!newSubcategory.trim() || !selectedCategory) return;
    
    try {
      const response = await fetch('/api/pdf-test/subcategories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name: newSubcategory, categoryId: selectedCategory })
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchCategories();
        setNewSubcategory('');
        setShowAddSubcategory(false);
        setSelectedSubcategory(data.data.id);
      }
    } catch (error) {
      console.error('Error adding subcategory:', error);
    }
  };

  const handleFileUpload = async () => {
    if (!file || !selectedCategory) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('categoryId', selectedCategory);
    if (selectedSubcategory) {
      formData.append('subcategoryId', selectedSubcategory);
    }

    try {
      const response = await fetch('/api/pdf-test/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      const data = await response.json();
      if (data.success) {
        setUploadStatus({ type: 'success', message: data.message, uploadId: data.uploadId });
        setFile(null);
        pollUploadStatus(data.uploadId);
      } else {
        setUploadStatus({ type: 'error', message: data.message });
      }
    } catch (error) {
      setUploadStatus({ type: 'error', message: 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const pollUploadStatus = async (uploadId) => {
    const checkStatus = async () => {
      try {
        const response = await fetch(`/api/pdf-test/upload/${uploadId}/status`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        
        if (data.success) {
          const status = data.data.processing_status;
          if (status === 'completed') {
            setUploadStatus({ 
              type: 'success', 
              message: 'PDF processed successfully! Test is ready.',
              testId: data.data.test_id
            });
          } else if (status === 'failed') {
            setUploadStatus({ type: 'error', message: 'PDF processing failed' });
          } else {
            setTimeout(checkStatus, 3000);
          }
        }
      } catch (error) {
        console.error('Error checking status:', error);
      }
    };
    
    setTimeout(checkStatus, 2000);
  };

  const selectedCategoryData = categories.find(c => c.id == selectedCategory);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <FileText className="text-blue-600" />
          Upload PDF Test Paper
        </h2>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Select Category *</label>
          <div className="flex gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedSubcategory('');
              }}
              className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Choose a category</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <button
              onClick={() => setShowAddCategory(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1"
            >
              <Plus size={16} /> Add
            </button>
          </div>
        </div>

        {showAddCategory && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-96">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Add New Category</h3>
                <button onClick={() => setShowAddCategory(false)}>
                  <X size={20} />
                </button>
              </div>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category name"
                className="w-full p-3 border rounded-lg mb-4"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddCategory}
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                >
                  Add Category
                </button>
                <button
                  onClick={() => setShowAddCategory(false)}
                  className="flex-1 bg-gray-300 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedCategoryData && (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Select Subcategory (Optional)</label>
            <div className="flex gap-2">
              <select
                value={selectedSubcategory}
                onChange={(e) => setSelectedSubcategory(e.target.value)}
                className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose a subcategory</option>
                {selectedCategoryData.subcategories?.map(sub => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} ({sub.paper_count} papers)
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowAddSubcategory(true)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-1"
              >
                <Plus size={16} /> Add
              </button>
            </div>
          </div>
        )}

        {showAddSubcategory && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg w-96">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Add New Subcategory</h3>
                <button onClick={() => setShowAddSubcategory(false)}>
                  <X size={20} />
                </button>
              </div>
              <input
                type="text"
                value={newSubcategory}
                onChange={(e) => setNewSubcategory(e.target.value)}
                placeholder="Subcategory name"
                className="w-full p-3 border rounded-lg mb-4"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddSubcategory}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                >
                  Add Subcategory
                </button>
                <button
                  onClick={() => setShowAddSubcategory(false)}
                  className="flex-1 bg-gray-300 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Upload PDF File *</label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            {file ? (
              <div className="flex items-center justify-center gap-2">
                <FileText className="text-blue-600" />
                <span>{file.name}</span>
                <button onClick={() => setFile(null)} className="text-red-500">
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div>
                <Upload className="mx-auto text-gray-400 mb-2" size={48} />
                <p className="text-gray-600 mb-2">Drop your PDF file here or click to browse</p>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="hidden"
                  id="pdf-upload"
                />
                <label
                  htmlFor="pdf-upload"
                  className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg cursor-pointer hover:bg-blue-700"
                >
                  Choose File
                </label>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleFileUpload}
          disabled={!file || !selectedCategory || uploading}
          className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {uploading ? (
            <>
              <Loader className="animate-spin" size={20} />
              Processing...
            </>
          ) : (
            <>
              <Upload size={20} />
              Upload & Process PDF
            </>
          )}
        </button>

        {uploadStatus && (
          <div className={`mt-4 p-4 rounded-lg ${
            uploadStatus.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {uploadStatus.message}
            {uploadStatus.testId && (
              <div className="mt-2">
                <a
                  href={`/tests/${uploadStatus.testId}`}
                  className="text-blue-600 underline"
                >
                  View Test →
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PDFUpload;
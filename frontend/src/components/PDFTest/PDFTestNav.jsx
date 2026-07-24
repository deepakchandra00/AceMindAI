import React from 'react';
import Link from 'next/link';
import { FileText, Upload, BookOpen, Trophy } from 'lucide-react';

const PDFTestNav = () => {
  return (
    <div className="bg-white shadow-sm border-b">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <FileText className="text-blue-600" size={24} />
            <h1 className="text-xl font-bold">PDF Test Center</h1>
          </div>
          
          <nav className="flex items-center gap-4">
            <Link href="/pdf-test" className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
              <BookOpen size={18} />
              Browse Tests
            </Link>
            
            <Link href="/pdf-test/upload" className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Upload size={18} />
              Upload PDF
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
};

export default PDFTestNav;
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import { 
  PlayIcon, 
  BookOpenIcon, 
  ClockIcon,
  CheckCircleIcon,
  StarIcon,
  UserGroupIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function MicroCourses() {
  const router = useRouter();
  const { isAuthenticated, token } = useAuthStore();
  const [courses, setCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('browse');
  const [filters, setFilters] = useState({
    subject: '',
    difficulty: ''
  });

  const subjects = ['Mathematics', 'Science', 'History', 'Geography', 'English', 'Computer Science'];
  const difficulties = [
    { value: 1, label: 'Beginner' },
    { value: 2, label: 'Elementary' },
    { value: 3, label: 'Intermediate' },
    { value: 4, label: 'Advanced' },
    { value: 5, label: 'Expert' }
  ];

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    
    if (activeTab === 'browse') {
      fetchCourses();
    } else {
      fetchEnrolledCourses();
    }
  }, [isAuthenticated, activeTab, filters]);

  const fetchCourses = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.subject) params.append('subject', filters.subject);
      if (filters.difficulty) params.append('difficulty', filters.difficulty);

      const response = await axios.get(`/api/micro-courses?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCourses(response.data.courses);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching courses:', error);
      setLoading(false);
    }
  };

  const fetchEnrolledCourses = async () => {
    try {
      const response = await axios.get('/api/micro-courses/user/enrolled', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEnrolledCourses(response.data.enrolledCourses);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching enrolled courses:', error);
      setLoading(false);
    }
  };

  const enrollInCourse = async (courseId) => {
    try {
      await axios.post(`/api/micro-courses/${courseId}/enroll`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Refresh courses to update enrollment status
      fetchCourses();
      alert('Successfully enrolled in course!');
    } catch (error) {
      console.error('Error enrolling in course:', error);
      alert('Failed to enroll in course');
    }
  };

  const continueCourse = (courseId) => {
    router.push(`/micro-courses/${courseId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <button
              onClick={() => router.back()}
              className="mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            >
              <ArrowLeftIcon className="h-6 w-6" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 mb-2">Micro Courses</h1>
              <p className="text-neutral-600">Structured learning paths with video lessons and checkpoints</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-6">
          {[
            { id: 'browse', label: 'Browse Courses' },
            { id: 'enrolled', label: 'My Courses' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'browse' ? (
          <div>
            {/* Filters */}
            <div className="card mb-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Subject</label>
                  <select
                    value={filters.subject}
                    onChange={(e) => setFilters({...filters, subject: e.target.value})}
                    className="input-field"
                  >
                    <option value="">All Subjects</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Difficulty</label>
                  <select
                    value={filters.difficulty}
                    onChange={(e) => setFilters({...filters, difficulty: e.target.value})}
                    className="input-field"
                  >
                    <option value="">All Levels</option>
                    {difficulties.map((diff) => (
                      <option key={diff.value} value={diff.value}>{diff.label}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    onClick={() => setFilters({ subject: '', difficulty: '' })}
                    className="btn-secondary w-full"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>

            {/* Course Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onEnroll={enrollInCourse}
                  onContinue={continueCourse}
                />
              ))}
            </div>

            {courses.length === 0 && (
              <div className="text-center py-12">
                <BookOpenIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-neutral-900 mb-2">No courses found</h3>
                <p className="text-neutral-500">Try adjusting your filters or check back later.</p>
              </div>
            )}
          </div>
        ) : (
          /* Enrolled Courses */
          <div>
            {enrolledCourses.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {enrolledCourses.map((course) => (
                  <EnrolledCourseCard
                    key={course.id}
                    course={course}
                    onContinue={continueCourse}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <BookOpenIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-neutral-900 mb-2">No enrolled courses</h3>
                <p className="text-neutral-500 mb-4">Start learning by enrolling in a course.</p>
                <button
                  onClick={() => setActiveTab('browse')}
                  className="btn-primary"
                >
                  Browse Courses
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const CourseCard = ({ course, onEnroll, onContinue }) => {
  const isEnrolled = course.user_progress !== null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-hover"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
            course.difficulty_level <= 2 ? 'bg-green-100 text-green-800' :
            course.difficulty_level <= 3 ? 'bg-yellow-100 text-yellow-800' :
            'bg-red-100 text-red-800'
          }`}>
            Level {course.difficulty_level}
          </span>
          <span className="px-2 py-1 text-xs bg-neutral-100 text-neutral-600 rounded-full">
            {course.subject}
          </span>
        </div>
        
        <div className="flex items-center text-xs text-neutral-500">
          <UserGroupIcon className="w-3 h-3 mr-1" />
          {course.enrollment_count || 0}
        </div>
      </div>

      <h3 className="text-lg font-semibold text-neutral-900 mb-2 line-clamp-2">
        {course.title}
      </h3>

      <p className="text-neutral-600 text-sm mb-4 line-clamp-3">
        {course.description}
      </p>

      <div className="flex items-center justify-between text-sm text-neutral-500 mb-4">
        <div className="flex items-center">
          <ClockIcon className="w-4 h-4 mr-1" />
          {course.estimated_duration_hours}h
        </div>
        <div className="flex items-center">
          <StarIcon className="w-4 h-4 mr-1" />
          {course.instructor_name}
        </div>
      </div>

      {isEnrolled ? (
        <div className="space-y-2">
          <div className="w-full bg-neutral-200 rounded-full h-2">
            <div 
              className="bg-primary-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${course.user_progress || 0}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-neutral-600">
              {Math.round(course.user_progress || 0)}% complete
            </span>
            <button
              onClick={() => onContinue(course.id)}
              className="btn-primary text-sm"
            >
              Continue
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => onEnroll(course.id)}
          className="btn-primary w-full flex items-center justify-center"
        >
          <PlayIcon className="w-4 h-4 mr-2" />
          Enroll Now
        </button>
      )}
    </motion.div>
  );
};

const EnrolledCourseCard = ({ course, onContinue }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-hover"
    >
      <div className="flex items-center justify-between mb-4">
        <span className="px-2 py-1 text-xs bg-primary-100 text-primary-600 rounded-full font-medium">
          {course.subject}
        </span>
        <span className="text-xs text-neutral-500">
          Chapter {course.current_chapter || 1}
        </span>
      </div>

      <h3 className="text-lg font-semibold text-neutral-900 mb-2">
        {course.title}
      </h3>

      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-neutral-600">Progress</span>
          <span className="font-medium text-neutral-900">
            {Math.round(course.progress_percentage || 0)}%
          </span>
        </div>
        <div className="w-full bg-neutral-200 rounded-full h-2">
          <div 
            className="bg-primary-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${course.progress_percentage || 0}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-neutral-500 mb-4">
        <div>
          Last accessed: {new Date(course.last_accessed_at).toLocaleDateString()}
        </div>
        <div>
          Enrolled: {new Date(course.enrolled_at).toLocaleDateString()}
        </div>
      </div>

      <button
        onClick={() => onContinue(course.id)}
        className="btn-primary w-full flex items-center justify-center"
      >
        <PlayIcon className="w-4 h-4 mr-2" />
        Continue Learning
      </button>
    </motion.div>
  );
};
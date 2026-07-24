import { useState } from 'react';
import { useRouter } from 'next/router';
import { AcademicCapIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import useAuthStore from '../store/authStore';
import axios from 'axios';

export default function JoinInstitute() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [joinMethod, setJoinMethod] = useState('invitation'); // 'invitation' or 'signup'
  const [formData, setFormData] = useState({
    invitationCode: '',
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const handleJoinByInvitation = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await axios.post('/api/auth/join-institute', {
        invitationCode: formData.invitationCode
      });
      
      if (response.data.success) {
        router.push('/dashboard');
      }
    } catch (error) {
      console.error('Error joining institute:', error);
      alert('Invalid invitation code or code expired');
    } finally {
      setLoading(false);
    }
  };

  const handleSelfSignup = async (e) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    setLoading(true);
    
    try {
      const response = await axios.post('/api/auth/register', {
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        password: formData.password,
        role: 'student'
      });
      
      if (response.data.success) {
        router.push('/auth/login');
      }
    } catch (error) {
      console.error('Error signing up:', error);
      alert('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    router.push('/dashboard');
    return null;
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AcademicCapIcon className="w-8 h-8 text-primary-600" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-900 mb-2">Join AceMind AI</h1>
          <p className="text-neutral-600">Join an institute or sign up as an individual student</p>
        </div>

        <div className="card">
          {/* Method Selection */}
          <div className="flex space-x-1 mb-6 bg-neutral-100 rounded-xl p-1">
            <button
              onClick={() => setJoinMethod('invitation')}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors ${
                joinMethod === 'invitation'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Institute Invitation
            </button>
            <button
              onClick={() => setJoinMethod('signup')}
              className={`flex-1 py-2 px-4 text-sm font-medium rounded-lg transition-colors ${
                joinMethod === 'signup'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Self Signup
            </button>
          </div>

          {joinMethod === 'invitation' ? (
            <form onSubmit={handleJoinByInvitation} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Invitation Code
                </label>
                <input
                  type="text"
                  placeholder="Enter your invitation code"
                  value={formData.invitationCode}
                  onChange={(e) => setFormData({...formData, invitationCode: e.target.value})}
                  className="input-field"
                  required
                />
                <p className="text-xs text-neutral-500 mt-1">
                  Get this code from your institute administrator
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center"
              >
                <UserPlusIcon className="w-5 h-5 mr-2" />
                {loading ? 'Joining...' : 'Join Institute'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSelfSignup} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="First Name"
                  value={formData.firstName}
                  onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                  className="input-field"
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={formData.lastName}
                  onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                  className="input-field"
                />
              </div>

              <input
                type="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="input-field"
                required
              />

              <input
                type="tel"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                className="input-field"
              />

              <input
                type="password"
                placeholder="Password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                className="input-field"
                required
              />

              <input
                type="password"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                className="input-field"
                required
              />

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <p className="text-sm text-neutral-600">
              Already have an account?{' '}
              <button
                onClick={() => router.push('/auth/login')}
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                Sign in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
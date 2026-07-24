import { useState, useEffect } from 'react';
import { CogIcon, CheckIcon, XMarkIcon } from '@heroicons/react/24/outline';
import BackButton from '../../components/common/BackButton';

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      // Mock system settings
      const mockSettings = {
        general: {
          platform_name: 'AceMind AI',
          support_email: 'support@acemind.ai',
          max_file_size: 10,
          session_timeout: 30,
          maintenance_mode: false
        },
        ai: {
          openrouter_enabled: true,
          groq_enabled: true,
          daily_generation_limit: 1000,
          auto_approve_threshold: 0.8,
          content_moderation: true
        },
        crawling: {
          auto_crawl_enabled: true,
          crawl_interval_hours: 6,
          max_concurrent_crawls: 3,
          content_approval_required: true,
          rate_limit_delay: 2000
        },
        notifications: {
          email_notifications: true,
          push_notifications: true,
          sms_notifications: false,
          admin_alerts: true
        },
        security: {
          two_factor_required: false,
          password_min_length: 8,
          session_security: true,
          api_rate_limiting: true,
          login_attempts_limit: 5
        }
      };
      
      setSettings(mockSettings);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const updateSetting = async (category, key, value) => {
    try {
      setSaving(true);
      
      // Mock API call
      setSettings(prev => ({
        ...prev,
        [category]: {
          ...prev[category],
          [key]: value
        }
      }));
      
      setTimeout(() => setSaving(false), 500);
    } catch (error) {
      console.error('Error updating setting:', error);
      setSaving(false);
    }
  };

  const ToggleSwitch = ({ enabled, onChange, disabled = false }) => (
    <button
      onClick={() => !disabled && onChange(!enabled)}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        enabled ? 'bg-primary-600' : 'bg-neutral-200'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          enabled ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <BackButton href="/dashboard" />
        <div className="mt-4">
          <h1 className="text-3xl font-bold text-neutral-900 mb-2">System Settings</h1>
          <p className="text-neutral-600">Configure platform-wide settings and preferences</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'general', name: 'General' },
              { id: 'ai', name: 'AI & Content' },
              { id: 'crawling', name: 'Content Crawling' },
              { id: 'notifications', name: 'Notifications' },
              { id: 'security', name: 'Security' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-neutral-200 p-6">
        {activeTab === 'general' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-neutral-900">General Settings</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Platform Name</label>
                <input
                  type="text"
                  value={settings.general?.platform_name || ''}
                  onChange={(e) => updateSetting('general', 'platform_name', e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Support Email</label>
                <input
                  type="email"
                  value={settings.general?.support_email || ''}
                  onChange={(e) => updateSetting('general', 'support_email', e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Max File Size (MB)</label>
                <input
                  type="number"
                  value={settings.general?.max_file_size || 10}
                  onChange={(e) => updateSetting('general', 'max_file_size', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Session Timeout (minutes)</label>
                <input
                  type="number"
                  value={settings.general?.session_timeout || 30}
                  onChange={(e) => updateSetting('general', 'session_timeout', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between py-3 border-t border-neutral-200">
              <div>
                <h4 className="text-sm font-medium text-neutral-900">Maintenance Mode</h4>
                <p className="text-sm text-neutral-500">Temporarily disable platform access for maintenance</p>
              </div>
              <ToggleSwitch
                enabled={settings.general?.maintenance_mode || false}
                onChange={(value) => updateSetting('general', 'maintenance_mode', value)}
              />
            </div>
          </div>
        )}

        {activeTab === 'ai' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-neutral-900">AI & Content Generation</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">OpenRouter API</h4>
                  <p className="text-sm text-neutral-500">Enable OpenRouter for AI content generation</p>
                </div>
                <ToggleSwitch
                  enabled={settings.ai?.openrouter_enabled || false}
                  onChange={(value) => updateSetting('ai', 'openrouter_enabled', value)}
                />
              </div>
              
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">Groq API</h4>
                  <p className="text-sm text-neutral-500">Enable Groq for fast AI processing</p>
                </div>
                <ToggleSwitch
                  enabled={settings.ai?.groq_enabled || false}
                  onChange={(value) => updateSetting('ai', 'groq_enabled', value)}
                />
              </div>
              
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">Content Moderation</h4>
                  <p className="text-sm text-neutral-500">Require manual approval for AI-generated content</p>
                </div>
                <ToggleSwitch
                  enabled={settings.ai?.content_moderation || false}
                  onChange={(value) => updateSetting('ai', 'content_moderation', value)}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-200">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Daily Generation Limit</label>
                <input
                  type="number"
                  value={settings.ai?.daily_generation_limit || 1000}
                  onChange={(e) => updateSetting('ai', 'daily_generation_limit', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Auto-Approve Threshold</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="1"
                  value={settings.ai?.auto_approve_threshold || 0.8}
                  onChange={(e) => updateSetting('ai', 'auto_approve_threshold', parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'crawling' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-neutral-900">Content Crawling</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">Auto Crawling</h4>
                  <p className="text-sm text-neutral-500">Automatically crawl content sources on schedule</p>
                </div>
                <ToggleSwitch
                  enabled={settings.crawling?.auto_crawl_enabled || false}
                  onChange={(value) => updateSetting('crawling', 'auto_crawl_enabled', value)}
                />
              </div>
              
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">Content Approval Required</h4>
                  <p className="text-sm text-neutral-500">Require manual approval for crawled content</p>
                </div>
                <ToggleSwitch
                  enabled={settings.crawling?.content_approval_required || false}
                  onChange={(value) => updateSetting('crawling', 'content_approval_required', value)}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-neutral-200">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Crawl Interval (hours)</label>
                <input
                  type="number"
                  value={settings.crawling?.crawl_interval_hours || 6}
                  onChange={(e) => updateSetting('crawling', 'crawl_interval_hours', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Max Concurrent Crawls</label>
                <input
                  type="number"
                  value={settings.crawling?.max_concurrent_crawls || 3}
                  onChange={(e) => updateSetting('crawling', 'max_concurrent_crawls', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Rate Limit Delay (ms)</label>
                <input
                  type="number"
                  value={settings.crawling?.rate_limit_delay || 2000}
                  onChange={(e) => updateSetting('crawling', 'rate_limit_delay', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-neutral-900">Notification Settings</h3>
            
            <div className="space-y-4">
              {Object.entries(settings.notifications || {}).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between py-3">
                  <div>
                    <h4 className="text-sm font-medium text-neutral-900 capitalize">
                      {key.replace('_', ' ')}
                    </h4>
                    <p className="text-sm text-neutral-500">
                      {key === 'email_notifications' && 'Send notifications via email'}
                      {key === 'push_notifications' && 'Send browser push notifications'}
                      {key === 'sms_notifications' && 'Send SMS notifications (requires setup)'}
                      {key === 'admin_alerts' && 'Send alerts to administrators'}
                    </p>
                  </div>
                  <ToggleSwitch
                    enabled={value}
                    onChange={(newValue) => updateSetting('notifications', key, newValue)}
                    disabled={key === 'sms_notifications'}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-neutral-900">Security Settings</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">Two-Factor Authentication Required</h4>
                  <p className="text-sm text-neutral-500">Require 2FA for all admin accounts</p>
                </div>
                <ToggleSwitch
                  enabled={settings.security?.two_factor_required || false}
                  onChange={(value) => updateSetting('security', 'two_factor_required', value)}
                />
              </div>
              
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">Enhanced Session Security</h4>
                  <p className="text-sm text-neutral-500">Enable additional session validation</p>
                </div>
                <ToggleSwitch
                  enabled={settings.security?.session_security || false}
                  onChange={(value) => updateSetting('security', 'session_security', value)}
                />
              </div>
              
              <div className="flex items-center justify-between py-3">
                <div>
                  <h4 className="text-sm font-medium text-neutral-900">API Rate Limiting</h4>
                  <p className="text-sm text-neutral-500">Enable rate limiting for API endpoints</p>
                </div>
                <ToggleSwitch
                  enabled={settings.security?.api_rate_limiting || false}
                  onChange={(value) => updateSetting('security', 'api_rate_limiting', value)}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-200">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Minimum Password Length</label>
                <input
                  type="number"
                  min="6"
                  max="20"
                  value={settings.security?.password_min_length || 8}
                  onChange={(e) => updateSetting('security', 'password_min_length', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Login Attempts Limit</label>
                <input
                  type="number"
                  min="3"
                  max="10"
                  value={settings.security?.login_attempts_limit || 5}
                  onChange={(e) => updateSetting('security', 'login_attempts_limit', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {saving && (
        <div className="fixed bottom-4 right-4 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center">
          <CheckIcon className="w-5 h-5 mr-2" />
          Settings saved successfully
        </div>
      )}
    </div>
  );
}
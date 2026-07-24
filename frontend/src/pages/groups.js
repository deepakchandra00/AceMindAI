import { useState, useEffect } from 'react';
import { 
  UserGroupIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  ChatBubbleLeftRightIcon,
  UsersIcon,
  LockClosedIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';
import BackButton from '../components/common/BackButton';

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('discover');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      // Mock data - replace with actual API call
      const mockGroups = [
        {
          id: 1,
          name: "UPSC Aspirants 2024",
          description: "Join fellow UPSC aspirants for daily discussions and doubt clearing",
          members: 1247,
          scope: "public",
          tags: ["UPSC", "Civil Services", "Current Affairs"],
          created_by: "Priya Sharma",
          is_member: false
        },
        {
          id: 2,
          name: "SSC CGL Preparation",
          description: "Comprehensive preparation group for SSC CGL exam",
          members: 856,
          scope: "public",
          tags: ["SSC", "CGL", "Mathematics"],
          created_by: "Rahul Kumar",
          is_member: true
        },
        {
          id: 3,
          name: "Banking Exam Warriors",
          description: "Crack banking exams together with daily practice and tips",
          members: 623,
          scope: "institute",
          tags: ["Banking", "IBPS", "SBI"],
          created_by: "Anjali Singh",
          is_member: false
        }
      ];

      const userGroups = mockGroups.filter(group => group.is_member);
      const discoverGroups = mockGroups.filter(group => !group.is_member);

      setMyGroups(userGroups);
      setGroups(discoverGroups);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching groups:', error);
      setLoading(false);
    }
  };

  const joinGroup = async (groupId) => {
    try {
      // API call to join group
      const group = groups.find(g => g.id === groupId);
      if (group) {
        group.is_member = true;
        group.members += 1;
        setMyGroups([...myGroups, group]);
        setGroups(groups.filter(g => g.id !== groupId));
      }
    } catch (error) {
      console.error('Error joining group:', error);
    }
  };

  const leaveGroup = async (groupId) => {
    try {
      // API call to leave group
      const group = myGroups.find(g => g.id === groupId);
      if (group) {
        group.is_member = false;
        group.members -= 1;
        setGroups([...groups, group]);
        setMyGroups(myGroups.filter(g => g.id !== groupId));
      }
    } catch (error) {
      console.error('Error leaving group:', error);
    }
  };

  const filteredGroups = (activeTab === 'my-groups' ? myGroups : groups).filter(group =>
    group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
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
        <div className="flex items-center justify-between mt-4">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 mb-2">Study Groups</h1>
            <p className="text-neutral-600">Connect with fellow learners and study together</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Group
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-neutral-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('discover')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'discover'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
              }`}
            >
              Discover Groups
            </button>
            <button
              onClick={() => setActiveTab('my-groups')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'my-groups'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
              }`}
            >
              My Groups ({myGroups.length})
            </button>
          </nav>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Search groups..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Groups Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGroups.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            onJoin={() => joinGroup(group.id)}
            onLeave={() => leaveGroup(group.id)}
            onEnter={() => window.location.href = `/groups/${group.id}`}
          />
        ))}
      </div>

      {/* Empty State */}
      {filteredGroups.length === 0 && (
        <div className="text-center py-12">
          <UserGroupIcon className="w-16 h-16 text-neutral-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-neutral-900 mb-2">
            {activeTab === 'my-groups' ? 'No Groups Joined' : 'No Groups Found'}
          </h3>
          <p className="text-neutral-600">
            {activeTab === 'my-groups' 
              ? 'Join some groups to start collaborating with other learners'
              : 'Try adjusting your search or create a new group'
            }
          </p>
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateModal && (
        <CreateGroupModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={(newGroup) => {
            setMyGroups([...myGroups, newGroup]);
            setShowCreateModal(false);
          }}
        />
      )}
    </div>
  );
}

function GroupCard({ group, onJoin, onLeave, onEnter }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center mb-2">
              <h3 className="text-lg font-semibold text-neutral-900">{group.name}</h3>
              <div className="ml-2">
                {group.scope === 'public' ? (
                  <GlobeAltIcon className="w-4 h-4 text-green-500" />
                ) : (
                  <LockClosedIcon className="w-4 h-4 text-yellow-500" />
                )}
              </div>
            </div>
            <p className="text-neutral-600 text-sm mb-3">{group.description}</p>
          </div>
        </div>

        <div className="flex items-center mb-4">
          <UsersIcon className="w-4 h-4 text-neutral-400 mr-1" />
          <span className="text-sm text-neutral-600">{group.members} members</span>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {group.tags.map((tag, index) => (
            <span
              key={index}
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="text-xs text-neutral-500 mb-4">
          Created by {group.created_by}
        </div>

        <div className="flex space-x-2">
          {group.is_member ? (
            <>
              <button
                onClick={onEnter}
                className="flex-1 flex items-center justify-center px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700"
              >
                <ChatBubbleLeftRightIcon className="w-4 h-4 mr-2" />
                Enter
              </button>
              <button
                onClick={onLeave}
                className="px-3 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50"
              >
                Leave
              </button>
            </>
          ) : (
            <button
              onClick={onJoin}
              className="w-full px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700"
            >
              Join Group
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function CreateGroupModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    scope: 'public',
    tags: '',
    capacity: 50
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // API call to create group
      const newGroup = {
        id: Date.now(),
        ...formData,
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        members: 1,
        created_by: 'You',
        is_member: true
      };
      
      onSuccess(newGroup);
    } catch (error) {
      console.error('Error creating group:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">Create Study Group</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Group Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Enter group name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Description
              </label>
              <textarea
                required
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                rows={3}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Describe your group"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Visibility
              </label>
              <select
                value={formData.scope}
                onChange={(e) => setFormData({...formData, scope: e.target.value})}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="public">Public - Anyone can join</option>
                <option value="institute">Institute Only</option>
                <option value="private">Private - Invite only</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="UPSC, Mathematics, Current Affairs"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Maximum Members
              </label>
              <input
                type="number"
                min="10"
                max="1000"
                value={formData.capacity}
                onChange={(e) => setFormData({...formData, capacity: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 text-sm font-medium text-neutral-600 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
              >
                Create Group
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
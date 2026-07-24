import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { ArrowLeftIcon, CalendarIcon, PlusIcon, ClockIcon, ChartBarIcon } from '@heroicons/react/24/outline';

export default function StudyCalendar() {
  const router = useRouter();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddEvent, setShowAddEvent] = useState(false);

  useEffect(() => {
    fetchCalendarEvents();
  }, []);

  const fetchCalendarEvents = async () => {
    try {
      const response = await fetch('/api/study-calendar/events', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setEvents(data.events || []);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  const addEvent = async (eventData) => {
    try {
      const response = await fetch('/api/study-calendar/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(eventData)
      });
      if (response.ok) {
        fetchCalendarEvents();
        setShowAddEvent(false);
      }
    } catch (error) {
      console.error('Error adding event:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={() => router.back()}
                className="mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <h1 className="text-xl font-semibold text-gray-900">Study Calendar</h1>
            </div>
            <button
              onClick={() => setShowAddEvent(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Add Event
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-lg p-6 text-white">
            <div className="flex items-center">
              <CalendarIcon className="h-8 w-8 mr-3" />
              <div>
                <h2 className="text-2xl font-bold">Smart Study Calendar</h2>
                <p className="mt-2 opacity-90">AI-powered study planning and progress tracking</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Upcoming Events</h3>
              <div className="space-y-4">
                {events.map((event) => (
                  <div key={event.id} className="border-l-4 border-blue-500 pl-4 py-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-gray-900">{event.title}</h4>
                      <span className="text-sm text-gray-500">
                        {new Date(event.scheduled_date).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mt-1">{event.description}</p>
                    <div className="flex items-center mt-2 text-sm text-gray-500">
                      <ClockIcon className="h-4 w-4 mr-1" />
                      {event.duration} minutes
                      <ChartBarIcon className="h-4 w-4 ml-4 mr-1" />
                      {event.subject}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Study Stats</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">This Week</span>
                  <span className="font-medium">12 hours</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">This Month</span>
                  <span className="font-medium">48 hours</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Streak</span>
                  <span className="font-medium text-green-600">7 days</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <button className="w-full text-left p-3 rounded-md bg-gray-50 hover:bg-gray-100">
                  Schedule Study Session
                </button>
                <button className="w-full text-left p-3 rounded-md bg-gray-50 hover:bg-gray-100">
                  Set Reminder
                </button>
                <button className="w-full text-left p-3 rounded-md bg-gray-50 hover:bg-gray-100">
                  View Progress
                </button>
              </div>
            </div>
          </div>
        </div>

        {events.length === 0 && (
          <div className="text-center py-12">
            <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No events scheduled</h3>
            <p className="mt-1 text-sm text-gray-500">Start by adding your first study session.</p>
          </div>
        )}
      </div>

      {showAddEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Add Study Event</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target);
              addEvent({
                title: formData.get('title'),
                description: formData.get('description'),
                subject: formData.get('subject'),
                scheduled_date: formData.get('date'),
                duration: parseInt(formData.get('duration'))
              });
            }}>
              <div className="space-y-4">
                <input
                  name="title"
                  placeholder="Event title"
                  className="w-full p-3 border rounded-md"
                  required
                />
                <input
                  name="subject"
                  placeholder="Subject"
                  className="w-full p-3 border rounded-md"
                  required
                />
                <input
                  name="date"
                  type="datetime-local"
                  className="w-full p-3 border rounded-md"
                  required
                />
                <input
                  name="duration"
                  type="number"
                  placeholder="Duration (minutes)"
                  className="w-full p-3 border rounded-md"
                  required
                />
                <textarea
                  name="description"
                  placeholder="Description"
                  className="w-full p-3 border rounded-md"
                  rows="3"
                ></textarea>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddEvent(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Add Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
import { useState, useEffect } from 'react';
import { format } from 'date-fns';

const NotificationCenter = ({ 
  notifications, 
  removeNotification, 
  clearNotifications,
  pendingEntries,
  processManualEntry,
  connectionStatus,
  userRole 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  
  // Filter notifications
  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    return notification.type === filter;
  });

  // Get notification color classes
  const getColorClasses = (color) => {
    const colorMap = {
      blue: 'bg-blue-100 border-blue-500 text-blue-800',
      green: 'bg-green-100 border-green-500 text-green-800',
      red: 'bg-red-100 border-red-500 text-red-800',
      yellow: 'bg-yellow-100 border-yellow-500 text-yellow-800',
      orange: 'bg-orange-100 border-orange-500 text-orange-800'
    };
    return colorMap[color] || 'bg-gray-100 border-gray-500 text-gray-800';
  };

  // Get notification icon
  const getIcon = (type) => {
    const iconMap = {
      attendance: '👤',
      manual_entry: '✋',
      manual_entry_status: '✅',
      alert: '⚠️',
      success: '✅',
      error: '❌',
      info: 'ℹ️'
    };
    return iconMap[type] || '📢';
  };

  return (
    <>
      {/* Notification Bell */}
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-5-5V9a6 6 0 10-12 0v3l-5 5h5a6 6 0 1012 0z" />
          </svg>
          
          {/* Notification Badge */}
          {notifications.length > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
              {notifications.length > 99 ? '99+' : notifications.length}
            </span>
          )}
        </button>

        {/* Connection Status Indicator */}
        <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${
          connectionStatus.color === 'green' ? 'bg-green-500' :
          connectionStatus.color === 'red' ? 'bg-red-500' :
          'bg-yellow-500'
        }`} title={connectionStatus.text}></div>
      </div>

      {/* Notification Panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          ></div>

          {/* Panel */}
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg border z-50 max-h-96 overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b bg-gray-50">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Notifications
                </h3>
                <div className="flex items-center space-x-2">
                  {/* Connection Status */}
                  <div className="flex items-center space-x-1">
                    <div className={`w-2 h-2 rounded-full ${
                      connectionStatus.color === 'green' ? 'bg-green-500' :
                      connectionStatus.color === 'red' ? 'bg-red-500' :
                      'bg-yellow-500'
                    }`}></div>
                    <span className="text-xs text-gray-600">{connectionStatus.text}</span>
                  </div>
                  
                  {/* Clear All */}
                  {notifications.length > 0 && (
                    <button
                      onClick={clearNotifications}
                      className="text-xs text-gray-500 hover:text-gray-700"
                    >
                      Clear All
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex space-x-2 mt-2">
                {['all', 'attendance', 'manual_entry', 'alert'].map(filterType => (
                  <button
                    key={filterType}
                    onClick={() => setFilter(filterType)}
                    className={`px-2 py-1 text-xs rounded ${
                      filter === filterType 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {filterType.charAt(0).toUpperCase() + filterType.slice(1).replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Notification List */}
            <div className="max-h-80 overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="text-2xl mb-2">🔔</div>
                  <p>No notifications</p>
                </div>
              ) : (
                filteredNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 border-b border-gray-100 hover:bg-gray-50 ${getColorClasses(notification.color)} border-l-4`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{getIcon(notification.type)}</span>
                          <h4 className="font-medium text-sm">{notification.title}</h4>
                        </div>
                        <p className="text-sm mt-1 text-gray-700">{notification.message}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {format(new Date(notification.timestamp), 'MMM dd, HH:mm')}
                        </p>

                        {/* Manual Entry Actions for Admins */}
                        {notification.type === 'manual_entry' && userRole === 'admin' && notification.data && (
                          <div className="flex space-x-2 mt-2">
                            <button
                              onClick={() => {
                                processManualEntry(notification.data.entry_id, 'approved');
                                removeNotification(notification.id);
                              }}
                              className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => {
                                processManualEntry(notification.data.entry_id, 'rejected', 'Rejected by admin');
                                removeNotification(notification.id);
                              }}
                              className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeNotification(notification.id)}
                        className="text-gray-400 hover:text-gray-600 ml-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pending Entries Section for Admins */}
            {userRole === 'admin' && pendingEntries.length > 0 && (
              <>
                <div className="border-t bg-yellow-50 p-3">
                  <h4 className="font-medium text-sm text-yellow-800 mb-2">
                    Pending Manual Entries ({pendingEntries.length})
                  </h4>
                  <div className="space-y-2">
                    {pendingEntries.slice(0, 3).map((entry) => (
                      <div key={entry.entry_id} className="bg-white p-2 rounded border text-sm">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium">{entry.employee_name}</span>
                            <span className="text-gray-600 ml-2">{entry.log_type}</span>
                          </div>
                          <div className="flex space-x-1">
                            <button
                              onClick={() => processManualEntry(entry.entry_id, 'approved')}
                              className="px-2 py-1 text-xs bg-green-600 text-white rounded"
                            >
                              ✓
                            </button>
                            <button
                              onClick={() => processManualEntry(entry.entry_id, 'rejected')}
                              className="px-2 py-1 text-xs bg-red-600 text-white rounded"
                            >
                              ✗
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {pendingEntries.length > 3 && (
                      <p className="text-xs text-gray-600 text-center">
                        +{pendingEntries.length - 3} more pending...
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
};

export default NotificationCenter;
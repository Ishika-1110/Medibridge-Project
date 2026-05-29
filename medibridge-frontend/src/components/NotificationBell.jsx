import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/buyer/notifications');
      setItems(data?.data?.items || []);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = useMemo(() => items.length, [items]);

  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} className="relative p-2 rounded-md hover:bg-gray-100" title="Notifications">
        <span className="text-lg">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 text-xs min-w-5 h-5 px-1 rounded-full bg-red-600 text-white flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="p-3 border-b border-gray-100 font-semibold text-sm">Notifications</div>
          <div className="max-h-80 overflow-auto">
            {items.length === 0 ? (
              <p className="p-3 text-sm text-gray-500">No new notifications.</p>
            ) : (
              items.map((item, idx) => (
                <Link key={`${item.order_id}-${item.type}-${idx}`} to={`/orders/${item.order_id}`} className="block p-3 hover:bg-gray-50 border-b border-gray-100">
                  <p className="text-sm text-gray-800">{item.message}</p>
                  <p className="text-xs text-gray-500 mt-1">{new Date(item.created_at).toLocaleString()}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;

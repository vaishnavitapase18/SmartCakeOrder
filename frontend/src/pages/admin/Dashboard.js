import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

function StatCard({ icon, label, value, sub, color = 'orange' }) {
  const colors = {
    orange: 'from-orange-400 to-orange-600',
    blue: 'from-blue-400 to-blue-600',
    green: 'from-green-400 to-green-600',
    purple: 'from-purple-400 to-purple-600',
    pink: 'from-pink-400 to-pink-600',
    red: 'from-red-400 to-red-600',
  };
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors[color]} flex items-center justify-center text-2xl`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.dashboard().then(r => setData(r.data)).catch(() => toast.error('Failed to load dashboard')).finally(() => setLoading(false));
  }, []);

  if (loading) return <AdminLayout title="Dashboard"><div className="text-center py-20 text-gray-400">Loading... 🎂</div></AdminLayout>;

  const { stats, recentOrders, upcomingOccasions } = data;

  return (
    <AdminLayout title="Dashboard">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon="👥" label="Total Customers" value={stats.totalCustomers} sub={`${stats.registeredCustomers} registered`} color="orange" />
        <StatCard icon="📦" label="Total Orders" value={stats.totalOrders} sub={`${stats.pendingOrders} pending`} color="blue" />
        <StatCard icon="💰" label="Total Revenue" value={`₹${stats.totalRevenue?.toLocaleString()}`} sub={`₹${stats.monthRevenue?.toLocaleString()} this month`} color="green" />
        <StatCard icon="📱" label="Reminders Sent" value={stats.remindersSentThisYear} sub={`${stats.ordersFromReminders} converted`} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 font-serif text-lg">Recent Orders</h3>
            <Link to="/admin/orders" className="text-orange-500 text-sm hover:underline">View all →</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No orders yet</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map(order => (
                <Link key={order.id} to={`/admin/orders/${order.id}`} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{order.order_number}</p>
                    <p className="text-xs text-gray-500">{order.customer_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">₹{order.total_amount}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                      order.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Occasions */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 font-serif text-lg">Upcoming Occasions</h3>
            <Link to="/admin/reminders" className="text-orange-500 text-sm hover:underline">Reminders →</Link>
          </div>
          {upcomingOccasions.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No upcoming occasions</p>
          ) : (
            <div className="space-y-3">
              {upcomingOccasions.map((occ, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-orange-50">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{occ.name}</p>
                    <p className="text-xs text-gray-500">📱 {occ.whatsapp_number}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-medium text-orange-600">{occ.occasion_type}</p>
                    <p className="text-xs text-gray-500">{new Date(occ.occasion_date).toLocaleDateString('en-IN')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-6 bg-white rounded-2xl shadow-sm p-5">
        <h3 className="font-bold text-gray-900 font-serif text-lg mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { to: '/admin/customers', icon: '➕', label: 'Add Customer', color: 'bg-orange-50 text-orange-700' },
            { to: '/admin/cakes', icon: '🎂', label: 'Manage Cakes', color: 'bg-blue-50 text-blue-700' },
            { to: '/admin/reminders', icon: '📱', label: 'Send Reminders', color: 'bg-purple-50 text-purple-700' },
            { to: '/admin/reports', icon: '📈', label: 'View Reports', color: 'bg-green-50 text-green-700' },
          ].map(a => (
            <Link key={a.to} to={a.to} className={`${a.color} rounded-xl p-4 text-center hover:opacity-80 transition-opacity`}>
              <div className="text-2xl mb-1">{a.icon}</div>
              <p className="text-sm font-medium">{a.label}</p>
            </Link>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}

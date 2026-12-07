import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [occasions, setOccasions] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      customerAPI.getOrders(),
      customerAPI.getOccasions(),
      customerAPI.getPromotions(),
    ]).then(([ordersRes, occRes, promoRes]) => {
      setOrders(ordersRes.data.orders?.slice(0, 3) || []);
      setOccasions(occRes.data.occasions || []);
      setPromotions(promoRes.data.promotions?.slice(0, 2) || []);
    }).finally(() => setLoading(false));
  }, []);

  const getNextOccasion = () => {
    if (!occasions.length) return null;
    const now = new Date();
    const thisYear = now.getFullYear();
    return occasions.map(occ => {
      const date = new Date(occ.occasion_date);
      let next = new Date(thisYear, date.getMonth(), date.getDate());
      if (next < now) next.setFullYear(thisYear + 1);
      return { ...occ, nextDate: next, daysAway: Math.ceil((next - now) / (1000 * 60 * 60 * 24)) };
    }).sort((a, b) => a.daysAway - b.daysAway)[0];
  };

  const nextOccasion = getNextOccasion();

  const statusColors = { pending: 'bg-yellow-100 text-yellow-700', confirmed: 'bg-blue-100 text-blue-700', preparing: 'bg-purple-100 text-purple-700', ready: 'bg-green-100 text-green-700', delivered: 'bg-green-200 text-green-800', cancelled: 'bg-red-100 text-red-700' };

  return (
    <CustomerLayout>
      {/* Welcome Banner */}
      <div className="cake-gradient rounded-3xl p-6 text-white mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-orange-100 text-sm">Welcome back,</p>
            <h2 className="text-2xl font-bold font-serif">{user?.name?.split(' ')[0]} 🎂</h2>
            <p className="text-orange-100 text-sm mt-1">What would you like today?</p>
          </div>
          <div className="text-6xl hidden sm:block">🎂</div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/customer/cakes" className="px-4 py-2 bg-white text-orange-600 rounded-xl text-sm font-semibold hover:bg-orange-50 transition-colors">
            🛍️ Order Now
          </Link>
          <Link to="/customer/occasions" className="px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-semibold hover:bg-orange-600 transition-colors border border-orange-400">
            🎉 Add Occasion
          </Link>
        </div>
      </div>

      {/* Next Occasion Alert */}
      {nextOccasion && (
        <div className={`rounded-2xl p-4 mb-6 flex items-center gap-4 ${nextOccasion.daysAway <= 7 ? 'bg-red-50 border border-red-200' : 'bg-orange-50'}`}>
          <div className="text-3xl">🎉</div>
          <div className="flex-1">
            <p className="font-semibold text-gray-900">{nextOccasion.occasion_type} {nextOccasion.occasion_name ? `— ${nextOccasion.occasion_name}` : ''}</p>
            <p className="text-sm text-gray-500">
              {nextOccasion.daysAway === 0 ? '🎊 Today!' :
               nextOccasion.daysAway === 1 ? '⏰ Tomorrow!' :
               `📅 ${nextOccasion.daysAway} days away`}
            </p>
          </div>
          <Link to="/customer/cakes" className="px-3 py-2 cake-gradient text-white rounded-xl text-xs font-semibold">
            Order Cake
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Promotions */}
        {promotions.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900 font-serif text-lg">🎁 Special Offers</h3>
              <Link to="/customer/offers" className="text-orange-500 text-sm hover:underline">View all →</Link>
            </div>
            <div className="space-y-3">
              {promotions.map(promo => (
                <div key={promo.id} className="flex items-center gap-3 p-3 bg-gradient-to-r from-orange-50 to-pink-50 rounded-xl">
                  <div className="w-12 h-12 cake-gradient rounded-xl flex items-center justify-center text-white font-bold text-sm">
                    {promo.discount_type === 'percentage' ? `${promo.discount_value}%` : `₹${promo.discount_value}`}
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">{promo.title}</p>
                    {promo.code && <p className="text-xs text-orange-600 font-mono font-semibold">Code: {promo.code}</p>}
                    <p className="text-xs text-gray-400">Valid till {promo.valid_until}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Orders */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900 font-serif text-lg">📦 Recent Orders</h3>
            <Link to="/customer/orders" className="text-orange-500 text-sm hover:underline">View all →</Link>
          </div>
          {loading ? <p className="text-gray-400 text-sm">Loading...</p> :
          orders.length === 0 ? (
            <div className="text-center py-6">
              <div className="text-4xl mb-2">🛒</div>
              <p className="text-gray-400 text-sm">No orders yet</p>
              <Link to="/customer/cakes" className="mt-2 inline-block text-orange-500 text-sm hover:underline">Browse cakes →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map(o => (
                <Link key={o.id} to={`/customer/orders/${o.id}`} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{o.order_number}</p>
                    <p className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">₹{o.total_amount}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[o.status] || 'bg-gray-100 text-gray-600'}`}>{o.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Links */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { to: '/customer/cakes', icon: '🎂', label: 'Browse Cakes', color: 'from-orange-100 to-pink-100' },
          { to: '/customer/occasions', icon: '🎉', label: 'My Occasions', color: 'from-purple-100 to-blue-100' },
          { to: '/customer/offers', icon: '🎁', label: 'Offers', color: 'from-green-100 to-teal-100' },
          { to: '/customer/profile', icon: '👤', label: 'My Profile', color: 'from-yellow-100 to-orange-100' },
        ].map(item => (
          <Link key={item.to} to={item.to} className={`bg-gradient-to-br ${item.color} rounded-2xl p-4 text-center hover:opacity-80 transition-opacity`}>
            <div className="text-3xl mb-2">{item.icon}</div>
            <p className="text-sm font-medium text-gray-700">{item.label}</p>
          </Link>
        ))}
      </div>
    </CustomerLayout>
  );
}

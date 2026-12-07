import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const statusSteps = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
const statusColors = { pending: 'bg-yellow-100 text-yellow-700', confirmed: 'bg-blue-100 text-blue-700', preparing: 'bg-purple-100 text-purple-700', ready: 'bg-green-100 text-green-700', out_for_delivery: 'bg-indigo-100 text-indigo-700', delivered: 'bg-green-200 text-green-800', cancelled: 'bg-red-100 text-red-700' };

export default function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerAPI.getOrders().then(r => setOrders(r.data.orders)).catch(() => toast.error('Failed to load orders')).finally(() => setLoading(false));
  }, []);

  return (
    <CustomerLayout title="My Orders">
      {loading ? <div className="text-center py-20 text-gray-400">Loading... 🎂</div>
      : orders.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-xl font-bold font-serif text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-500 mb-6">Order your first cake today!</p>
          <Link to="/customer/cakes" className="px-6 py-3 cake-gradient text-white rounded-2xl font-semibold inline-block">
            Browse Cakes
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <Link key={order.id} to={`/customer/orders/${order.id}`} className="block bg-white rounded-2xl shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-bold text-gray-900">{order.order_number}</p>
                  <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-orange-600 text-lg">₹{order.total_amount}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[order.status]}`}>
                    {order.status?.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {order.items_summary && <p className="text-sm text-gray-600 mb-3">{order.items_summary}</p>}

              {/* Progress Bar */}
              {order.status !== 'cancelled' && (
                <div className="flex items-center gap-1 overflow-x-auto">
                  {statusSteps.map((step, i) => {
                    const currentIndex = statusSteps.indexOf(order.status);
                    const isDone = i <= currentIndex;
                    return (
                      <React.Fragment key={step}>
                        <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs ${isDone ? 'cake-gradient text-white' : 'bg-gray-100 text-gray-400'}`}>
                          {isDone ? '✓' : ''}
                        </div>
                        {i < statusSteps.length - 1 && <div className={`flex-1 h-0.5 ${i < currentIndex ? 'bg-orange-400' : 'bg-gray-200'}`} />}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}

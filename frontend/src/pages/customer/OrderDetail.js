import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const statusSteps = [
  { key: 'pending', icon: '📋', label: 'Order Placed' },
  { key: 'confirmed', icon: '✅', label: 'Confirmed' },
  { key: 'preparing', icon: '👨‍🍳', label: 'Preparing' },
  { key: 'ready', icon: '🎂', label: 'Ready' },
  { key: 'out_for_delivery', icon: '🚚', label: 'Out for Delivery' },
  { key: 'delivered', icon: '🏠', label: 'Delivered' },
];

export default function CustomerOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerAPI.getOrder(id).then(r => setOrder(r.data.order)).catch(() => toast.error('Order not found')).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <CustomerLayout><div className="text-center py-20 text-gray-400">Loading... 🎂</div></CustomerLayout>;
  if (!order) return <CustomerLayout><div className="text-center py-20 text-gray-400">Order not found</div></CustomerLayout>;

  const currentStepIndex = statusSteps.findIndex(s => s.key === order.status);

  return (
    <CustomerLayout>
      <button onClick={() => navigate(-1)} className="mb-4 text-orange-500 text-sm hover:underline">← Back to Orders</button>

      <div className="max-w-2xl mx-auto space-y-5">
        {/* Order Header */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold font-serif text-gray-900">{order.order_number}</h2>
              <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleString('en-IN')}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${order.status === 'delivered' ? 'bg-green-100 text-green-700' : order.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
              {order.status?.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Progress Tracker */}
        {order.status !== 'cancelled' && (
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-5 font-serif">Order Progress</h3>
            <div className="relative">
              {statusSteps.map((step, i) => {
                const isDone = i <= currentStepIndex;
                const isCurrent = i === currentStepIndex;
                return (
                  <div key={step.key} className="flex items-start gap-4 mb-4 last:mb-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0 ${isDone ? 'cake-gradient' : 'bg-gray-100'} ${isCurrent ? 'ring-4 ring-orange-200' : ''}`}>
                      {isDone ? (isCurrent ? step.icon : '✓') : <span className="text-gray-400 text-xs">{i + 1}</span>}
                    </div>
                    <div className="pt-1.5">
                      <p className={`font-medium text-sm ${isDone ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                      {isCurrent && <p className="text-xs text-orange-500">Current status</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Order Items */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4 font-serif">Items Ordered</h3>
          {order.items?.map(item => (
            <div key={item.id} className="flex items-center gap-4 py-3 border-b border-gray-100 last:border-0">
              <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-2xl">🎂</div>
              <div className="flex-1">
                <p className="font-medium text-sm text-gray-900">{item.cake_name}</p>
                {item.customization && (
                  <p className="text-xs text-gray-400">{JSON.stringify(JSON.parse(item.customization || '{}'))}</p>
                )}
                <p className="text-xs text-gray-500">₹{item.unit_price} × {item.quantity}</p>
              </div>
              <p className="font-semibold text-gray-900">₹{item.item_total}</p>
            </div>
          ))}
          <div className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
            {order.discount_amount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{order.discount_amount}</span></div>}
            <div className="flex justify-between text-gray-500"><span>Delivery</span><span>{order.delivery_fee > 0 ? `₹${order.delivery_fee}` : 'Free'}</span></div>
            <div className="flex justify-between font-bold text-gray-900 text-base border-t pt-2"><span>Total</span><span>₹{order.total_amount}</span></div>
          </div>
        </div>

        {/* Delivery Info */}
        {(order.delivery_address || order.delivery_date) && (
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3 font-serif">Delivery Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex gap-2"><span className="text-gray-500">Type:</span><span className="font-medium capitalize">{order.delivery_type}</span></div>
              {order.delivery_address && <div className="flex gap-2"><span className="text-gray-500">Address:</span><span>{order.delivery_address}</span></div>}
              {order.delivery_date && <div className="flex gap-2"><span className="text-gray-500">Date:</span><span>{order.delivery_date}</span></div>}
              {order.delivery_time && <div className="flex gap-2"><span className="text-gray-500">Time:</span><span>{order.delivery_time}</span></div>}
              {order.special_instructions && <div className="flex gap-2"><span className="text-gray-500">Notes:</span><span>{order.special_instructions}</span></div>}
            </div>
          </div>
        )}

        {/* Admin Notes */}
        {order.admin_notes && (
          <div className="bg-blue-50 rounded-2xl p-4">
            <p className="text-sm font-medium text-blue-700">📝 Shop Note:</p>
            <p className="text-sm text-blue-600">{order.admin_notes}</p>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}

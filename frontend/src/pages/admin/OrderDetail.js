import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const statuses = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  useEffect(() => {
    adminAPI.getOrder(id).then(r => {
      setOrder(r.data.order);
      setNewStatus(r.data.order.status);
      setAdminNotes(r.data.order.admin_notes || '');
    }).catch(() => toast.error('Failed to load order')).finally(() => setLoading(false));
  }, [id]);

  const handleUpdateStatus = async () => {
    setUpdating(true);
    try {
      await adminAPI.updateOrderStatus(id, { status: newStatus, admin_notes: adminNotes });
      toast.success('Order status updated!');
      setOrder(prev => ({ ...prev, status: newStatus, admin_notes: adminNotes }));
    } catch { toast.error('Failed to update'); }
    finally { setUpdating(false); }
  };

  if (loading) return <AdminLayout title="Order"><div className="text-center py-20 text-gray-400">Loading...</div></AdminLayout>;
  if (!order) return <AdminLayout title="Order"><div className="text-center py-20 text-gray-400">Order not found</div></AdminLayout>;

  const statusColors = { pending: 'bg-yellow-100 text-yellow-700', confirmed: 'bg-blue-100 text-blue-700', preparing: 'bg-purple-100 text-purple-700', ready: 'bg-orange-100 text-orange-700', out_for_delivery: 'bg-indigo-100 text-indigo-700', delivered: 'bg-green-100 text-green-700', cancelled: 'bg-red-100 text-red-700' };

  return (
    <AdminLayout title={`Order ${order.order_number}`}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Order Info */}
        <div className="lg:col-span-2 space-y-5">
          {/* Items */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-4 font-serif">Order Items</h3>
            {order.items?.map(item => (
              <div key={item.id} className="flex items-center gap-4 py-3 border-b border-gray-100 last:border-0">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-2xl">🎂</div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.cake_name}</p>
                  {item.customization && Object.keys(JSON.parse(item.customization || '{}')).length > 0 && (
                    <p className="text-xs text-gray-400">{JSON.stringify(JSON.parse(item.customization))}</p>
                  )}
                  <p className="text-xs text-gray-500">₹{item.unit_price} × {item.quantity}</p>
                </div>
                <p className="font-semibold text-gray-900">₹{item.item_total}</p>
              </div>
            ))}
            <div className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>₹{order.subtotal}</span></div>
              {order.discount_amount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{order.discount_amount}</span></div>}
              {order.delivery_fee > 0 && <div className="flex justify-between text-gray-500"><span>Delivery</span><span>₹{order.delivery_fee}</span></div>}
              <div className="flex justify-between font-bold text-gray-900 text-base pt-2 border-t"><span>Total</span><span>₹{order.total_amount}</span></div>
            </div>
          </div>

          {/* Delivery Info */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3 font-serif">Delivery Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex gap-2"><span className="text-gray-500 w-32">Type:</span><span className="font-medium capitalize">{order.delivery_type}</span></div>
              {order.delivery_address && <div className="flex gap-2"><span className="text-gray-500 w-32">Address:</span><span>{order.delivery_address}</span></div>}
              {order.delivery_date && <div className="flex gap-2"><span className="text-gray-500 w-32">Date:</span><span>{order.delivery_date}</span></div>}
              {order.delivery_time && <div className="flex gap-2"><span className="text-gray-500 w-32">Time:</span><span>{order.delivery_time}</span></div>}
              {order.special_instructions && <div className="flex gap-2"><span className="text-gray-500 w-32">Instructions:</span><span>{order.special_instructions}</span></div>}
            </div>
          </div>
        </div>

        {/* Right: Customer & Status */}
        <div className="space-y-5">
          {/* Customer */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3 font-serif">Customer</h3>
            <p className="font-medium">{order.customer_name}</p>
            <p className="text-sm text-gray-500">📱 {order.whatsapp_number}</p>
            {order.customer_email && <p className="text-sm text-gray-500">📧 {order.customer_email}</p>}
          </div>

          {/* Status Update */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3 font-serif">Update Status</h3>
            <div className="mb-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status]}`}>
                Current: {order.status?.replace(/_/g, ' ')}
              </span>
            </div>
            <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm mb-3 outline-none">
              {statuses.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
            <textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} placeholder="Admin notes..." rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm mb-3 outline-none resize-none" />
            <button onClick={handleUpdateStatus} disabled={updating} className="w-full py-2.5 cake-gradient text-white rounded-xl text-sm font-medium disabled:opacity-60">
              {updating ? 'Updating...' : 'Update Status'}
            </button>
          </div>

          {/* Payment */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3 font-serif">Payment</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Method:</span><span className="font-medium capitalize">{order.payment_method}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Status:</span>
                <span className={`font-medium ${order.payment_status === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>{order.payment_status}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

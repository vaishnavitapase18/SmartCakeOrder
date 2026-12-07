import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  preparing: 'bg-purple-100 text-purple-700',
  ready: 'bg-orange-100 text-orange-700',
  out_for_delivery: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const r = await adminAPI.getOrders({ status: statusFilter || undefined, search: search || undefined, page, limit: 20 });
      setOrders(r.data.orders);
      setTotal(r.data.total);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOrders(); }, [page, statusFilter]);

  const statuses = ['', 'pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];

  return (
    <AdminLayout title="Orders">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); fetchOrders(); }} className="flex gap-2 flex-1">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by order number or customer..." className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-400 outline-none" />
          <button type="submit" className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-medium">Search</button>
        </form>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none">
          {statuses.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>{['Order#', 'Customer', 'Date', 'Amount', 'Payment', 'Delivery', 'Status', 'Action'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? <tr><td colSpan="8" className="text-center py-10 text-gray-400">Loading...</td></tr>
            : orders.length === 0 ? <tr><td colSpan="8" className="text-center py-10 text-gray-400">No orders found</td></tr>
            : orders.map(o => (
              <tr key={o.id} className="hover:bg-orange-50 transition-colors">
                <td className="px-4 py-3 font-medium text-orange-600">{o.order_number}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900">{o.customer_name}</p>
                  <p className="text-xs text-gray-400">{o.whatsapp_number}</p>
                </td>
                <td className="px-4 py-3 text-gray-500">{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-3 font-semibold">₹{o.total_amount}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${o.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {o.payment_status}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 capitalize">{o.delivery_type}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[o.status]}`}>
                    {o.status?.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link to={`/admin/orders/${o.id}`} className="text-orange-500 hover:text-orange-700 text-xs font-medium">View</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
          <span>Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} of {total}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border rounded-lg disabled:opacity-40">← Prev</button>
            <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= total} className="px-3 py-1 border rounded-lg disabled:opacity-40">Next →</button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

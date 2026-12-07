import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import toast from 'react-hot-toast';

export default function AdminReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const fetchReport = async () => {
    setLoading(true);
    try {
      const r = await adminAPI.getSalesReport({ from: from || undefined, to: to || undefined });
      setData(r.data);
    } catch { toast.error('Failed to load report'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReport(); }, []);

  return (
    <AdminLayout title="Sales Reports">
      <div className="flex flex-wrap gap-3 items-end mb-6">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
          <input type="date" value={to} onChange={e => setTo(e.target.value)} className="px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
        </div>
        <button onClick={fetchReport} className="px-4 py-2 cake-gradient text-white rounded-xl text-sm font-medium">Apply Filter</button>
        <button onClick={() => { setFrom(''); setTo(''); setTimeout(fetchReport, 50); }} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm">Reset</button>
      </div>

      {loading ? <div className="text-center py-20 text-gray-400">Loading...</div> : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Orders', value: data?.summary?.total_orders || 0, icon: '📦' },
              { label: 'Total Revenue', value: `₹${(data?.summary?.total_revenue || 0).toLocaleString()}`, icon: '💰' },
              { label: 'Avg Order Value', value: `₹${Math.round(data?.summary?.avg_order_value || 0)}`, icon: '📊' },
              { label: 'Cancelled', value: data?.summary?.cancelled_orders || 0, icon: '❌' },
            ].map(stat => (
              <div key={stat.label} className="bg-white rounded-2xl p-5 shadow-sm">
                <div className="text-3xl mb-2">{stat.icon}</div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Revenue by Month */}
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="font-bold text-gray-900 font-serif mb-4">Monthly Revenue</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={[...(data?.byMonth || [])].reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`₹${v.toLocaleString()}`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Orders by Month */}
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="font-bold text-gray-900 font-serif mb-4">Monthly Orders</h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={[...(data?.byMonth || [])].reverse()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="orders" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Cakes */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 font-serif mb-4">Top Selling Cakes</h3>
            {data?.topCakes?.length === 0 ? <p className="text-gray-400 text-sm">No data</p> : (
              <div className="space-y-3">
                {data?.topCakes?.map((cake, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="w-6 text-center text-sm font-bold text-gray-400">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-gray-900">{cake.name}</span>
                        <span className="text-sm font-semibold text-orange-600">₹{cake.revenue?.toLocaleString()}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full cake-gradient rounded-full" style={{ width: `${(cake.total_sold / (data.topCakes[0]?.total_sold || 1)) * 100}%` }} />
                      </div>
                    </div>
                    <span className="text-xs text-gray-400 w-16 text-right">{cake.total_sold} sold</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}

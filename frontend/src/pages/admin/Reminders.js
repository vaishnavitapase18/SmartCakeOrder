import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminReminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const fetchReminders = async () => {
    setLoading(true);
    try { const r = await adminAPI.getReminders(); setReminders(r.data.reminders); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReminders(); }, []);

  const handleRunJob = async () => {
    setRunning(true);
    try {
      const r = await adminAPI.runReminderJob();
      toast.success(r.data.message);
      fetchReminders();
    } catch { toast.error('Job failed'); }
    finally { setRunning(false); }
  };

  const responseColors = { order_now: 'bg-green-100 text-green-700', not_now: 'bg-gray-100 text-gray-600', no_response: 'bg-yellow-100 text-yellow-600' };

  return (
    <AdminLayout title="WhatsApp Reminders">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-5">
        <div className="bg-orange-50 rounded-xl p-4 flex-1">
          <p className="text-sm text-gray-600">📅 Reminders are automatically sent <strong>daily at 9:00 AM</strong> to customers whose occasions fall within the next 3 days.</p>
        </div>
        <button onClick={handleRunJob} disabled={running} className="px-5 py-2.5 cake-gradient text-white rounded-xl text-sm font-semibold disabled:opacity-60 whitespace-nowrap">
          {running ? '⏳ Running...' : '▶ Run Job Now'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Total Sent', value: reminders.length, color: 'bg-blue-50 text-blue-700' },
          { label: 'Responded', value: reminders.filter(r => r.customer_response).length, color: 'bg-green-50 text-green-700' },
          { label: 'Order Now', value: reminders.filter(r => r.customer_response === 'order_now').length, color: 'bg-orange-50 text-orange-700' },
          { label: 'Not Now', value: reminders.filter(r => r.customer_response === 'not_now').length, color: 'bg-gray-100 text-gray-600' },
        ].map(stat => (
          <div key={stat.label} className={`${stat.color} rounded-2xl p-4`}>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-xs font-medium mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>{['Customer', 'WhatsApp', 'Occasion', 'Sent', 'Status', 'Response'].map(h => (
              <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? <tr><td colSpan="6" className="text-center py-10 text-gray-400">Loading...</td></tr>
            : reminders.length === 0 ? <tr><td colSpan="6" className="text-center py-10 text-gray-400">No reminders sent yet</td></tr>
            : reminders.map(r => (
              <tr key={r.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{r.customer_name}</td>
                <td className="px-4 py-3 text-gray-500">{r.whatsapp_number}</td>
                <td className="px-4 py-3 text-gray-500">{r.occasion_type || '—'}</td>
                <td className="px-4 py-3 text-gray-400">{new Date(r.created_at).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${r.status === 'sent' ? 'bg-blue-100 text-blue-700' : r.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {r.customer_response ? (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${responseColors[r.customer_response]}`}>
                      {r.customer_response.replace(/_/g, ' ')}
                    </span>
                  ) : <span className="text-gray-300 text-xs">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [addOccasion, setAddOccasion] = useState(false);
  const [occasionForm, setOccasionForm] = useState({ occasion_type: 'Birthday', occasion_date: '', occasion_name: '' });

  useEffect(() => {
    adminAPI.getCustomer(id).then(r => setCustomer(r.data.customer)).catch(() => toast.error('Failed to load')).finally(() => setLoading(false));
  }, [id]);

  const handleSendLink = async () => {
    try {
      const r = await adminAPI.sendRegLink(id);
      toast.success(r.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send WhatsApp registration message');
    }
  };

  const handleAddOccasion = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.addOccasion(id, occasionForm);
      toast.success('Occasion added!');
      setAddOccasion(false);
      const r = await adminAPI.getCustomer(id);
      setCustomer(r.data.customer);
    } catch { toast.error('Failed to add occasion'); }
  };

  const handleManualReminder = async () => {
    try {
      const r = await adminAPI.sendManualReminder({ customer_id: id });
      toast.success(r.data.message);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  if (loading) return <AdminLayout title="Customer"><div className="text-center py-20 text-gray-400">Loading...</div></AdminLayout>;
  if (!customer) return <AdminLayout title="Customer"><div className="text-center py-20 text-gray-400">Customer not found</div></AdminLayout>;

  const tabs = ['overview', 'occasions', 'orders', 'purchase history', 'reminders'];

  return (
    <AdminLayout title={customer.name}>
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-sm p-5 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full cake-gradient flex items-center justify-center text-white text-2xl font-bold">
              {customer.name[0]?.toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 font-serif">{customer.name}</h2>
              <p className="text-gray-500 text-sm">📱 {customer.whatsapp_number}</p>
              {customer.email && <p className="text-gray-500 text-sm">📧 {customer.email}</p>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${customer.is_registered ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
              {customer.is_registered ? '✅ Registered' : '⏳ Unregistered'}
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${customer.reminder_consent ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
              {customer.reminder_consent ? '📱 Reminders On' : '🔕 No Reminders'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {!customer.is_registered && (
            <button onClick={handleSendLink} className="px-4 py-2 cake-gradient text-white rounded-xl text-sm font-medium">
              📤 Send Registration WhatsApp
            </button>
          )}
          <button onClick={handleManualReminder} className="px-4 py-2 bg-purple-100 text-purple-700 rounded-xl text-sm font-medium hover:bg-purple-200">
            📱 Send Manual Reminder
          </button>
          <button onClick={() => setAddOccasion(true)} className="px-4 py-2 bg-blue-100 text-blue-700 rounded-xl text-sm font-medium hover:bg-blue-200">
            🎉 Add Occasion
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-white rounded-xl shadow-sm mb-5 overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 rounded-lg text-sm font-medium capitalize whitespace-nowrap transition-colors ${activeTab === tab ? 'cake-gradient text-white' : 'text-gray-500 hover:text-gray-700'}`}>
            {tab}
          </button>
        ))}
      </div>

      {/* Add Occasion Modal */}
      {addOccasion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold mb-4 font-serif">Add Occasion</h3>
            <form onSubmit={handleAddOccasion} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occasion Type</label>
                <select value={occasionForm.occasion_type} onChange={e => setOccasionForm(p => ({...p, occasion_type: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none">
                  {['Birthday','Wedding Anniversary','Baby Shower','Graduation','Engagement','Other'].map(o => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input type="date" required value={occasionForm.occasion_date} onChange={e => setOccasionForm(p => ({...p, occasion_date: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name/Label</label>
                <input type="text" value={occasionForm.occasion_name} placeholder="e.g. Mom's Birthday" onChange={e => setOccasionForm(p => ({...p, occasion_name: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAddOccasion(false)} className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 py-2 cake-gradient text-white rounded-xl text-sm">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Total Orders', value: customer.orders?.length || 0, icon: '📦' },
            { label: 'Occasions', value: customer.occasions?.length || 0, icon: '🎉' },
            { label: 'Purchase History', value: customer.purchase_history?.length || 0, icon: '🛍️' },
          ].map(stat => (
            <div key={stat.label} className="bg-white rounded-2xl p-5 shadow-sm text-center">
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-sm text-gray-500">{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'occasions' && (
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4">Occasions</h3>
          {customer.occasions?.length === 0 ? <p className="text-gray-400 text-sm">No occasions added</p> : (
            <div className="space-y-3">
              {customer.occasions?.map(occ => (
                <div key={occ.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-xl">
                  <div>
                    <p className="font-medium text-sm">{occ.occasion_type}</p>
                    {occ.occasion_name && <p className="text-xs text-gray-500">{occ.occasion_name}</p>}
                  </div>
                  <p className="text-sm text-orange-600 font-medium">{new Date(occ.occasion_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50"><tr>
              {['Order#','Date','Items','Amount','Status'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-50">
              {customer.orders?.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-gray-400">No orders</td></tr>
              ) : customer.orders?.map(o => (
                <tr key={o.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-orange-600">{o.order_number}</td>
                  <td className="px-4 py-3 text-gray-500">{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{o.items}</td>
                  <td className="px-4 py-3 font-medium">₹{o.total_amount}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${o.status === 'delivered' ? 'bg-green-100 text-green-700' : o.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'purchase history' && (
        <div className="space-y-3">
          {customer.purchase_history?.length === 0 ? <div className="bg-white rounded-2xl p-6 text-center text-gray-400">No purchase history</div> :
            customer.purchase_history?.map(ph => (
              <div key={ph.id} className="bg-white rounded-2xl p-4 shadow-sm">
                <div className="flex justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{ph.items}</p>
                    {ph.notes && <p className="text-xs text-gray-400 mt-1">{ph.notes}</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">₹{ph.total_amount}</p>
                    <p className="text-xs text-gray-500">{new Date(ph.purchase_date).toLocaleDateString('en-IN')}</p>
                  </div>
                </div>
              </div>
            ))
          }
        </div>
      )}

      {activeTab === 'reminders' && (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50"><tr>
              {['Date','Occasion','Status','Response'].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-50">
              {customer.reminder_logs?.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-8 text-gray-400">No reminders sent</td></tr>
              ) : customer.reminder_logs?.map(r => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-gray-500">{new Date(r.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3 text-gray-600">{r.occasion_id || 'General'}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${r.status === 'sent' ? 'bg-blue-100 text-blue-700' : r.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{r.status}</span></td>
                  <td className="px-4 py-3 text-gray-600">{r.customer_response || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

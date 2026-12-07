import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

function AddCustomerModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    name: '', whatsapp_number: '', email: '', occasion_type: '', occasion_date: '',
    reminder_consent: true, purchase_items: '', purchase_amount: '', notes: '', send_registration_link: false
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await adminAPI.createCustomer(form);
      if (result.data.registrationMessageSent === false) {
        toast.error(result.data.message);
      } else {
        toast.success(result.data.message || 'Customer added successfully!');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add customer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold font-serif text-gray-900">Add New Customer</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input type="text" required value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp No. *</label>
                <input type="tel" required value={form.whatsapp_number} onChange={e => setForm(p => ({...p, whatsapp_number: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occasion Type</label>
                <select value={form.occasion_type} onChange={e => setForm(p => ({...p, occasion_type: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm">
                  <option value="">Select...</option>
                  {['Birthday','Wedding Anniversary','Baby Shower','Graduation','Engagement','Other'].map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occasion Date</label>
                <input type="date" value={form.occasion_date} onChange={e => setForm(p => ({...p, occasion_date: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Items</label>
                <input type="text" value={form.purchase_items} placeholder="e.g. Chocolate Cake 1kg" onChange={e => setForm(p => ({...p, purchase_items: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                <input type="number" value={form.purchase_amount} onChange={e => setForm(p => ({...p, purchase_amount: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-sm resize-none" />
            </div>
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={form.reminder_consent} onChange={e => setForm(p => ({...p, reminder_consent: e.target.checked}))} className="rounded text-orange-500" />
                Reminder Consent
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={form.send_registration_link} onChange={e => setForm(p => ({...p, send_registration_link: e.target.checked}))} className="rounded text-orange-500" />
                Send Reg. Link via WhatsApp
              </label>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm hover:bg-gray-50">Cancel</button>
              <button type="submit" disabled={loading} className="flex-1 py-2.5 text-white rounded-xl text-sm cake-gradient hover:opacity-90 disabled:opacity-60">
                {loading ? 'Adding...' : 'Add Customer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, search: search || undefined };
      if (filter === 'registered') params.registered = true;
      if (filter === 'unregistered') params.registered = false;
      const r = await adminAPI.getCustomers(params);
      setCustomers(r.data.customers);
      setTotal(r.data.total);
    } catch {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCustomers(); }, [page, filter]);

  const handleSearch = (e) => { e.preventDefault(); setPage(1); fetchCustomers(); };

  const handleSendLink = async (id, e) => {
    e.preventDefault();
    try {
      const r = await adminAPI.sendRegLink(id);
      toast.success(r.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send WhatsApp registration message');
    }
  };

  return (
    <AdminLayout title="Customers">
      {showAdd && <AddCustomerModal onClose={() => setShowAdd(false)} onSaved={fetchCustomers} />}

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, WhatsApp, email..." className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-400 outline-none" />
          <button type="submit" className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-medium">Search</button>
        </form>
        <div className="flex gap-2">
          {['all', 'registered', 'unregistered'].map(f => (
            <button key={f} onClick={() => { setFilter(f); setPage(1); }} className={`px-3 py-2 rounded-xl text-sm font-medium capitalize ${filter === f ? 'cake-gradient text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
              {f}
            </button>
          ))}
        </div>
        <button onClick={() => setShowAdd(true)} className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-semibold flex items-center gap-1">
          ➕ Add Customer
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              {['Name', 'WhatsApp', 'Status', 'Occasions', 'Orders', 'Reminders', 'Actions'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr><td colSpan="7" className="text-center py-10 text-gray-400">Loading...</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan="7" className="text-center py-10 text-gray-400">No customers found</td></tr>
            ) : customers.map(c => (
              <tr key={c.id} className="hover:bg-orange-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-900">{c.name}</td>
                <td className="px-4 py-3 text-gray-600">{c.whatsapp_number}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.is_registered ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {c.is_registered ? '✅ Registered' : '⏳ Unregistered'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">{c.occasion_count}</td>
                <td className="px-4 py-3 text-gray-600">{c.order_count}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs ${c.reminder_consent ? 'text-green-600' : 'text-red-400'}`}>
                    {c.reminder_consent ? '✓ On' : '✗ Off'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Link to={`/admin/customers/${c.id}`} className="text-orange-500 hover:text-orange-700 text-xs font-medium">View</Link>
                    {!c.is_registered && (
                      <button onClick={(e) => handleSendLink(c.id, e)} className="text-blue-500 hover:text-blue-700 text-xs font-medium">
                        Send WhatsApp
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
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

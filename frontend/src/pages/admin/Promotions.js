import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminPromotions() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', discount_type: 'percentage', discount_value: '',
    min_order_amount: 0, code: '', valid_from: '', valid_until: '', usage_limit: '', for_reminder: false
  });

  const fetchData = async () => {
    setLoading(true);
    try { const r = await adminAPI.getPromotions(); setPromotions(r.data.promotions); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createPromotion(form);
      toast.success('Promotion created!');
      setShowAdd(false);
      setForm({ title: '', description: '', discount_type: 'percentage', discount_value: '', min_order_amount: 0, code: '', valid_from: '', valid_until: '', usage_limit: '', for_reminder: false });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleToggle = async (id, is_active) => {
    try { await adminAPI.updatePromotion(id, { is_active: !is_active }); fetchData(); }
    catch { toast.error('Failed'); }
  };

  return (
    <AdminLayout title="Promotions & Discounts">
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold font-serif">Create Promotion</h2>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 text-2xl">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input required value={form.title} onChange={e => setForm(p => ({...p, title: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea rows={2} value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
                  <select value={form.discount_type} onChange={e => setForm(p => ({...p, discount_type: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none">
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Value *</label>
                  <input required type="number" value={form.discount_value} onChange={e => setForm(p => ({...p, discount_value: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Order (₹)</label>
                  <input type="number" value={form.min_order_amount} onChange={e => setForm(p => ({...p, min_order_amount: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Promo Code</label>
                  <input value={form.code} onChange={e => setForm(p => ({...p, code: e.target.value.toUpperCase()}))} placeholder="e.g. SAVE20" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valid From *</label>
                  <input required type="date" value={form.valid_from} onChange={e => setForm(p => ({...p, valid_from: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valid Until *</label>
                  <input required type="date" value={form.valid_until} onChange={e => setForm(p => ({...p, valid_until: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
                <input type="number" value={form.usage_limit} onChange={e => setForm(p => ({...p, usage_limit: e.target.value}))} placeholder="Leave blank for unlimited" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.for_reminder} onChange={e => setForm(p => ({...p, for_reminder: e.target.checked}))} />
                Include in WhatsApp Reminders
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 cake-gradient text-white rounded-xl text-sm">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-5">
        <p className="text-gray-500 text-sm">{promotions.length} promotions</p>
        <button onClick={() => setShowAdd(true)} className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-semibold">➕ Create Promotion</button>
      </div>

      {loading ? <div className="text-center py-20 text-gray-400">Loading...</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {promotions.map(promo => (
            <div key={promo.id} className={`bg-white rounded-2xl shadow-sm p-5 ${!promo.is_active ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-gray-900">{promo.title}</h3>
                  {promo.description && <p className="text-sm text-gray-500 mt-0.5">{promo.description}</p>}
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-orange-600">
                    {promo.discount_type === 'percentage' ? `${promo.discount_value}%` : `₹${promo.discount_value}`}
                  </p>
                  <p className="text-xs text-gray-400">OFF</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs mb-3">
                {promo.code && <span className="px-2 py-1 bg-orange-50 text-orange-600 rounded-lg font-mono font-semibold">{promo.code}</span>}
                <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg">Valid till {promo.valid_until}</span>
                {promo.for_reminder === 1 && <span className="px-2 py-1 bg-purple-50 text-purple-600 rounded-lg">📱 Reminders</span>}
                <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-lg">Used: {promo.usage_count}{promo.usage_limit ? `/${promo.usage_limit}` : ''}</span>
              </div>
              <button onClick={() => handleToggle(promo.id, promo.is_active)} className={`w-full py-2 rounded-xl text-sm font-medium ${promo.is_active ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                {promo.is_active ? '⏸ Deactivate' : '▶ Activate'}
              </button>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

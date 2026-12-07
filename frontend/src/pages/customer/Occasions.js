import React, { useEffect, useState } from 'react';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

const occasionTypes = ['Birthday', 'Wedding Anniversary', 'Baby Shower', 'Graduation', 'Engagement', 'Other'];
const occasionIcons = { Birthday: '🎂', 'Wedding Anniversary': '💍', 'Baby Shower': '👶', Graduation: '🎓', Engagement: '💑', Other: '🎉' };

function AddOccasionModal({ onClose, onSaved }) {
  const [form, setForm] = useState({ occasion_type: 'Birthday', occasion_date: '', occasion_name: '', notes: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await customerAPI.addOccasion(form);
      toast.success('Occasion added!');
      onSaved();
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-bold font-serif">Add Occasion</h2>
          <button onClick={onClose} className="text-gray-400 text-2xl">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Occasion Type</label>
            <div className="grid grid-cols-3 gap-2">
              {occasionTypes.map(t => (
                <button key={t} type="button" onClick={() => setForm(p => ({...p, occasion_type: t}))}
                  className={`py-2 px-2 rounded-xl text-xs font-medium border-2 text-center ${form.occasion_type === t ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600'}`}>
                  {occasionIcons[t]} {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input type="date" required value={form.occasion_date} onChange={e => setForm(p => ({...p, occasion_date: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-400" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Label (optional)</label>
            <input type="text" value={form.occasion_name} onChange={e => setForm(p => ({...p, occasion_name: e.target.value}))} placeholder="e.g. Mom's Birthday, Our Anniversary" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
            <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({...p, notes: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 py-2.5 cake-gradient text-white rounded-xl text-sm disabled:opacity-60">
              {loading ? 'Adding...' : 'Add Occasion'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomerOccasions() {
  const [occasions, setOccasions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const fetchOccasions = async () => {
    setLoading(true);
    customerAPI.getOccasions().then(r => setOccasions(r.data.occasions)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchOccasions(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this occasion?')) return;
    try {
      await customerAPI.deleteOccasion(id);
      toast.success('Occasion removed');
      fetchOccasions();
    } catch { toast.error('Failed to remove'); }
  };

  const getDaysAway = (dateStr) => {
    const now = new Date();
    const thisYear = now.getFullYear();
    const date = new Date(dateStr);
    let next = new Date(thisYear, date.getMonth(), date.getDate());
    if (next < now) next.setFullYear(thisYear + 1);
    return Math.ceil((next - now) / (1000 * 60 * 60 * 24));
  };

  return (
    <CustomerLayout title="My Occasions">
      {showAdd && <AddOccasionModal onClose={() => setShowAdd(false)} onSaved={fetchOccasions} />}

      <div className="flex justify-between items-center mb-5">
        <p className="text-gray-500 text-sm">{occasions.length} occasions</p>
        <button onClick={() => setShowAdd(true)} className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-semibold">
          ➕ Add Occasion
        </button>
      </div>

      {loading ? <div className="text-center py-20 text-gray-400">Loading...</div>
      : occasions.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🎉</div>
          <h3 className="text-xl font-bold font-serif text-gray-900 mb-2">No occasions added</h3>
          <p className="text-gray-500 mb-6">Add your birthdays, anniversaries, and special dates to get timely reminders!</p>
          <button onClick={() => setShowAdd(true)} className="px-6 py-3 cake-gradient text-white rounded-2xl font-semibold">
            Add First Occasion
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {occasions.sort((a, b) => getDaysAway(a.occasion_date) - getDaysAway(b.occasion_date)).map(occ => {
            const daysAway = getDaysAway(occ.occasion_date);
            return (
              <div key={occ.id} className={`bg-white rounded-2xl shadow-sm p-5 border-2 ${daysAway <= 7 ? 'border-orange-300' : 'border-transparent'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 cake-gradient rounded-xl flex items-center justify-center text-2xl">
                      {occasionIcons[occ.occasion_type] || '🎉'}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{occ.occasion_type}</p>
                      {occ.occasion_name && <p className="text-sm text-gray-500">{occ.occasion_name}</p>}
                    </div>
                  </div>
                  <button onClick={() => handleDelete(occ.id)} className="text-red-400 hover:text-red-600 text-sm">✕</button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">📅 {new Date(occ.occasion_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}</p>
                    {occ.notes && <p className="text-xs text-gray-400 mt-1">{occ.notes}</p>}
                  </div>
                  <span className={`text-sm font-medium px-3 py-1 rounded-full ${daysAway <= 3 ? 'bg-red-100 text-red-700' : daysAway <= 7 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'}`}>
                    {daysAway === 0 ? '🎊 Today!' : daysAway === 1 ? '⏰ Tomorrow!' : `${daysAway} days`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {occasions.length > 0 && (
        <div className="mt-6 bg-orange-50 rounded-2xl p-4">
          <p className="text-sm text-orange-700">
            <span className="font-semibold">📱 Auto-Reminders Active:</span> We'll WhatsApp you 3 days before each occasion with special offers and easy ordering.
          </p>
        </div>
      )}
    </CustomerLayout>
  );
}

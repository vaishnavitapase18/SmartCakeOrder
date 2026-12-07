import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function AdminTemplates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    adminAPI.getTemplates().then(r => setTemplates(r.data.templates)).catch(() => toast.error('Failed to load')).finally(() => setLoading(false));
  }, []);

  const handleEdit = (t) => { setEditing(t); setEditText(t.template); };

  const handleSave = async () => {
    try {
      await adminAPI.updateTemplate(editing.id, { template: editText });
      toast.success('Template saved!');
      setTemplates(prev => prev.map(t => t.id === editing.id ? { ...t, template: editText } : t));
      setEditing(null);
    } catch { toast.error('Failed to save'); }
  };

  const typeColors = { reminder: 'bg-purple-100 text-purple-700', otp: 'bg-blue-100 text-blue-700', registration: 'bg-green-100 text-green-700', order: 'bg-orange-100 text-orange-700', response: 'bg-gray-100 text-gray-700' };

  return (
    <AdminLayout title="WhatsApp Templates">
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold font-serif">{editing.name}</h2>
              <button onClick={() => setEditing(null)} className="text-gray-400 text-2xl">&times;</button>
            </div>
            <div className="bg-orange-50 rounded-xl p-3 mb-4 text-xs text-orange-700">
              <p className="font-semibold mb-1">Available Placeholders:</p>
              <p>{'{{customer_name}}, {{occasion_type}}, {{occasion_date}}, {{last_order_details}}, {{discount_offer}}, {{otp}}, {{registration_link}}, {{order_number}}, {{total_amount}}, {{delivery_date}}, {{delivery_address}}, {{app_url}}'}</p>
            </div>
            <textarea
              value={editText}
              onChange={e => setEditText(e.target.value)}
              rows={15}
              className="flex-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none resize-none font-mono"
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => setEditing(null)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2.5 cake-gradient text-white rounded-xl text-sm font-medium">Save Template</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {loading ? <div className="text-center py-20 text-gray-400">Loading...</div>
        : templates.map(t => (
          <div key={t.id} className="bg-white rounded-2xl shadow-sm p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bold text-gray-900">{t.name}</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium mt-1 inline-block ${typeColors[t.type] || 'bg-gray-100 text-gray-600'}`}>
                  {t.type}
                </span>
              </div>
              <button onClick={() => handleEdit(t)} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm hover:bg-gray-50">
                ✏️ Edit
              </button>
            </div>
            <pre className="bg-gray-50 rounded-xl p-4 text-xs text-gray-600 whitespace-pre-wrap font-mono overflow-auto max-h-40">
              {t.template}
            </pre>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}

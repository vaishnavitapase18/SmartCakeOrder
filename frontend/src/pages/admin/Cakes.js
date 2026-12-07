import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/shared/AdminLayout';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';

function CakeModal({ cake, categories, onClose, onSaved }) {
  const [form, setForm] = useState(cake ? {
    ...cake, flavors: JSON.parse(cake.flavors || '[]').join(', '),
    sizes: JSON.parse(cake.sizes || '[]').join(', '),
    toppings: JSON.parse(cake.toppings || '[]').join(', ')
  } : {
    name: '', description: '', base_price: '', category_id: '', image_url: '',
    flavors: '', sizes: '', toppings: '', is_featured: false
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = {
      ...form,
      flavors: form.flavors.split(',').map(s => s.trim()).filter(Boolean),
      sizes: form.sizes.split(',').map(s => s.trim()).filter(Boolean),
      toppings: form.toppings.split(',').map(s => s.trim()).filter(Boolean),
    };
    try {
      if (cake) await adminAPI.updateCake(cake.id, data);
      else await adminAPI.createCake(data);
      toast.success(cake ? 'Cake updated!' : 'Cake added!');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-xl font-bold font-serif">{cake ? 'Edit Cake' : 'Add New Cake'}</h2>
          <button onClick={onClose} className="text-gray-400 text-2xl">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input required value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Base Price (₹) *</label>
              <input required type="number" value={form.base_price} onChange={e => setForm(p => ({...p, base_price: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select value={form.category_id} onChange={e => setForm(p => ({...p, category_id: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none">
              <option value="">Select category</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea rows={2} value={form.description} onChange={e => setForm(p => ({...p, description: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
            <input type="url" value={form.image_url || ''} onChange={e => setForm(p => ({...p, image_url: e.target.value}))} placeholder="https://..." className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Flavors (comma separated)</label>
            <input value={form.flavors} onChange={e => setForm(p => ({...p, flavors: e.target.value}))} placeholder="Chocolate, Vanilla, Strawberry" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sizes (comma separated)</label>
            <input value={form.sizes} onChange={e => setForm(p => ({...p, sizes: e.target.value}))} placeholder="500g, 1kg, 1.5kg, 2kg" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Toppings (comma separated)</label>
            <input value={form.toppings} onChange={e => setForm(p => ({...p, toppings: e.target.value}))} placeholder="Sprinkles, Fresh Fruits" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_featured} onChange={e => setForm(p => ({...p, is_featured: e.target.checked}))} />
            Featured on homepage
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 py-2.5 cake-gradient text-white rounded-xl text-sm disabled:opacity-60">
              {loading ? 'Saving...' : (cake ? 'Update' : 'Add Cake')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminCakes() {
  const [cakes, setCakes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | cake object

  const fetchData = async () => {
    setLoading(true);
    try {
      const [cakesRes, catRes] = await Promise.all([adminAPI.getCakes(), adminAPI.getCategories()]);
      setCakes(cakesRes.data.cakes);
      setCategories(catRes.data.categories);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleToggleAvailability = async (cake) => {
    try {
      await adminAPI.updateCake(cake.id, { is_available: !cake.is_available });
      toast.success('Updated!');
      fetchData();
    } catch { toast.error('Failed'); }
  };

  return (
    <AdminLayout title="Cake Menu">
      {modal && (
        <CakeModal
          cake={modal === 'add' ? null : modal}
          categories={categories}
          onClose={() => setModal(null)}
          onSaved={fetchData}
        />
      )}

      <div className="flex justify-between items-center mb-5">
        <p className="text-gray-500 text-sm">{cakes.length} cakes in menu</p>
        <button onClick={() => setModal('add')} className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-semibold">
          ➕ Add Cake
        </button>
      </div>

      {loading ? <div className="text-center py-20 text-gray-400">Loading...</div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cakes.map(cake => (
            <div key={cake.id} className={`bg-white rounded-2xl shadow-sm overflow-hidden ${!cake.is_available ? 'opacity-60' : ''}`}>
              <div className="h-36 bg-gradient-to-br from-orange-100 to-pink-100 flex items-center justify-center text-5xl relative">
                {cake.image_url ? <img src={cake.image_url} alt={cake.name} className="h-full w-full object-cover" /> : '🎂'}
                {cake.is_featured === 1 && <span className="absolute top-2 right-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">⭐ Featured</span>}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 text-sm">{cake.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{cake.category_name}</p>
                  </div>
                  <p className="font-bold text-orange-600 text-sm">₹{cake.base_price}</p>
                </div>
                {cake.description && <p className="text-xs text-gray-500 mt-2 line-clamp-2">{cake.description}</p>}
                <div className="mt-3 flex flex-wrap gap-1">
                  {JSON.parse(cake.flavors || '[]').slice(0, 3).map(f => (
                    <span key={f} className="px-2 py-0.5 bg-orange-50 text-orange-600 text-xs rounded-full">{f}</span>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => setModal(cake)} className="flex-1 py-1.5 border border-gray-200 text-gray-600 rounded-lg text-xs hover:bg-gray-50">Edit</button>
                  <button onClick={() => handleToggleAvailability(cake)} className={`flex-1 py-1.5 rounded-lg text-xs ${cake.is_available ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                    {cake.is_available ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}

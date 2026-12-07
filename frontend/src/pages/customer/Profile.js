import React, { useEffect, useState } from 'react';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function CustomerProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', reminder_consent: true });
  const [addrForm, setAddrForm] = useState({ label: 'Home', address_line1: '', address_line2: '', city: '', state: '', pincode: '', is_default: false });
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([customerAPI.getProfile(), customerAPI.getAddresses()])
      .then(([p, a]) => {
        setProfile(p.data.customer);
        setForm({ name: p.data.customer.name, email: p.data.customer.email || '', reminder_consent: p.data.customer.reminder_consent === 1 });
        setAddresses(a.data.addresses);
      }).finally(() => setLoading(false));
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await customerAPI.updateProfile(form);
      toast.success('Profile updated!');
    } catch { toast.error('Failed to update'); }
    finally { setSaving(false); }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await customerAPI.addAddress(addrForm);
      toast.success('Address added!');
      const a = await customerAPI.getAddresses();
      setAddresses(a.data.addresses);
      setShowAddAddr(false);
      setAddrForm({ label: 'Home', address_line1: '', address_line2: '', city: '', state: '', pincode: '', is_default: false });
    } catch { toast.error('Failed to add address'); }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Remove this address?')) return;
    try {
      await customerAPI.deleteAddress(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
      toast.success('Address removed');
    } catch { toast.error('Failed'); }
  };

  if (loading) return <CustomerLayout><div className="text-center py-20 text-gray-400">Loading...</div></CustomerLayout>;

  return (
    <CustomerLayout title="My Profile">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full cake-gradient flex items-center justify-center text-white text-2xl font-bold">
              {profile?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold font-serif text-gray-900">{profile?.name}</h2>
              <p className="text-gray-500 text-sm">📱 {profile?.whatsapp_number}</p>
              {profile?.email && <p className="text-gray-500 text-sm">📧 {profile?.email}</p>}
            </div>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input type="text" value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <div className="bg-orange-50 rounded-xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={form.reminder_consent} onChange={e => setForm(p => ({...p, reminder_consent: e.target.checked}))} className="mt-0.5 rounded text-orange-500" />
                <div>
                  <p className="text-sm font-medium text-gray-900">📱 WhatsApp Reminders</p>
                  <p className="text-xs text-gray-500">Receive annual reminders before your occasions with special offers</p>
                </div>
              </label>
            </div>
            <button type="submit" disabled={saving} className="w-full py-3 cake-gradient text-white rounded-xl font-semibold text-sm disabled:opacity-60">
              {saving ? 'Saving...' : '💾 Save Profile'}
            </button>
          </form>
        </div>

        {/* Delivery Addresses */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900 font-serif text-lg">📍 Delivery Addresses</h3>
            <button onClick={() => setShowAddAddr(!showAddAddr)} className="px-3 py-1.5 cake-gradient text-white rounded-xl text-sm font-medium">
              ➕ Add
            </button>
          </div>

          {showAddAddr && (
            <form onSubmit={handleAddAddress} className="bg-orange-50 rounded-xl p-4 mb-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Label</label>
                  <input type="text" value={addrForm.label} onChange={e => setAddrForm(p => ({...p, label: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Pincode *</label>
                  <input required type="text" value={addrForm.pincode} onChange={e => setAddrForm(p => ({...p, pincode: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Address Line 1 *</label>
                <input required type="text" value={addrForm.address_line1} onChange={e => setAddrForm(p => ({...p, address_line1: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Address Line 2</label>
                <input type="text" value={addrForm.address_line2} onChange={e => setAddrForm(p => ({...p, address_line2: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">City *</label>
                  <input required type="text" value={addrForm.city} onChange={e => setAddrForm(p => ({...p, city: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">State</label>
                  <input type="text" value={addrForm.state} onChange={e => setAddrForm(p => ({...p, state: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={addrForm.is_default} onChange={e => setAddrForm(p => ({...p, is_default: e.target.checked}))} />
                Set as default address
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAddAddr(false)} className="flex-1 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm">Cancel</button>
                <button type="submit" className="flex-1 py-2 cake-gradient text-white rounded-xl text-sm">Save Address</button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? <p className="text-gray-400 text-sm">No addresses added yet</p> : (
            <div className="space-y-3">
              {addresses.map(addr => (
                <div key={addr.id} className={`flex items-start justify-between p-3 rounded-xl ${addr.is_default ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`}>
                  <div>
                    <p className="font-medium text-sm text-gray-900">{addr.label} {addr.is_default ? '⭐' : ''}</p>
                    <p className="text-xs text-gray-500">{addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ''}</p>
                    <p className="text-xs text-gray-500">{addr.city}{addr.state ? `, ${addr.state}` : ''} — {addr.pincode}</p>
                  </div>
                  <button onClick={() => handleDeleteAddress(addr.id)} className="text-red-400 hover:text-red-600 text-sm ml-2">✕</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
}

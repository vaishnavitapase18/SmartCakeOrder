import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function CustomerCart() {
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart') || '[]'));
  const [occasions, setOccasions] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [form, setForm] = useState({ occasion_id: '', delivery_type: 'pickup', address_id: '', delivery_date: '', delivery_time: '', promo_code: '', special_instructions: '', payment_method: 'cash' });
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([customerAPI.getOccasions(), customerAPI.getAddresses(), customerAPI.getPromotions()])
      .then(([o, a, p]) => { setOccasions(o.data.occasions); setAddresses(a.data.addresses); setPromotions(p.data.promotions); });
  }, []);

  const updateQty = (cakeId, delta) => {
    const newCart = cart.map(i => i.cake_id === cakeId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i).filter(i => i.quantity > 0);
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
  };

  const removeItem = (cakeId) => {
    const newCart = cart.filter(i => i.cake_id !== cakeId);
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
  };

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const deliveryFee = form.delivery_type === 'delivery' ? 50 : 0;
  const total = subtotal - promoDiscount + deliveryFee;

  const applyPromo = async () => {
    try {
      const r = await customerAPI.validatePromo({ code: form.promo_code, order_amount: subtotal });
      setPromoDiscount(r.data.discount);
      toast.success(`Promo applied! ₹${r.data.discount} off`);
    } catch (err) { toast.error(err.response?.data?.message || 'Invalid promo code'); }
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) { toast.error('Cart is empty'); return; }
    if (form.delivery_type === 'delivery' && !form.address_id) { toast.error('Please select a delivery address'); return; }

    setLoading(true);
    try {
      const selectedAddr = addresses.find(a => a.id === parseInt(form.address_id));
      const deliveryAddress = selectedAddr ? `${selectedAddr.address_line1}, ${selectedAddr.city}, ${selectedAddr.pincode}` : null;

      const r = await customerAPI.placeOrder({
        items: cart.map(i => ({ cake_id: i.cake_id, quantity: i.quantity, customization: i.customization })),
        occasion_id: form.occasion_id || null,
        promo_code: form.promo_code || null,
        delivery_type: form.delivery_type,
        delivery_address: deliveryAddress,
        delivery_date: form.delivery_date || null,
        delivery_time: form.delivery_time || null,
        special_instructions: form.special_instructions || null,
        payment_method: form.payment_method,
      });

      localStorage.removeItem('cart');
      setCart([]);
      toast.success(`Order placed! #${r.data.orderNumber} 🎂`);
      setTimeout(() => window.location.href = `/customer/orders/${r.data.orderId}`, 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally { setLoading(false); }
  };

  if (cart.length === 0) {
    return (
      <CustomerLayout title="My Cart">
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🛒</div>
          <h3 className="text-xl font-bold font-serif text-gray-900 mb-2">Your cart is empty</h3>
          <p className="text-gray-500 mb-6">Add some delicious cakes to your cart!</p>
          <a href="/customer/cakes" className="px-6 py-3 cake-gradient text-white rounded-2xl font-semibold inline-block">
            Browse Cakes
          </a>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout title="My Cart">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-bold text-gray-900 font-serif text-lg mb-4">Cart Items ({cart.length})</h2>
            {cart.map(item => (
              <div key={item.cake_id} className="flex items-center gap-4 py-4 border-b border-gray-100 last:border-0">
                <div className="w-16 h-16 bg-orange-100 rounded-xl flex items-center justify-center text-3xl flex-shrink-0">🎂</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{item.name}</p>
                  {item.customization && (
                    <p className="text-xs text-gray-400">{[item.customization.flavor, item.customization.size, ...(item.customization.toppings || [])].filter(Boolean).join(' · ')}</p>
                  )}
                  {item.customization?.message && <p className="text-xs text-orange-500">"{item.customization.message}"</p>}
                  <p className="text-sm font-semibold text-orange-600">₹{item.price}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateQty(item.cake_id, -1)} className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200">−</button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button onClick={() => updateQty(item.cake_id, 1)} className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200">+</button>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">₹{item.price * item.quantity}</p>
                  <button onClick={() => removeItem(item.cake_id)} className="text-xs text-red-400 hover:text-red-600">Remove</button>
                </div>
              </div>
            ))}
          </div>

          {/* Order Options */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-bold text-gray-900 font-serif text-lg mb-4">Order Details</h2>
            <div className="space-y-4">
              {occasions.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Link to Occasion (optional)</label>
                  <select value={form.occasion_id} onChange={e => setForm(p => ({...p, occasion_id: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none">
                    <option value="">No occasion</option>
                    {occasions.map(o => <option key={o.id} value={o.id}>{o.occasion_type} — {new Date(o.occasion_date).toLocaleDateString('en-IN')}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Type</label>
                <div className="flex gap-3">
                  {['pickup', 'delivery'].map(type => (
                    <button key={type} type="button" onClick={() => setForm(p => ({...p, delivery_type: type}))}
                      className={`flex-1 py-2 rounded-xl text-sm font-medium border-2 ${form.delivery_type === type ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600'}`}>
                      {type === 'pickup' ? '🏪 Pickup' : '🚚 Delivery (+₹50)'}
                    </button>
                  ))}
                </div>
              </div>
              {form.delivery_type === 'delivery' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address *</label>
                  <select value={form.address_id} onChange={e => setForm(p => ({...p, address_id: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none">
                    <option value="">Select address</option>
                    {addresses.map(a => <option key={a.id} value={a.id}>{a.label}: {a.address_line1}, {a.city}</option>)}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Date</label>
                  <input type="date" value={form.delivery_date} min={new Date().toISOString().split('T')[0]} onChange={e => setForm(p => ({...p, delivery_date: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Time Slot</label>
                  <select value={form.delivery_time} onChange={e => setForm(p => ({...p, delivery_time: e.target.value}))} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none">
                    <option value="">Anytime</option>
                    <option>9 AM – 12 PM</option>
                    <option>12 PM – 3 PM</option>
                    <option>3 PM – 6 PM</option>
                    <option>6 PM – 9 PM</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Special Instructions</label>
                <textarea rows={2} value={form.special_instructions} onChange={e => setForm(p => ({...p, special_instructions: e.target.value}))} placeholder="Any special requests..." className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none resize-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-4">
          {/* Promo */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3">🎁 Promo Code</h3>
            <div className="flex gap-2">
              <input type="text" value={form.promo_code} onChange={e => setForm(p => ({...p, promo_code: e.target.value.toUpperCase()}))} placeholder="Enter code" className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none" />
              <button onClick={applyPromo} className="px-3 py-2 cake-gradient text-white rounded-xl text-sm font-medium">Apply</button>
            </div>
            {promotions.map(p => (
              <button key={p.id} onClick={() => { setForm(prev => ({...prev, promo_code: p.code})); }} className="mt-2 text-xs text-orange-500 hover:underline w-full text-left">
                Use {p.code}: {p.discount_type === 'percentage' ? `${p.discount_value}%` : `₹${p.discount_value}`} OFF
              </button>
            ))}
          </div>

          {/* Payment Method */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3">💳 Payment</h3>
            {['cash', 'upi', 'card', 'net_banking'].map(m => (
              <button key={m} type="button" onClick={() => setForm(p => ({...p, payment_method: m}))}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm mb-2 border-2 ${form.payment_method === m ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-gray-100 text-gray-600'}`}>
                {m === 'cash' ? '💵 Cash on Delivery' : m === 'upi' ? '📱 UPI' : m === 'card' ? '💳 Credit/Debit Card' : '🏦 Net Banking'}
              </button>
            ))}
          </div>

          {/* Summary */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h3 className="font-bold text-gray-900 mb-3 font-serif">Order Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-500"><span>Subtotal</span><span>₹{subtotal}</span></div>
              {promoDiscount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{promoDiscount}</span></div>}
              <div className="flex justify-between text-gray-500"><span>Delivery</span><span>{deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}</span></div>
              <div className="flex justify-between font-bold text-gray-900 text-lg border-t pt-2"><span>Total</span><span>₹{total}</span></div>
            </div>
            <button onClick={handlePlaceOrder} disabled={loading} className="mt-4 w-full py-4 cake-gradient text-white rounded-2xl font-bold text-base hover:opacity-90 disabled:opacity-60 transition-all">
              {loading ? '🔄 Placing Order...' : `🎂 Place Order · ₹${total}`}
            </button>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}

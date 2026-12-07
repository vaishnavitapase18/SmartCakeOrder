import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function CustomerCakeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cake, setCake] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [customization, setCustomization] = useState({ flavor: '', size: '', toppings: [], message: '' });

  useEffect(() => {
    customerAPI.getCake(id).then(r => {
      setCake(r.data.cake);
      const flavors = JSON.parse(r.data.cake.flavors || '[]');
      const sizes = JSON.parse(r.data.cake.sizes || '[]');
      setCustomization(p => ({ ...p, flavor: flavors[0] || '', size: sizes[0] || '' }));
    }).catch(() => toast.error('Cake not found')).finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const item = { cake_id: cake.id, name: cake.name, price: cake.base_price, quantity, customization };
    const existing = cart.findIndex(i => i.cake_id === cake.id);
    if (existing >= 0) cart[existing].quantity += quantity;
    else cart.push(item);
    localStorage.setItem('cart', JSON.stringify(cart));
    toast.success('Added to cart!');
    navigate('/customer/cart');
  };

  if (loading) return <CustomerLayout><div className="text-center py-20 text-gray-400">Loading... 🎂</div></CustomerLayout>;
  if (!cake) return <CustomerLayout><div className="text-center py-20 text-gray-400">Cake not found</div></CustomerLayout>;

  const flavors = JSON.parse(cake.flavors || '[]');
  const sizes = JSON.parse(cake.sizes || '[]');
  const toppings = JSON.parse(cake.toppings || '[]');

  const toggleTopping = (t) => {
    setCustomization(p => ({
      ...p,
      toppings: p.toppings.includes(t) ? p.toppings.filter(x => x !== t) : [...p.toppings, t]
    }));
  };

  return (
    <CustomerLayout>
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate(-1)} className="mb-4 text-orange-500 text-sm hover:underline flex items-center gap-1">
          ← Back
        </button>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Image */}
          <div className="bg-gradient-to-br from-orange-100 to-pink-100 rounded-3xl flex items-center justify-center h-80 md:h-full">
            {cake.image_url ? <img src={cake.image_url} alt={cake.name} className="w-full h-full object-cover rounded-3xl" /> : <span className="text-9xl">🎂</span>}
          </div>

          {/* Details */}
          <div>
            <span className="text-sm text-orange-500 font-medium">{cake.category_name}</span>
            <h1 className="text-3xl font-bold font-serif text-gray-900 mt-1 mb-2">{cake.name}</h1>
            {cake.description && <p className="text-gray-500 mb-4">{cake.description}</p>}
            <p className="text-3xl font-bold text-orange-600 mb-6">₹{cake.base_price}</p>

            {/* Flavors */}
            {flavors.length > 0 && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Flavor</label>
                <div className="flex flex-wrap gap-2">
                  {flavors.map(f => (
                    <button key={f} onClick={() => setCustomization(p => ({...p, flavor: f}))}
                      className={`px-3 py-1.5 rounded-xl text-sm border-2 transition-colors ${customization.flavor === f ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-orange-300'}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {sizes.length > 0 && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Size</label>
                <div className="flex flex-wrap gap-2">
                  {sizes.map(s => (
                    <button key={s} onClick={() => setCustomization(p => ({...p, size: s}))}
                      className={`px-3 py-1.5 rounded-xl text-sm border-2 transition-colors ${customization.size === s ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-orange-300'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Toppings */}
            {toppings.length > 0 && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Toppings (optional)</label>
                <div className="flex flex-wrap gap-2">
                  {toppings.map(t => (
                    <button key={t} onClick={() => toggleTopping(t)}
                      className={`px-3 py-1.5 rounded-xl text-sm border-2 transition-colors ${customization.toppings.includes(t) ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-gray-200 text-gray-600 hover:border-orange-300'}`}>
                      {customization.toppings.includes(t) ? '✓ ' : ''}{t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Message */}
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Cake Message (optional)</label>
              <input type="text" value={customization.message} onChange={e => setCustomization(p => ({...p, message: e.target.value}))} placeholder="e.g. Happy Birthday Sarah!" maxLength={50}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-400" />
            </div>

            {/* Quantity */}
            <div className="flex items-center gap-4 mb-5">
              <label className="text-sm font-semibold text-gray-700">Quantity</label>
              <div className="flex items-center gap-3 bg-gray-100 rounded-xl p-1">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-8 h-8 rounded-lg bg-white flex items-center justify-center font-bold text-gray-600 hover:bg-gray-50">−</button>
                <span className="w-8 text-center font-semibold">{quantity}</span>
                <button onClick={() => setQuantity(q => q + 1)} className="w-8 h-8 rounded-lg bg-white flex items-center justify-center font-bold text-gray-600 hover:bg-gray-50">+</button>
              </div>
              <span className="font-bold text-gray-900">₹{(cake.base_price * quantity).toLocaleString()}</span>
            </div>

            <button onClick={handleAddToCart} className="w-full py-4 cake-gradient text-white rounded-2xl font-semibold text-lg hover:opacity-90 transition-all">
              🛒 Add to Cart
            </button>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}

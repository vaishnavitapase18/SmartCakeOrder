import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function CustomerCakes() {
  const [cakes, setCakes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart') || '[]'));

  const navigate = useNavigate();

  const fetchCakes = async () => {
    setLoading(true);
    try {
      const r = await customerAPI.getCakes({ search: search || undefined, category: categoryFilter || undefined });
      setCakes(r.data.cakes);
    } catch { toast.error('Failed to load cakes'); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    customerAPI.getCategories().then(r => setCategories(r.data.categories));
    fetchCakes();
  }, [categoryFilter]);

  const handleSearch = (e) => { e.preventDefault(); fetchCakes(); };

  const addToCart = (cake) => {
    const existing = cart.find(i => i.cake_id === cake.id);
    let newCart;
    if (existing) {
      newCart = cart.map(i => i.cake_id === cake.id ? { ...i, quantity: i.quantity + 1 } : i);
    } else {
      newCart = [...cart, { cake_id: cake.id, name: cake.name, price: cake.base_price, quantity: 1, customization: {} }];
    }
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
    toast.success(`${cake.name} added to cart!`);
  };

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <CustomerLayout title="Browse Cakes">
      {/* Cart Quick Access */}
      {cartCount > 0 && (
        <div className="fixed bottom-6 right-6 z-40">
          <button onClick={() => navigate('/customer/cart')} className="cake-gradient text-white rounded-2xl px-6 py-3 shadow-lg flex items-center gap-2 font-semibold hover:opacity-90 transition-all">
            🛒 Cart ({cartCount}) · ₹{cart.reduce((s, i) => s + i.price * i.quantity, 0)}
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <form onSubmit={handleSearch} className="flex gap-2 flex-1">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search cakes..." className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-400 outline-none bg-white" />
          <button type="submit" className="px-4 py-2.5 cake-gradient text-white rounded-xl text-sm font-medium">Search</button>
        </form>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none bg-white">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button onClick={() => setCategoryFilter('')} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${!categoryFilter ? 'cake-gradient text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
          All 🎂
        </button>
        {categories.map(c => (
          <button key={c.id} onClick={() => setCategoryFilter(c.id.toString())} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${categoryFilter === c.id.toString() ? 'cake-gradient text-white' : 'bg-white border border-gray-200 text-gray-600'}`}>
            {c.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-400">Loading delicious cakes... 🎂</div>
      ) : cakes.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-3">🔍</div>
          <p>No cakes found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {cakes.map(cake => (
            <div key={cake.id} className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <Link to={`/customer/cakes/${cake.id}`}>
                <div className="h-44 bg-gradient-to-br from-orange-100 to-pink-100 flex items-center justify-center relative overflow-hidden">
                  {cake.image_url ? (
                    <img src={cake.image_url} alt={cake.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-7xl">🎂</span>
                  )}
                  {cake.is_featured === 1 && (
                    <span className="absolute top-3 left-3 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">⭐ Featured</span>
                  )}
                </div>
              </Link>
              <div className="p-4">
                <Link to={`/customer/cakes/${cake.id}`}>
                  <h3 className="font-semibold text-gray-900 hover:text-orange-600 transition-colors">{cake.name}</h3>
                </Link>
                <p className="text-xs text-orange-500 mt-0.5">{cake.category_name}</p>
                {cake.description && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{cake.description}</p>}

                {/* Flavors */}
                {JSON.parse(cake.flavors || '[]').length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {JSON.parse(cake.flavors).slice(0, 3).map(f => (
                      <span key={f} className="px-2 py-0.5 bg-orange-50 text-orange-600 text-xs rounded-full">{f}</span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between mt-4">
                  <div>
                    <span className="text-xs text-gray-400">Starting from</span>
                    <p className="text-lg font-bold text-gray-900">₹{cake.base_price}</p>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/customer/cakes/${cake.id}`} className="px-3 py-2 border border-orange-200 text-orange-600 rounded-xl text-xs font-medium hover:bg-orange-50">
                      Customize
                    </Link>
                    <button onClick={() => addToCart(cake)} className="px-3 py-2 cake-gradient text-white rounded-xl text-xs font-medium hover:opacity-90">
                      Add 🛒
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}

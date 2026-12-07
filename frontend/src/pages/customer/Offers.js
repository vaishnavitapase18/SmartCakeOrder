import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomerLayout from '../../components/shared/CustomerLayout';
import { customerAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function CustomerOffers() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerAPI.getPromotions().then(r => setPromotions(r.data.promotions)).catch(() => toast.error('Failed to load')).finally(() => setLoading(false));
  }, []);

  const copyCode = (code) => {
    navigator.clipboard.writeText(code).then(() => toast.success(`Copied: ${code}`));
  };

  return (
    <CustomerLayout title="Special Offers">
      {loading ? <div className="text-center py-20 text-gray-400">Loading... 🎁</div>
      : promotions.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🎁</div>
          <h3 className="text-xl font-bold font-serif text-gray-900 mb-2">No active offers right now</h3>
          <p className="text-gray-500">Check back soon for exclusive deals!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {promotions.map(promo => (
            <div key={promo.id} className="bg-white rounded-2xl shadow-sm overflow-hidden">
              {/* Header */}
              <div className="cake-gradient p-5 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-xs font-medium uppercase tracking-wide">Special Offer</p>
                    <h3 className="text-xl font-bold font-serif">{promo.title}</h3>
                  </div>
                  <div className="text-center">
                    <p className="text-4xl font-black">
                      {promo.discount_type === 'percentage' ? `${promo.discount_value}%` : `₹${promo.discount_value}`}
                    </p>
                    <p className="text-xs text-orange-100">OFF</p>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="p-5">
                {promo.description && <p className="text-sm text-gray-600 mb-3">{promo.description}</p>}

                <div className="space-y-2 text-xs text-gray-500 mb-4">
                  {promo.min_order_amount > 0 && (
                    <p>• Minimum order: ₹{promo.min_order_amount}</p>
                  )}
                  <p>• Valid until: <span className="font-medium text-gray-700">{promo.valid_until}</span></p>
                </div>

                {promo.code && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-orange-50 border-2 border-dashed border-orange-300 rounded-xl px-4 py-2 text-center">
                      <p className="text-xs text-gray-500 mb-0.5">Promo Code</p>
                      <p className="font-mono font-bold text-orange-600 text-lg">{promo.code}</p>
                    </div>
                    <button onClick={() => copyCode(promo.code)} className="p-3 bg-orange-100 rounded-xl text-orange-600 hover:bg-orange-200 transition-colors" title="Copy code">
                      📋
                    </button>
                  </div>
                )}

                <Link to="/customer/cakes" className="mt-4 block w-full py-3 cake-gradient text-white rounded-xl text-sm font-semibold text-center hover:opacity-90 transition-all">
                  🛍️ Shop Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </CustomerLayout>
  );
}

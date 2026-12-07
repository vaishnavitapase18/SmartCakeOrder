import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { publicAPI } from '../utils/api';
import toast from 'react-hot-toast';

export default function ReminderResponse() {
  const [searchParams] = useSearchParams();
  const customerId = searchParams.get('customerId');
  const action = searchParams.get('action');
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');

  const handleResponse = async (selectedAction) => {
    setLoading(true);
    try {
      const res = await publicAPI.reminderResponse({ customerId, action: selectedAction });
      setDone(true);
      if (selectedAction === 'not_now') {
        setMessage("Thank you! We'll remind you again next year. 😊");
      } else {
        // order_now
        if (res.data.is_registered) {
          toast.success('Redirecting to your account...');
          setTimeout(() => navigate('/customer/login'), 1500);
        } else {
          toast.success('Let\'s set up your account!');
          setTimeout(() => navigate(`/customer/register?phone=${res.data.customerId}`), 1500);
        }
      }
    } catch (err) {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (action === 'order' && customerId) {
      handleResponse('order_now');
    }
  }, []);

  if (done && message) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50 p-4">
        <div className="bg-white rounded-3xl shadow-xl max-w-sm w-full p-8 text-center">
          <div className="text-6xl mb-4">😊</div>
          <h2 className="text-xl font-bold font-serif text-gray-900 mb-2">Thank You!</h2>
          <p className="text-gray-600">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50 p-4">
      <div className="bg-white rounded-3xl shadow-xl max-w-sm w-full p-8 text-center">
        <div className="text-6xl mb-4">🎂</div>
        <h2 className="text-2xl font-bold font-serif text-gray-900 mb-2">Your Special Day is Near!</h2>
        <p className="text-gray-600 mb-8">Would you like to order a cake for your occasion?</p>

        <div className="space-y-3">
          <button onClick={() => handleResponse('order_now')} disabled={loading}
            className="w-full py-4 text-white rounded-2xl font-semibold text-lg cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
            🛒 Order Now
          </button>
          <button onClick={() => handleResponse('not_now')} disabled={loading}
            className="w-full py-4 bg-gray-100 text-gray-700 rounded-2xl font-semibold text-lg hover:bg-gray-200 disabled:opacity-60 transition-all">
            ⏰ Not Now
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function CustomerLogin() {
  const [tab, setTab] = useState('password'); // 'password' | 'otp'
  const [form, setForm] = useState({ whatsapp_number: '', password: '' });
  const [otpStep, setOtpStep] = useState(1); // 1=enter number, 2=enter otp
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginCustomer } = useAuth();
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();
  const { authAPI } = require('../utils/api');

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginCustomer(form.whatsapp_number, form.password);
      toast.success('Welcome back! 🎂');
      navigate('/customer/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { authAPI } = await import('../utils/api');
      const res = await authAPI.requestOTP({ whatsapp_number: form.whatsapp_number });
      toast.success('OTP sent to your WhatsApp!');
      if (res.data.dev_otp) {
        toast(`Dev OTP: ${res.data.dev_otp}`, { icon: '🔑', duration: 15000 });
      }
      setOtpStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { authAPI } = await import('../utils/api');
      const res = await authAPI.verifyOTP({ whatsapp_number: form.whatsapp_number, otp });
      if (res.data.isRegistered) {
        toast.success('OTP verified! Logging in...');
        // For OTP login, we need password - redirect to password login
        setTab('password');
        toast('Please enter your password to complete login', { icon: '🔐' });
      } else {
        toast.success('OTP verified! Please complete registration.');
        navigate(`/customer/register?phone=${form.whatsapp_number}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-pink-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 animate-fadeIn">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🎂</div>
          <h1 className="text-2xl font-bold font-serif text-gray-900">Customer Login</h1>
          <p className="text-gray-500 text-sm mt-1">Sweet Dreams Cake Shop</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-gray-100 rounded-xl mb-6">
          <button onClick={() => setTab('password')} className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${tab === 'password' ? 'bg-white shadow text-orange-600' : 'text-gray-500'}`}>
            🔐 Password
          </button>
          <button onClick={() => setTab('otp')} className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${tab === 'otp' ? 'bg-white shadow text-orange-600' : 'text-gray-500'}`}>
            📱 OTP Login
          </button>
        </div>

        {tab === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
              <input
                type="tel" required
                value={form.whatsapp_number}
                onChange={e => setForm(p => ({...p, whatsapp_number: e.target.value}))}
                placeholder="e.g. 9876543210"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password" required
                value={form.password}
                onChange={e => setForm(p => ({...p, password: e.target.value}))}
                placeholder="••••••••"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all"
              />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
              {loading ? '🔄 Signing in...' : '🎂 Login'}
            </button>
          </form>
        ) : (
          <div>
            {otpStep === 1 ? (
              <form onSubmit={handleRequestOTP} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
                  <input
                    type="tel" required
                    value={form.whatsapp_number}
                    onChange={e => setForm(p => ({...p, whatsapp_number: e.target.value}))}
                    placeholder="e.g. 9876543210"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all"
                  />
                </div>
                <button type="submit" disabled={loading} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
                  {loading ? '📱 Sending...' : '📱 Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <div className="text-center p-4 bg-green-50 rounded-xl text-sm text-green-700">
                  OTP sent to <strong>{form.whatsapp_number}</strong>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Enter OTP</label>
                  <input
                    type="text" required maxLength="6"
                    value={otp}
                    onChange={e => setOtp(e.target.value)}
                    placeholder="6-digit OTP"
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all text-center text-2xl tracking-widest"
                  />
                </div>
                <button type="submit" disabled={loading} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
                  {loading ? '🔄 Verifying...' : '✅ Verify OTP'}
                </button>
                <button type="button" onClick={() => setOtpStep(1)} className="w-full py-2 text-orange-500 text-sm hover:underline">
                  ← Change Number
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-gray-500">
            New customer? <Link to="/customer/register" className="text-orange-500 font-medium hover:underline">Create Account</Link>
          </p>
          <p className="text-sm text-gray-500">
            <Link to="/" className="text-gray-400 hover:text-gray-600">← Back to Home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

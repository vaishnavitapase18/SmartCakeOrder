import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';

export default function CustomerRegister() {
  const [searchParams] = useSearchParams();
  const prefilledPhone = searchParams.get('phone') || '';

  const [step, setStep] = useState(prefilledPhone ? 2 : 1); // 1=phone, 2=otp, 3=details
  const [phone, setPhone] = useState(prefilledPhone);
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.requestOTP({ whatsapp_number: phone });
      toast.success('OTP sent to your WhatsApp!');
      if (res.data.dev_otp) {
        toast(`Dev OTP: ${res.data.dev_otp}`, { icon: '🔑', duration: 15000 });
      }
      setStep(2);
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
      const res = await authAPI.verifyOTP({ whatsapp_number: phone, otp });
      if (res.data.isRegistered) {
        toast.error('Account already exists! Please login.');
        navigate('/customer/login');
        return;
      }
      toast.success('Phone verified! Complete your profile.');
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await registerCustomer({ whatsapp_number: phone, name: form.name, email: form.email, password: form.password });
      toast.success('Account created successfully! 🎂');
      navigate('/customer/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = ['Phone', 'Verify', 'Details'];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-pink-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 animate-fadeIn">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🎂</div>
          <h1 className="text-2xl font-bold font-serif text-gray-900">Create Account</h1>
          <p className="text-gray-500 text-sm mt-1">Sweet Dreams Cake Shop</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {stepLabels.map((label, i) => (
            <React.Fragment key={label}>
              <div className={`flex items-center gap-1.5 ${i + 1 <= step ? 'text-orange-600' : 'text-gray-300'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i + 1 <= step ? 'cake-gradient text-white' : 'bg-gray-100 text-gray-400'}`}>
                  {i + 1 < step ? '✓' : i + 1}
                </div>
                <span className="text-xs font-medium hidden sm:block">{label}</span>
              </div>
              {i < 2 && <div className={`flex-1 h-0.5 ${i + 1 < step ? 'bg-orange-400' : 'bg-gray-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={handleSendOTP} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">WhatsApp Number</label>
              <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 9876543210"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all" />
              <p className="text-xs text-gray-400 mt-1">We'll send an OTP to verify your number</p>
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
              {loading ? '📱 Sending...' : '📱 Send OTP'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOTP} className="space-y-5">
            <div className="p-4 bg-green-50 rounded-xl text-sm text-green-700 text-center">
              OTP sent to <strong>{phone}</strong>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Enter OTP</label>
              <input type="text" required maxLength="6" value={otp} onChange={e => setOtp(e.target.value)} placeholder="6-digit OTP"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all text-center text-2xl tracking-widest" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
              {loading ? '🔄 Verifying...' : '✅ Verify OTP'}
            </button>
            <button type="button" onClick={() => setStep(1)} className="w-full py-2 text-orange-500 text-sm hover:underline">← Change Number</button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input type="text" required value={form.name} onChange={e => setForm(p => ({...p, name: e.target.value}))} placeholder="Your full name"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email (optional)</label>
              <input type="email" value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} placeholder="your@email.com"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
              <input type="password" required value={form.password} onChange={e => setForm(p => ({...p, password: e.target.value}))} placeholder="Min. 6 characters"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password *</label>
              <input type="password" required value={form.confirmPassword} onChange={e => setForm(p => ({...p, confirmPassword: e.target.value}))} placeholder="Repeat password"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60 transition-all">
              {loading ? '🔄 Creating...' : '🎂 Create Account'}
            </button>
          </form>
        )}

        <p className="text-center mt-6 text-sm text-gray-500">
          Already have an account? <Link to="/customer/login" className="text-orange-500 font-medium hover:underline">Login</Link>
        </p>
      </div>
    </div>
  );
}

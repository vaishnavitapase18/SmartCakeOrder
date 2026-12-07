import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { publicAPI, authAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function RegisterWithToken() {
  const { token } = useParams();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(1); // 1=verify otp, 2=set password
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState({ name: '', password: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const validate = async () => {
      try {
        const res = await publicAPI.validateToken(token);
        setCustomer(res.data.customer);
        if (res.data.customer.is_registered) {
          toast('Account already exists! Please login.');
          navigate('/customer/login');
          return;
        }
        // Auto-send OTP
        const otpRes = await authAPI.requestOTP({ whatsapp_number: res.data.customer.whatsapp_number });
        if (otpRes.data.dev_otp) {
          toast(`Dev OTP: ${otpRes.data.dev_otp}`, { icon: '🔑', duration: 15000 });
        }
        toast.success('OTP sent to your WhatsApp!');
      } catch (err) {
        toast.error('Invalid or expired registration link');
        navigate('/customer/login');
      } finally {
        setLoading(false);
      }
    };
    validate();
  }, [token]);

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authAPI.verifyOTP({ whatsapp_number: customer.whatsapp_number, otp });
      toast.success('Phone verified!');
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    setSubmitting(true);
    try {
      await registerCustomer({ whatsapp_number: customer.whatsapp_number, name: form.name || customer.name, email: customer.email, password: form.password });
      toast.success('Registration complete! Welcome 🎂');
      navigate('/customer/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-orange-50">
        <div className="text-center">
          <div className="text-6xl mb-4">🎂</div>
          <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-500 mt-3">Validating your registration link...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-pink-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 animate-fadeIn">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🎉</div>
          <h1 className="text-2xl font-bold font-serif text-gray-900">Complete Registration</h1>
          <p className="text-gray-500 text-sm mt-1">Welcome, {customer?.name}!</p>
        </div>

        {customer && (
          <div className="bg-orange-50 rounded-xl p-4 mb-6 text-sm">
            <p className="text-gray-600">📱 <strong>{customer.whatsapp_number}</strong></p>
            {customer.email && <p className="text-gray-600">📧 {customer.email}</p>}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleVerifyOTP} className="space-y-5">
            <p className="text-sm text-gray-600 text-center">We've sent an OTP to verify your WhatsApp number</p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Enter OTP</label>
              <input type="text" required maxLength="6" value={otp} onChange={e => setOtp(e.target.value)} placeholder="6-digit OTP"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none text-center text-2xl tracking-widest" />
            </div>
            <button type="submit" disabled={submitting} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60">
              {submitting ? '🔄 Verifying...' : '✅ Verify OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input type="text" value={form.name || customer?.name} onChange={e => setForm(p => ({...p, name: e.target.value}))}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Set Password</label>
              <input type="password" required value={form.password} onChange={e => setForm(p => ({...p, password: e.target.value}))} placeholder="Min. 6 characters"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
              <input type="password" required value={form.confirmPassword} onChange={e => setForm(p => ({...p, confirmPassword: e.target.value}))} placeholder="Repeat password"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none" />
            </div>
            <button type="submit" disabled={submitting} className="w-full py-3 text-white rounded-xl font-semibold cake-gradient hover:opacity-90 disabled:opacity-60">
              {submitting ? '🔄 Creating...' : '🎂 Complete Registration'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

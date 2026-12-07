import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AdminLogin() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await loginAdmin(form.email, form.password);
      toast.success('Welcome back, Admin! 👋');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 animate-fadeIn">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🎂</div>
          <h1 className="text-2xl font-bold font-serif text-gray-900">Admin Portal</h1>
          <p className="text-gray-500 text-sm mt-1">Sweet Dreams Cake Shop</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input
              type="email" required
              value={form.email}
              onChange={e => setForm(p => ({...p, email: e.target.value}))}
              placeholder="admin@cakeshop.com"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-transparent outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password" required
              value={form.password}
              onChange={e => setForm(p => ({...p, password: e.target.value}))}
              placeholder="••••••••"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-transparent outline-none transition-all"
            />
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full py-3 text-white rounded-xl font-semibold text-sm transition-all duration-300 hover:opacity-90 disabled:opacity-60 cake-gradient"
          >
            {loading ? '🔄 Signing in...' : '🔐 Sign In'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-orange-50 rounded-xl text-xs text-center text-gray-600">
          <p className="font-semibold mb-1">Demo Credentials</p>
          <p>admin@cakeshop.com / admin123</p>
        </div>

        <p className="text-center mt-4 text-sm text-gray-500">
          <Link to="/" className="text-orange-500 hover:text-orange-700">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}

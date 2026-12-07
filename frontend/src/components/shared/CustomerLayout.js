import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const navItems = [
  { path: '/customer/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/customer/cakes', icon: '🎂', label: 'Browse Cakes' },
  { path: '/customer/occasions', icon: '🎉', label: 'My Occasions' },
  { path: '/customer/offers', icon: '🎁', label: 'Special Offers' },
  { path: '/customer/orders', icon: '📦', label: 'My Orders' },
  { path: '/customer/profile', icon: '👤', label: 'My Profile' },
];

export default function CustomerLayout({ children, title }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('See you next time! 🎂');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-orange-50">
      {/* Top Nav */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/customer/dashboard" className="flex items-center gap-2">
              <span className="text-2xl">🎂</span>
              <span className="font-bold text-orange-600 font-serif text-lg hidden sm:block">Sweet Dreams</span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? 'bg-orange-50 text-orange-600'
                      : 'text-gray-600 hover:text-orange-600 hover:bg-orange-50'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>

            {/* Right Side */}
            <div className="flex items-center gap-3">
              <Link to="/customer/cart" className="relative p-2 text-gray-600 hover:text-orange-600">
                <span className="text-xl">🛒</span>
              </Link>
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-8 h-8 rounded-full cake-gradient flex items-center justify-center text-white text-sm font-bold">
                  {user?.name?.[0]?.toUpperCase()}
                </div>
                <span className="text-sm font-medium text-gray-700">{user?.name?.split(' ')[0]}</span>
              </div>
              <button onClick={handleLogout} className="hidden sm:flex items-center gap-1 text-sm text-red-500 hover:text-red-700 px-3 py-1 rounded-lg hover:bg-red-50 transition-colors">
                <span>🚪</span> Logout
              </button>
              {/* Mobile menu button */}
              <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2 text-gray-500">
                <span className="text-xl">{menuOpen ? '✕' : '☰'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Nav */}
        {menuOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-1">
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${
                  location.pathname === item.path ? 'bg-orange-50 text-orange-600' : 'text-gray-600'
                }`}
              >
                <span>{item.icon}</span> {item.label}
              </Link>
            ))}
            <button onClick={handleLogout} className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-red-500 font-medium">
              <span>🚪</span> Logout
            </button>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {title && <h1 className="text-2xl font-bold text-gray-900 font-serif mb-6">{title}</h1>}
        {children}
      </main>
    </div>
  );
}

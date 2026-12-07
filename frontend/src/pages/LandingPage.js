import React from 'react';
import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-pink-50 to-red-50">
      {/* Hero */}
      <div className="max-w-6xl mx-auto px-4 pt-16 pb-20 text-center">
        <div className="text-8xl mb-6 animate-bounce">🎂</div>
        <h1 className="text-5xl md:text-6xl font-bold font-serif text-gray-900 mb-4">
          Sweet Dreams
          <span className="block text-transparent bg-clip-text" style={{backgroundImage: 'linear-gradient(135deg, #f97316, #ef4444, #ec4899)'}}>
            Cake Shop
          </span>
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10">
          Never miss your special occasion! We'll remind you, help you customize the perfect cake, and deliver happiness to your door.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/customer/login"
            className="px-8 py-4 text-white rounded-2xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            style={{background: 'linear-gradient(135deg, #f97316, #ef4444)'}}
          >
            🛍️ Order Your Cake
          </Link>
          <Link
            to="/admin/login"
            className="px-8 py-4 bg-white text-gray-700 rounded-2xl font-semibold text-lg shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
          >
            👨‍💼 Admin Login
          </Link>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: '📱', title: 'WhatsApp Reminders', desc: 'Get annual reminders for all your special occasions automatically via WhatsApp.' },
            { icon: '🎨', title: 'Custom Cakes', desc: 'Design your dream cake with custom flavors, sizes, and decorations.' },
            { icon: '🚚', title: 'Home Delivery', desc: 'Fresh cakes delivered to your doorstep. Track your order in real-time.' },
          ].map(f => (
            <div key={f.title} className="bg-white rounded-2xl p-6 shadow-md text-center hover:shadow-lg transition-shadow">
              <div className="text-4xl mb-3">{f.icon}</div>
              <h3 className="font-bold text-gray-900 text-lg mb-2 font-serif">{f.title}</h3>
              <p className="text-gray-500 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <footer className="text-center py-6 text-gray-400 text-sm">
        © 2024 Sweet Dreams Cake Shop · Made with ❤️ & 🎂
      </footer>
    </div>
  );
}

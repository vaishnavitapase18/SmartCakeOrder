require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initializeDatabase, seedInitialData } = require('./models/database');
const { startReminderScheduler } = require('./services/reminderScheduler');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const customerRoutes = require('./routes/customer');
const publicRoutes = require('./routes/public');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── SECURITY MIDDLEWARE ──────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.APP_URL || 'http://localhost:3000',
  credentials: true,
}));

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── ROUTES ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', apiLimiter, adminRoutes);
app.use('/api/customer', apiLimiter, customerRoutes);
app.use('/api/public', publicRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ─── STARTUP ──────────────────────────────────────────────────────────────────
(async () => {
  await initializeDatabase();
  await seedInitialData();
  startReminderScheduler();

  app.listen(PORT, () => {
    console.log(`\n🎂 Smart Cake Order Reminder System`);
    console.log(`🚀 Backend running on http://localhost:${PORT}`);
    console.log(`📊 Admin login: admin@cakeshop.com / admin123`);
    console.log(`📱 WhatsApp: ${process.env.WHATSAPP_PHONE_NUMBER_ID === 'your_phone_number_id' ? 'MOCK mode (configure .env for real API)' : 'CONFIGURED'}`);
  });
})();

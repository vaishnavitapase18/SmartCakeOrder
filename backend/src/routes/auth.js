const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../models/database');
const { sendOTP, generateOTP, sendRegistrationLink } = require('../services/whatsappService');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ── ADMIN LOGIN ───────────────────────────────────────────────────────────────
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

    const db = await getDb();
    const admin = await db.get('SELECT * FROM admins WHERE email = ? AND is_active = 1', email);
    if (!admin) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, admin.password);
    if (!valid) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role, name: admin.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    res.json({ success: true, token, user: { id: admin.id, name: admin.name, email: admin.email, role: admin.role } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CUSTOMER: Request OTP ─────────────────────────────────────────────────────
router.post('/customer/request-otp', async (req, res) => {
  try {
    const { whatsapp_number } = req.body;
    if (!whatsapp_number) return res.status(400).json({ success: false, message: 'WhatsApp number required' });

    const db = await getDb();
    const num = whatsapp_number.replace(/\D/g, '');
    const otp = generateOTP();
    const expires = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRY_MINUTES || '10') * 60000)).toISOString();

    const existing = await db.get('SELECT id FROM customers WHERE whatsapp_number = ?', num);
    if (!existing) {
      await db.run('INSERT INTO customers (name, whatsapp_number, otp, otp_expires) VALUES (?,?,?,?)', ['New Customer', num, otp, expires]);
    } else {
      await db.run('UPDATE customers SET otp = ?, otp_expires = ?, otp_verified = 0 WHERE whatsapp_number = ?', [otp, expires, num]);
    }

    const result = await sendOTP(num, otp);
    if (!result.success) return res.status(500).json({ success: false, message: 'Failed to send OTP' });

    res.json({ success: true, message: 'OTP sent', mock: result.mock, ...(result.mock && { dev_otp: otp }) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CUSTOMER: Verify OTP ──────────────────────────────────────────────────────
router.post('/customer/verify-otp', async (req, res) => {
  try {
    const { whatsapp_number, otp } = req.body;
    if (!whatsapp_number || !otp) return res.status(400).json({ success: false, message: 'WhatsApp number and OTP required' });

    const db = await getDb();
    const num = whatsapp_number.replace(/\D/g, '');
    const customer = await db.get('SELECT * FROM customers WHERE whatsapp_number = ?', num);

    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    if (customer.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP' });
    if (new Date() > new Date(customer.otp_expires)) return res.status(400).json({ success: false, message: 'OTP expired' });

    await db.run('UPDATE customers SET otp_verified = 1, otp = NULL WHERE whatsapp_number = ?', num);
    res.json({ success: true, message: 'OTP verified', isRegistered: customer.is_registered === 1, customerId: customer.id });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CUSTOMER: Register ────────────────────────────────────────────────────────
router.post('/customer/register', async (req, res) => {
  try {
    const { whatsapp_number, name, email, password } = req.body;
    if (!whatsapp_number || !name || !password) return res.status(400).json({ success: false, message: 'Name, WhatsApp number and password required' });

    const db = await getDb();
    const num = whatsapp_number.replace(/\D/g, '');
    const customer = await db.get('SELECT * FROM customers WHERE whatsapp_number = ?', num);

    if (!customer) return res.status(404).json({ success: false, message: 'Please verify OTP first' });
    if (!customer.otp_verified) return res.status(400).json({ success: false, message: 'WhatsApp not verified' });
    if (customer.is_registered) return res.status(409).json({ success: false, message: 'Already registered. Please login.' });

    const hashed = await bcrypt.hash(password, 12);
    await db.run('UPDATE customers SET name=?, email=?, password=?, is_registered=1, otp_verified=0 WHERE whatsapp_number=?', [name, email || null, hashed, num]);

    const updated = await db.get('SELECT * FROM customers WHERE whatsapp_number = ?', num);
    const token = jwt.sign({ id: updated.id, whatsapp_number: num, role: 'customer', name }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ success: true, message: 'Registration successful!', token, user: { id: updated.id, name, email: updated.email, whatsapp_number: num, role: 'customer' } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CUSTOMER: Login ───────────────────────────────────────────────────────────
router.post('/customer/login', async (req, res) => {
  try {
    const { whatsapp_number, password } = req.body;
    if (!whatsapp_number || !password) return res.status(400).json({ success: false, message: 'WhatsApp number and password required' });

    const db = await getDb();
    const num = whatsapp_number.replace(/\D/g, '');
    const customer = await db.get('SELECT * FROM customers WHERE whatsapp_number = ? AND is_registered = 1 AND is_active = 1', num);

    if (!customer) return res.status(401).json({ success: false, message: 'Invalid credentials or account not registered' });
    const valid = await bcrypt.compare(password, customer.password);
    if (!valid) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign({ id: customer.id, whatsapp_number: num, role: 'customer', name: customer.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, user: { id: customer.id, name: customer.name, email: customer.email, whatsapp_number: num, role: 'customer' } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── REGISTRATION LINK TOKEN ───────────────────────────────────────────────────
router.get('/register/:token', async (req, res) => {
  try {
    const db = await getDb();
    const customer = await db.get(
      "SELECT id, name, whatsapp_number, email, is_registered FROM customers WHERE registration_token = ? AND registration_token_expires > datetime('now')",
      req.params.token
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Invalid or expired link' });
    res.json({ success: true, customer });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CHECK STATUS ──────────────────────────────────────────────────────────────
router.get('/customer/status/:whatsapp_number', async (req, res) => {
  try {
    const db = await getDb();
    const num = req.params.whatsapp_number.replace(/\D/g, '');
    const customer = await db.get('SELECT id, is_registered, name FROM customers WHERE whatsapp_number = ?', num);
    if (!customer) return res.json({ exists: false, is_registered: false });
    res.json({ exists: true, is_registered: customer.is_registered === 1, customerId: customer.id, name: customer.name });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── ME ────────────────────────────────────────────────────────────────────────
router.get('/me', authenticateToken, (req, res) => res.json({ success: true, user: req.user }));

module.exports = router;

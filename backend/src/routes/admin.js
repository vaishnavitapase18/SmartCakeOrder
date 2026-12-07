const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../models/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { sendRegistrationLink, sendAnnualReminder, sendWhatsAppMessage } = require('../services/whatsappService');
const { processReminders } = require('../services/reminderScheduler');

const router = express.Router();
router.use(authenticateToken, requireAdmin);

function getPublicRegistrationBaseUrl() {
  try {
    const appUrl = new URL(process.env.APP_URL);
    const isLocalhost = appUrl.hostname === 'localhost' || appUrl.hostname.endsWith('.localhost');
    const isLoopback = appUrl.hostname === '127.0.0.1' || appUrl.hostname === '[::1]';
    if (appUrl.protocol !== 'https:' || isLocalhost || isLoopback || appUrl.search || appUrl.hash) return null;
    return `${appUrl.origin}${appUrl.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
router.get('/dashboard', async (req, res) => {
  try {
    const db = await getDb();
    const stats = {
      totalCustomers:        (await db.get('SELECT COUNT(*) as c FROM customers')).c,
      registeredCustomers:   (await db.get('SELECT COUNT(*) as c FROM customers WHERE is_registered=1')).c,
      unregisteredCustomers: (await db.get('SELECT COUNT(*) as c FROM customers WHERE is_registered=0')).c,
      totalOrders:           (await db.get('SELECT COUNT(*) as c FROM orders')).c,
      pendingOrders:         (await db.get("SELECT COUNT(*) as c FROM orders WHERE status='pending'")).c,
      todayOrders:           (await db.get("SELECT COUNT(*) as c FROM orders WHERE date(created_at)=date('now')")).c,
      totalRevenue:          (await db.get("SELECT COALESCE(SUM(total_amount),0) as r FROM orders WHERE payment_status='paid'")).r,
      monthRevenue:          (await db.get("SELECT COALESCE(SUM(total_amount),0) as r FROM orders WHERE payment_status='paid' AND strftime('%Y-%m',created_at)=strftime('%Y-%m','now')")).r,
      remindersSentThisYear: (await db.get("SELECT COUNT(*) as c FROM reminder_logs WHERE year_sent=strftime('%Y','now')")).c,
      ordersFromReminders:   (await db.get("SELECT COUNT(*) as c FROM reminder_logs WHERE customer_response='order_now'")).c,
    };
    const recentOrders = await db.all('SELECT o.*,c.name as customer_name,c.whatsapp_number FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 5');
    const upcomingOccasions = await db.all("SELECT c.name,c.whatsapp_number,o.occasion_type,o.occasion_date FROM occasions o JOIN customers c ON c.id=o.customer_id WHERE o.occasion_date>=date('now') AND o.is_active=1 ORDER BY o.occasion_date ASC LIMIT 10");
    res.json({ success: true, stats, recentOrders, upcomingOccasions });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CUSTOMERS ─────────────────────────────────────────────────────────────────
router.get('/customers', async (req, res) => {
  try {
    const db = await getDb();
    const { search, registered, page = 1, limit = 20 } = req.query;
    let where = 'WHERE 1=1'; const params = [];
    if (search) { where += ' AND (c.name LIKE ? OR c.whatsapp_number LIKE ? OR c.email LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    if (registered !== undefined) { where += ' AND c.is_registered = ?'; params.push(registered === 'true' ? 1 : 0); }

    const total = (await db.get(`SELECT COUNT(*) as c FROM customers c ${where}`, params)).c;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const customers = await db.all(
      `SELECT c.*, (SELECT COUNT(*) FROM orders WHERE customer_id=c.id) as order_count, (SELECT COUNT(*) FROM occasions WHERE customer_id=c.id AND is_active=1) as occasion_count FROM customers c ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    customers.forEach(c => delete c.password);
    res.json({ success: true, customers, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/customers/:id', async (req, res) => {
  try {
    const db = await getDb();
    const customer = await db.get('SELECT * FROM customers WHERE id = ?', req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Not found' });
    delete customer.password;
    customer.occasions = await db.all('SELECT * FROM occasions WHERE customer_id = ? AND is_active = 1', req.params.id);
    customer.orders = await db.all(`SELECT o.*, GROUP_CONCAT(ck.name||' x'||oi.quantity, ', ') as items FROM orders o LEFT JOIN order_items oi ON oi.order_id=o.id LEFT JOIN cakes ck ON ck.id=oi.cake_id WHERE o.customer_id=? GROUP BY o.id ORDER BY o.created_at DESC`, req.params.id);
    customer.purchase_history = await db.all('SELECT * FROM purchase_history WHERE customer_id = ? ORDER BY purchase_date DESC', req.params.id);
    customer.reminder_logs = await db.all('SELECT * FROM reminder_logs WHERE customer_id = ? ORDER BY created_at DESC LIMIT 10', req.params.id);
    customer.addresses = await db.all('SELECT * FROM delivery_addresses WHERE customer_id = ?', req.params.id);
    res.json({ success: true, customer });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/customers', async (req, res) => {
  try {
    const db = await getDb();
    const { name, whatsapp_number, email, occasion_type, occasion_date, reminder_consent, purchase_items, purchase_amount, notes, send_registration_link } = req.body;
    if (!name || !whatsapp_number) return res.status(400).json({ success: false, message: 'Name and WhatsApp required' });
    const registrationBaseUrl = send_registration_link ? getPublicRegistrationBaseUrl() : null;
    if (send_registration_link && !registrationBaseUrl) {
      return res.status(503).json({ success: false, message: 'Set APP_URL to your public HTTPS website before sending WhatsApp registration links.' });
    }

    const num = whatsapp_number.replace(/\D/g, '');
    const existing = await db.get('SELECT id FROM customers WHERE whatsapp_number = ?', num);
    if (existing) return res.status(409).json({ success: false, message: 'Customer already exists', customerId: existing.id });

    const regToken = uuidv4();
    const tokenExpires = new Date(Date.now() + 48 * 3600000).toISOString();

    const result = await db.run(
      'INSERT INTO customers (name, whatsapp_number, email, reminder_consent, registration_token, registration_token_expires) VALUES (?,?,?,?,?,?)',
      [name, num, email || null, reminder_consent ? 1 : 0, regToken, tokenExpires]
    );
    const customerId = result.lastID;

    if (occasion_type && occasion_date) {
      await db.run('INSERT INTO occasions (customer_id, occasion_type, occasion_date) VALUES (?,?,?)', [customerId, occasion_type, occasion_date]);
    }
    if (purchase_items && purchase_amount) {
      await db.run('INSERT INTO purchase_history (customer_id, purchase_date, items, total_amount, notes, added_by_admin) VALUES (?,date("now"),?,?,?,?)', [customerId, purchase_items, purchase_amount, notes || null, req.user.id]);
    }
    let responseMessage = 'Customer added';
    let registrationMessageSent;
    if (send_registration_link) {
      const regLink = `${registrationBaseUrl}/register/${regToken}`;
      const result = await sendRegistrationLink(num, name, regLink);
      registrationMessageSent = result.success;
      responseMessage = result.success
        ? 'Customer added and registration WhatsApp sent.'
        : `Customer added, but registration WhatsApp was not sent: ${result.error}`;
    }
    res.status(201).json({ success: true, message: responseMessage, customerId, registrationMessageSent });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/customers/:id', async (req, res) => {
  try {
    const db = await getDb();
    const { name, email, reminder_consent, is_active } = req.body;
    await db.run(
      'UPDATE customers SET name=COALESCE(?,name), email=COALESCE(?,email), reminder_consent=COALESCE(?,reminder_consent), is_active=COALESCE(?,is_active) WHERE id=?',
      [name || null, email || null, reminder_consent !== undefined ? (reminder_consent ? 1 : 0) : null, is_active !== undefined ? (is_active ? 1 : 0) : null, req.params.id]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/customers/:id/send-registration-link', async (req, res) => {
  try {
    const db = await getDb();
    const customer = await db.get('SELECT * FROM customers WHERE id = ?', req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Not found' });
    if (customer.is_registered) return res.status(409).json({ success: false, message: 'Customer is already registered.' });
    const registrationBaseUrl = getPublicRegistrationBaseUrl();
    if (!registrationBaseUrl) {
      return res.status(503).json({ success: false, message: 'Set APP_URL to your public HTTPS website before sending WhatsApp registration links.' });
    }
    const regToken = uuidv4();
    const expires = new Date(Date.now() + 48 * 3600000).toISOString();
    await db.run('UPDATE customers SET registration_token=?, registration_token_expires=? WHERE id=?', [regToken, expires, customer.id]);
    const regLink = `${registrationBaseUrl}/register/${regToken}`;
    const result = await sendRegistrationLink(customer.whatsapp_number, customer.name, regLink);
    if (!result.success) {
      const status = result.error.includes('not configured') ? 503 : 502;
      return res.status(status).json({ success: false, message: `WhatsApp registration message was not sent: ${result.error}` });
    }
    res.json({ success: true, message: 'Registration WhatsApp sent.' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/customers/:id/purchase-history', async (req, res) => {
  try {
    const db = await getDb();
    const { purchase_date, items, total_amount, notes } = req.body;
    await db.run('INSERT INTO purchase_history (customer_id,purchase_date,items,total_amount,notes,added_by_admin) VALUES (?,?,?,?,?,?)', [req.params.id, purchase_date, items, total_amount, notes || null, req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/customers/:id/occasions', async (req, res) => {
  try {
    const db = await getDb();
    const { occasion_type, occasion_date, occasion_name, notes } = req.body;
    await db.run('INSERT INTO occasions (customer_id,occasion_type,occasion_date,occasion_name,notes) VALUES (?,?,?,?,?)', [req.params.id, occasion_type, occasion_date, occasion_name || null, notes || null]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CAKES ─────────────────────────────────────────────────────────────────────
router.get('/cakes', async (req, res) => {
  try {
    const db = await getDb();
    const cakes = await db.all('SELECT ck.*, cat.name as category_name FROM cakes ck LEFT JOIN cake_categories cat ON cat.id=ck.category_id ORDER BY ck.created_at DESC');
    res.json({ success: true, cakes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/cakes', async (req, res) => {
  try {
    const db = await getDb();
    const { category_id, name, description, base_price, image_url, flavors, sizes, toppings, is_featured } = req.body;
    const result = await db.run('INSERT INTO cakes (category_id,name,description,base_price,image_url,flavors,sizes,toppings,is_featured) VALUES (?,?,?,?,?,?,?,?,?)', [category_id, name, description, base_price, image_url || null, JSON.stringify(flavors || []), JSON.stringify(sizes || []), JSON.stringify(toppings || []), is_featured ? 1 : 0]);
    res.status(201).json({ success: true, cakeId: result.lastID });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/cakes/:id', async (req, res) => {
  try {
    const db = await getDb();
    const { name, description, base_price, image_url, flavors, sizes, toppings, is_available, is_featured } = req.body;
    await db.run(
      'UPDATE cakes SET name=COALESCE(?,name),description=COALESCE(?,description),base_price=COALESCE(?,base_price),image_url=COALESCE(?,image_url),flavors=COALESCE(?,flavors),sizes=COALESCE(?,sizes),toppings=COALESCE(?,toppings),is_available=COALESCE(?,is_available),is_featured=COALESCE(?,is_featured) WHERE id=?',
      [name||null, description||null, base_price||null, image_url||null, flavors?JSON.stringify(flavors):null, sizes?JSON.stringify(sizes):null, toppings?JSON.stringify(toppings):null, is_available!==undefined?(is_available?1:0):null, is_featured!==undefined?(is_featured?1:0):null, req.params.id]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.delete('/cakes/:id', async (req, res) => {
  try { const db = await getDb(); await db.run('UPDATE cakes SET is_available=0 WHERE id=?', req.params.id); res.json({ success: true }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/categories', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, categories: await db.all('SELECT * FROM cake_categories WHERE is_active=1') }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/categories', async (req, res) => {
  try {
    const db = await getDb();
    const r = await db.run('INSERT INTO cake_categories (name,description) VALUES (?,?)', [req.body.name, req.body.description || null]);
    res.status(201).json({ success: true, categoryId: r.lastID });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── PROMOTIONS ────────────────────────────────────────────────────────────────
router.get('/promotions', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, promotions: await db.all('SELECT * FROM promotions ORDER BY created_at DESC') }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/promotions', async (req, res) => {
  try {
    const db = await getDb();
    const { title, description, discount_type, discount_value, min_order_amount, code, valid_from, valid_until, usage_limit, for_reminder } = req.body;
    const r = await db.run('INSERT INTO promotions (title,description,discount_type,discount_value,min_order_amount,code,valid_from,valid_until,usage_limit,for_reminder) VALUES (?,?,?,?,?,?,?,?,?,?)', [title, description||null, discount_type, discount_value, min_order_amount||0, code||null, valid_from, valid_until, usage_limit||null, for_reminder?1:0]);
    res.status(201).json({ success: true, promotionId: r.lastID });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/promotions/:id', async (req, res) => {
  try { const db = await getDb(); await db.run('UPDATE promotions SET is_active=? WHERE id=?', [req.body.is_active?1:0, req.params.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── ORDERS ────────────────────────────────────────────────────────────────────
router.get('/orders', async (req, res) => {
  try {
    const db = await getDb();
    const { status, page = 1, limit = 20, search } = req.query;
    let where = 'WHERE 1=1'; const params = [];
    if (status) { where += ' AND o.status=?'; params.push(status); }
    if (search) { where += ' AND (c.name LIKE ? OR o.order_number LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    const total = (await db.get(`SELECT COUNT(*) as c FROM orders o JOIN customers c ON c.id=o.customer_id ${where}`, params)).c;
    const orders = await db.all(`SELECT o.*,c.name as customer_name,c.whatsapp_number FROM orders o JOIN customers c ON c.id=o.customer_id ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), (parseInt(page)-1)*parseInt(limit)]);
    res.json({ success: true, orders, total });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/orders/:id', async (req, res) => {
  try {
    const db = await getDb();
    const order = await db.get('SELECT o.*,c.name as customer_name,c.whatsapp_number,c.email as customer_email FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=?', req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Not found' });
    order.items = await db.all('SELECT oi.*,ck.name as cake_name,ck.image_url FROM order_items oi JOIN cakes ck ON ck.id=oi.cake_id WHERE oi.order_id=?', req.params.id);
    order.payments = await db.all('SELECT * FROM payments WHERE order_id=?', req.params.id);
    res.json({ success: true, order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/orders/:id/status', async (req, res) => {
  try {
    const db = await getDb();
    const { status, admin_notes } = req.body;
    await db.run('UPDATE orders SET status=?, admin_notes=COALESCE(?,admin_notes) WHERE id=?', [status, admin_notes||null, req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── REMINDERS ─────────────────────────────────────────────────────────────────
router.get('/reminders', async (req, res) => {
  try {
    const db = await getDb();
    const reminders = await db.all('SELECT rl.*,c.name as customer_name,c.whatsapp_number,o.occasion_type FROM reminder_logs rl JOIN customers c ON c.id=rl.customer_id LEFT JOIN occasions o ON o.id=rl.occasion_id ORDER BY rl.created_at DESC LIMIT 100');
    res.json({ success: true, reminders });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/reminders/send-manual', async (req, res) => {
  try {
    const db = await getDb();
    const { customer_id } = req.body;
    const customer = await db.get('SELECT * FROM customers WHERE id=?', customer_id);
    if (!customer) return res.status(404).json({ success: false, message: 'Not found' });
    const occasion = await db.get('SELECT * FROM occasions WHERE customer_id=? AND is_active=1 LIMIT 1', customer_id);
    if (!occasion) return res.status(400).json({ success: false, message: 'No occasion found' });
    const result = await sendAnnualReminder(customer, occasion, null, null);
    if (result.success) await db.run('INSERT INTO reminder_logs (customer_id,occasion_id,status,year_sent) VALUES (?,?,?,?)', [customer_id, occasion.id, 'sent', new Date().getFullYear()]);
    res.json({ success: result.success, message: result.success ? 'Reminder sent' : 'Failed' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/reminders/run-job', async (req, res) => {
  try { await processReminders(); res.json({ success: true, message: 'Reminder job completed' }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── REPORTS ───────────────────────────────────────────────────────────────────
router.get('/reports/sales', async (req, res) => {
  try {
    const db = await getDb();
    const { from, to } = req.query;
    const dateFilter = from && to ? `AND date(o.created_at) BETWEEN '${from}' AND '${to}'` : '';
    const summary = await db.get(`SELECT COUNT(*) as total_orders, COALESCE(SUM(CASE WHEN payment_status='paid' THEN total_amount ELSE 0 END),0) as total_revenue, COALESCE(AVG(CASE WHEN payment_status='paid' THEN total_amount ELSE NULL END),0) as avg_order_value, COUNT(CASE WHEN status='cancelled' THEN 1 END) as cancelled_orders FROM orders o WHERE 1=1 ${dateFilter}`);
    const byMonth = await db.all(`SELECT strftime('%Y-%m',created_at) as month, COUNT(*) as orders, SUM(total_amount) as revenue FROM orders WHERE payment_status='paid' ${dateFilter} GROUP BY month ORDER BY month DESC LIMIT 12`);
    const topCakes = await db.all(`SELECT ck.name, SUM(oi.quantity) as total_sold, SUM(oi.item_total) as revenue FROM order_items oi JOIN cakes ck ON ck.id=oi.cake_id JOIN orders o ON o.id=oi.order_id WHERE o.payment_status='paid' ${dateFilter} GROUP BY ck.id ORDER BY total_sold DESC LIMIT 10`);
    res.json({ success: true, summary, byMonth, topCakes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── TEMPLATES ─────────────────────────────────────────────────────────────────
router.get('/templates', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, templates: await db.all('SELECT * FROM message_templates') }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/templates/:id', async (req, res) => {
  try { const db = await getDb(); await db.run('UPDATE message_templates SET template=? WHERE id=?', [req.body.template, req.params.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/whatsapp/send', async (req, res) => {
  try { const result = await sendWhatsAppMessage(req.body.to, req.body.message); res.json(result); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;

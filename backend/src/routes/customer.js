const express = require('express');
const { getDb } = require('../models/database');
const { authenticateToken, requireCustomer } = require('../middleware/auth');
const { sendOrderConfirmation } = require('../services/whatsappService');

const router = express.Router();
router.use(authenticateToken, requireCustomer);

router.get('/profile', async (req, res) => {
  try {
    const db = await getDb();
    const c = await db.get('SELECT id,name,email,whatsapp_number,reminder_consent,is_registered,created_at FROM customers WHERE id=?', req.user.id);
    if (!c) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, customer: c });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/profile', async (req, res) => {
  try {
    const db = await getDb();
    const { name, email, reminder_consent } = req.body;
    await db.run('UPDATE customers SET name=COALESCE(?,name),email=COALESCE(?,email),reminder_consent=COALESCE(?,reminder_consent) WHERE id=?', [name||null, email||null, reminder_consent!==undefined?(reminder_consent?1:0):null, req.user.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── OCCASIONS ─────────────────────────────────────────────────────────────────
router.get('/occasions', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, occasions: await db.all('SELECT * FROM occasions WHERE customer_id=? AND is_active=1', req.user.id) }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/occasions', async (req, res) => {
  try {
    const db = await getDb();
    const { occasion_type, occasion_date, occasion_name, notes } = req.body;
    if (!occasion_type || !occasion_date) return res.status(400).json({ success: false, message: 'Type and date required' });
    const r = await db.run('INSERT INTO occasions (customer_id,occasion_type,occasion_date,occasion_name,notes) VALUES (?,?,?,?,?)', [req.user.id, occasion_type, occasion_date, occasion_name||null, notes||null]);
    res.status(201).json({ success: true, occasionId: r.lastID });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/occasions/:id', async (req, res) => {
  try {
    const db = await getDb();
    const occ = await db.get('SELECT id FROM occasions WHERE id=? AND customer_id=?', [req.params.id, req.user.id]);
    if (!occ) return res.status(404).json({ success: false, message: 'Not found' });
    const { occasion_type, occasion_date, occasion_name, notes } = req.body;
    await db.run('UPDATE occasions SET occasion_type=COALESCE(?,occasion_type),occasion_date=COALESCE(?,occasion_date),occasion_name=COALESCE(?,occasion_name),notes=COALESCE(?,notes) WHERE id=?', [occasion_type||null, occasion_date||null, occasion_name||null, notes||null, req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.delete('/occasions/:id', async (req, res) => {
  try { const db = await getDb(); await db.run('UPDATE occasions SET is_active=0 WHERE id=? AND customer_id=?', [req.params.id, req.user.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── CAKES ─────────────────────────────────────────────────────────────────────
router.get('/cakes', async (req, res) => {
  try {
    const db = await getDb();
    const { category, search, featured } = req.query;
    let where = 'WHERE ck.is_available=1'; const params = [];
    if (category) { where += ' AND ck.category_id=?'; params.push(category); }
    if (search) { where += ' AND ck.name LIKE ?'; params.push(`%${search}%`); }
    if (featured === 'true') { where += ' AND ck.is_featured=1'; }
    const cakes = await db.all(`SELECT ck.*,cat.name as category_name FROM cakes ck LEFT JOIN cake_categories cat ON cat.id=ck.category_id ${where} ORDER BY ck.is_featured DESC,ck.name ASC`, params);
    res.json({ success: true, cakes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/cakes/:id', async (req, res) => {
  try {
    const db = await getDb();
    const cake = await db.get('SELECT ck.*,cat.name as category_name FROM cakes ck LEFT JOIN cake_categories cat ON cat.id=ck.category_id WHERE ck.id=? AND ck.is_available=1', req.params.id);
    if (!cake) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, cake });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/categories', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, categories: await db.all('SELECT * FROM cake_categories WHERE is_active=1') }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── PROMOTIONS ────────────────────────────────────────────────────────────────
router.get('/promotions', async (req, res) => {
  try {
    const db = await getDb();
    const promos = await db.all("SELECT id,title,description,discount_type,discount_value,min_order_amount,code,valid_until FROM promotions WHERE is_active=1 AND date('now') BETWEEN valid_from AND valid_until");
    res.json({ success: true, promotions: promos });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/promotions/validate', async (req, res) => {
  try {
    const db = await getDb();
    const { code, order_amount } = req.body;
    const promo = await db.get("SELECT * FROM promotions WHERE code=? AND is_active=1 AND date('now') BETWEEN valid_from AND valid_until", code);
    if (!promo) return res.status(404).json({ success: false, message: 'Invalid or expired promo code' });
    if (promo.usage_limit && promo.usage_count >= promo.usage_limit) return res.status(400).json({ success: false, message: 'Usage limit reached' });
    if (order_amount < promo.min_order_amount) return res.status(400).json({ success: false, message: `Minimum order ₹${promo.min_order_amount} required` });
    const discount = Math.round(promo.discount_type === 'percentage' ? order_amount * promo.discount_value / 100 : promo.discount_value);
    res.json({ success: true, promo, discount });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── ADDRESSES ─────────────────────────────────────────────────────────────────
router.get('/addresses', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, addresses: await db.all('SELECT * FROM delivery_addresses WHERE customer_id=?', req.user.id) }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/addresses', async (req, res) => {
  try {
    const db = await getDb();
    const { label, address_line1, address_line2, city, state, pincode, is_default } = req.body;
    if (!address_line1 || !city || !pincode) return res.status(400).json({ success: false, message: 'Address fields required' });
    if (is_default) await db.run('UPDATE delivery_addresses SET is_default=0 WHERE customer_id=?', req.user.id);
    const r = await db.run('INSERT INTO delivery_addresses (customer_id,label,address_line1,address_line2,city,state,pincode,is_default) VALUES (?,?,?,?,?,?,?,?)', [req.user.id, label||'Home', address_line1, address_line2||null, city, state||null, pincode, is_default?1:0]);
    res.status(201).json({ success: true, addressId: r.lastID });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.put('/addresses/:id', async (req, res) => {
  try {
    const db = await getDb();
    const { label, address_line1, city, state, pincode, is_default } = req.body;
    const addr = await db.get('SELECT id FROM delivery_addresses WHERE id=? AND customer_id=?', [req.params.id, req.user.id]);
    if (!addr) return res.status(404).json({ success: false, message: 'Not found' });
    if (is_default) await db.run('UPDATE delivery_addresses SET is_default=0 WHERE customer_id=?', req.user.id);
    await db.run('UPDATE delivery_addresses SET label=COALESCE(?,label),address_line1=COALESCE(?,address_line1),city=COALESCE(?,city),state=COALESCE(?,state),pincode=COALESCE(?,pincode),is_default=COALESCE(?,is_default) WHERE id=?', [label||null, address_line1||null, city||null, state||null, pincode||null, is_default!==undefined?(is_default?1:0):null, req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.delete('/addresses/:id', async (req, res) => {
  try { const db = await getDb(); await db.run('DELETE FROM delivery_addresses WHERE id=? AND customer_id=?', [req.params.id, req.user.id]); res.json({ success: true }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ── ORDERS ────────────────────────────────────────────────────────────────────
router.get('/orders', async (req, res) => {
  try {
    const db = await getDb();
    const orders = await db.all(`SELECT o.*, (SELECT GROUP_CONCAT(ck.name||' x'||oi.quantity,', ') FROM order_items oi JOIN cakes ck ON ck.id=oi.cake_id WHERE oi.order_id=o.id) as items_summary FROM orders o WHERE o.customer_id=? ORDER BY o.created_at DESC`, req.user.id);
    res.json({ success: true, orders });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/orders/:id', async (req, res) => {
  try {
    const db = await getDb();
    const order = await db.get('SELECT * FROM orders WHERE id=? AND customer_id=?', [req.params.id, req.user.id]);
    if (!order) return res.status(404).json({ success: false, message: 'Not found' });
    order.items = await db.all('SELECT oi.*,ck.name as cake_name,ck.image_url FROM order_items oi JOIN cakes ck ON ck.id=oi.cake_id WHERE oi.order_id=?', req.params.id);
    order.payments = await db.all('SELECT * FROM payments WHERE order_id=?', req.params.id);
    res.json({ success: true, order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/orders', async (req, res) => {
  try {
    const db = await getDb();
    const { items, occasion_id, promo_code, delivery_type, delivery_address, delivery_date, delivery_time, special_instructions, payment_method } = req.body;
    if (!items || !items.length) return res.status(400).json({ success: false, message: 'No items in order' });

    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const cake = await db.get('SELECT * FROM cakes WHERE id=? AND is_available=1', item.cake_id);
      if (!cake) return res.status(400).json({ success: false, message: `Cake ${item.cake_id} not found` });
      const itemTotal = cake.base_price * item.quantity;
      subtotal += itemTotal;
      orderItems.push({ cake_id: item.cake_id, quantity: item.quantity, unit_price: cake.base_price, customization: item.customization || {}, item_total: itemTotal });
    }

    let discountAmount = 0, promotionId = null;
    if (promo_code) {
      const promo = await db.get("SELECT * FROM promotions WHERE code=? AND is_active=1 AND date('now') BETWEEN valid_from AND valid_until", promo_code);
      if (promo) {
        discountAmount = Math.min(promo.discount_type === 'percentage' ? subtotal * promo.discount_value / 100 : promo.discount_value, subtotal);
        promotionId = promo.id;
        await db.run('UPDATE promotions SET usage_count=usage_count+1 WHERE id=?', promo.id);
      }
    }

    const deliveryFee = delivery_type === 'delivery' ? 50 : 0;
    const totalAmount = subtotal - discountAmount + deliveryFee;
    const orderNumber = `ORD-${Date.now()}`;

    const r = await db.run(
      'INSERT INTO orders (order_number,customer_id,occasion_id,promotion_id,delivery_type,delivery_address,delivery_date,delivery_time,subtotal,discount_amount,delivery_fee,total_amount,payment_method,special_instructions) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [orderNumber, req.user.id, occasion_id||null, promotionId, delivery_type||'pickup', delivery_address||null, delivery_date||null, delivery_time||null, subtotal, discountAmount, deliveryFee, totalAmount, payment_method||'cash', special_instructions||null]
    );
    const orderId = r.lastID;

    for (const item of orderItems) {
      await db.run('INSERT INTO order_items (order_id,cake_id,quantity,unit_price,customization,item_total) VALUES (?,?,?,?,?,?)', [orderId, item.cake_id, item.quantity, item.unit_price, JSON.stringify(item.customization), item.item_total]);
    }
    if (payment_method !== 'cash') {
      await db.run('INSERT INTO payments (order_id,amount,method,status) VALUES (?,?,?,?)', [orderId, totalAmount, payment_method, 'pending']);
    }

    const customer = await db.get('SELECT * FROM customers WHERE id=?', req.user.id);
    await sendOrderConfirmation(customer.whatsapp_number, customer.name, { orderNumber, total: totalAmount, deliveryDate: delivery_date });

    res.status(201).json({ success: true, orderId, orderNumber, total: totalAmount, message: 'Order placed successfully!' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/purchase-history', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, history: await db.all('SELECT * FROM purchase_history WHERE customer_id=? ORDER BY purchase_date DESC', req.user.id) }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/reminders', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, reminders: await db.all('SELECT rl.*,o.occasion_type,o.occasion_date FROM reminder_logs rl LEFT JOIN occasions o ON o.id=rl.occasion_id WHERE rl.customer_id=? ORDER BY rl.created_at DESC LIMIT 20', req.user.id) }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;

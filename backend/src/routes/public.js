const express = require('express');
const { getDb } = require('../models/database');
const { sendThankYouMessage } = require('../services/whatsappService');

const router = express.Router();

router.get('/cakes', async (req, res) => {
  try {
    const db = await getDb();
    const { category, featured } = req.query;
    let where = 'WHERE ck.is_available=1'; const params = [];
    if (category) { where += ' AND ck.category_id=?'; params.push(category); }
    if (featured === 'true') { where += ' AND ck.is_featured=1'; }
    const cakes = await db.all(`SELECT ck.*,cat.name as category_name FROM cakes ck LEFT JOIN cake_categories cat ON cat.id=ck.category_id ${where} ORDER BY ck.is_featured DESC`, params);
    res.json({ success: true, cakes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/categories', async (req, res) => {
  try { const db = await getDb(); res.json({ success: true, categories: await db.all('SELECT * FROM cake_categories WHERE is_active=1') }); }
  catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.post('/reminder-response', async (req, res) => {
  try {
    const db = await getDb();
    const { customerId, action } = req.body;
    const customer = await db.get('SELECT * FROM customers WHERE id=?', customerId);
    if (!customer) return res.status(404).json({ success: false, message: 'Not found' });

    if (action === 'not_now') {
      await db.run("UPDATE reminder_logs SET customer_response='not_now',responded_at=CURRENT_TIMESTAMP,status='responded' WHERE customer_id=? AND customer_response IS NULL", customerId);
      const occasion = await db.get('SELECT * FROM occasions WHERE customer_id=? AND is_active=1 LIMIT 1', customerId);
      if (occasion) await sendThankYouMessage(customer.whatsapp_number, customer.name, occasion.occasion_type);
      return res.json({ success: true, message: 'Response recorded. Thank you!' });
    }

    if (action === 'order_now') {
      await db.run("UPDATE reminder_logs SET customer_response='order_now',responded_at=CURRENT_TIMESTAMP,status='responded' WHERE customer_id=? AND customer_response IS NULL", customerId);
      return res.json({
        success: true,
        is_registered: customer.is_registered === 1,
        customerId: customer.id,
        redirectTo: customer.is_registered ? '/customer/login' : `/customer/register?phone=${customer.whatsapp_number}`,
      });
    }

    res.status(400).json({ success: false, message: 'Invalid action' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

router.get('/validate-token/:token', async (req, res) => {
  try {
    const db = await getDb();
    const customer = await db.get("SELECT id,name,whatsapp_number,email,is_registered FROM customers WHERE registration_token=? AND registration_token_expires>datetime('now')", req.params.token);
    if (!customer) return res.status(404).json({ success: false, message: 'Invalid or expired link' });
    res.json({ success: true, customer });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;

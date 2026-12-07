const cron = require('node-cron');
const { db } = require('../models/database');
const { sendAnnualReminder } = require('./whatsappService');

/**
 * Find customers whose occasions fall within REMINDER_DAYS_BEFORE days
 * and have not yet received a reminder this year for that occasion.
 */
function getCustomersDueForReminder() {
  const daysAhead = parseInt(process.env.REMINDER_DAYS_BEFORE || '3');
  const currentYear = new Date().getFullYear();

  const rows = db.prepare(`
    SELECT
      c.id as customer_id,
      c.name,
      c.whatsapp_number,
      c.reminder_consent,
      c.is_registered,
      o.id as occasion_id,
      o.occasion_type,
      o.occasion_date,
      o.occasion_name
    FROM customers c
    JOIN occasions o ON o.customer_id = c.id
    WHERE
      c.reminder_consent = 1
      AND c.is_active = 1
      AND o.is_active = 1
      AND (
        -- Anniversary-style: check month+day match within N days from now
        strftime('%m-%d', o.occasion_date) BETWEEN
          strftime('%m-%d', date('now'))
          AND strftime('%m-%d', date('now', '+' || ? || ' days'))
      )
      AND NOT EXISTS (
        SELECT 1 FROM reminder_logs rl
        WHERE rl.customer_id = c.id
          AND rl.occasion_id = o.id
          AND rl.year_sent = ?
      )
  `).all(daysAhead, currentYear);

  return rows;
}

/**
 * Get last purchase details for a customer
 */
function getLastPurchaseDetails(customerId) {
  const lastOrder = db.prepare(`
    SELECT o.order_number, o.total_amount, o.created_at,
           GROUP_CONCAT(c.name || ' x' || oi.quantity, ', ') as items
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    JOIN cakes c ON c.id = oi.cake_id
    WHERE o.customer_id = ? AND o.status = 'delivered'
    GROUP BY o.id
    ORDER BY o.created_at DESC
    LIMIT 1
  `).get(customerId);

  if (lastOrder) {
    return `${lastOrder.items} (₹${lastOrder.total_amount})`;
  }

  const lastHistory = db.prepare(`
    SELECT items, total_amount FROM purchase_history
    WHERE customer_id = ?
    ORDER BY purchase_date DESC
    LIMIT 1
  `).get(customerId);

  if (lastHistory) {
    return `${lastHistory.items} (₹${lastHistory.total_amount})`;
  }

  return null;
}

/**
 * Get active reminder promotion
 */
function getReminderPromotion() {
  return db.prepare(`
    SELECT title, description, discount_type, discount_value, code
    FROM promotions
    WHERE is_active = 1
      AND for_reminder = 1
      AND date('now') BETWEEN valid_from AND valid_until
    LIMIT 1
  `).get();
}

/**
 * Process and send all due reminders
 */
async function processReminders() {
  console.log('⏰ Running reminder job...');
  const customers = getCustomersDueForReminder();
  console.log(`📋 Found ${customers.length} customers due for reminders`);

  for (const customer of customers) {
    try {
      const lastPurchase = getLastPurchaseDetails(customer.customer_id);
      const promotion = getReminderPromotion();

      let discountOffer = null;
      if (promotion) {
        const disc = promotion.discount_type === 'percentage'
          ? `${promotion.discount_value}% OFF`
          : `₹${promotion.discount_value} OFF`;
        discountOffer = `${promotion.title}: ${disc}\nUse code: *${promotion.code}*`;
      }

      const result = await sendAnnualReminder(
        { id: customer.customer_id, name: customer.name, whatsapp_number: customer.whatsapp_number },
        { occasion_type: customer.occasion_type, occasion_date: customer.occasion_date, id: customer.occasion_id },
        lastPurchase,
        discountOffer
      );

      // Log the reminder
      db.prepare(`
        INSERT INTO reminder_logs
          (customer_id, occasion_id, message_content, whatsapp_message_id, status, year_sent)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        customer.customer_id,
        customer.occasion_id,
        `Reminder for ${customer.occasion_type} on ${customer.occasion_date}`,
        result.messageId || null,
        result.success ? 'sent' : 'failed',
        new Date().getFullYear()
      );

      console.log(`✅ Reminder sent to ${customer.name} (${customer.whatsapp_number})`);
    } catch (err) {
      console.error(`❌ Failed reminder for customer ${customer.customer_id}:`, err.message);
    }
  }

  console.log('⏰ Reminder job completed');
}

/**
 * Schedule reminder job — runs daily at 9:00 AM
 */
function startReminderScheduler() {
  cron.schedule('0 9 * * *', async () => {
    await processReminders();
  });

  console.log('⏰ Reminder scheduler started (runs daily at 9:00 AM)');
}

module.exports = { startReminderScheduler, processReminders, getCustomersDueForReminder };

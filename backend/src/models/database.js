const path = require('path');
const fs = require('fs');
const { open } = require('sqlite');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '../../data/cake_system.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let db;

async function getDb() {
  if (db) return db;
  db = await open({ filename: DB_PATH, driver: sqlite3.Database });
  await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

async function initializeDatabase() {
  const db = await getDb();

  await db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      whatsapp_number TEXT UNIQUE NOT NULL,
      email TEXT,
      password TEXT,
      is_registered INTEGER DEFAULT 0,
      reminder_consent INTEGER DEFAULT 1,
      registration_token TEXT,
      registration_token_expires DATETIME,
      otp TEXT,
      otp_expires DATETIME,
      otp_verified INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS occasions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      occasion_type TEXT NOT NULL,
      occasion_date TEXT NOT NULL,
      occasion_name TEXT,
      notes TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cake_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER,
      name TEXT NOT NULL,
      description TEXT,
      base_price REAL NOT NULL,
      image_url TEXT,
      flavors TEXT DEFAULT '[]',
      sizes TEXT DEFAULT '[]',
      toppings TEXT DEFAULT '[]',
      is_available INTEGER DEFAULT 1,
      is_featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES cake_categories(id)
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_order_amount REAL DEFAULT 0,
      code TEXT UNIQUE,
      valid_from DATE NOT NULL,
      valid_until DATE NOT NULL,
      usage_limit INTEGER,
      usage_count INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      for_reminder INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER NOT NULL,
      occasion_id INTEGER,
      promotion_id INTEGER,
      status TEXT DEFAULT 'pending',
      delivery_type TEXT DEFAULT 'pickup',
      delivery_address TEXT,
      delivery_date TEXT,
      delivery_time TEXT,
      subtotal REAL NOT NULL,
      discount_amount REAL DEFAULT 0,
      delivery_fee REAL DEFAULT 0,
      total_amount REAL NOT NULL,
      payment_status TEXT DEFAULT 'pending',
      payment_method TEXT,
      special_instructions TEXT,
      admin_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      cake_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      customization TEXT DEFAULT '{}',
      item_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (cake_id) REFERENCES cakes(id)
    );

    CREATE TABLE IF NOT EXISTS purchase_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      purchase_date DATE NOT NULL,
      items TEXT NOT NULL,
      total_amount REAL NOT NULL,
      notes TEXT,
      added_by_admin INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS reminder_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      occasion_id INTEGER,
      reminder_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      message_content TEXT,
      whatsapp_message_id TEXT,
      status TEXT DEFAULT 'sent',
      customer_response TEXT,
      responded_at DATETIME,
      year_sent INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS delivery_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      label TEXT DEFAULT 'Home',
      address_line1 TEXT NOT NULL,
      address_line2 TEXT,
      city TEXT NOT NULL,
      state TEXT,
      pincode TEXT NOT NULL,
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      transaction_id TEXT,
      status TEXT DEFAULT 'pending',
      paid_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );

    CREATE TABLE IF NOT EXISTS message_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      template TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('✅ Database initialized');
}

async function seedInitialData() {
  const db = await getDb();

  const adminExists = await db.get('SELECT id FROM admins WHERE email = ?', 'admin@cakeshop.com');
  if (adminExists) return;

  const hashedPassword = await bcrypt.hash('admin123', 12);
  await db.run(
    'INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)',
    ['Super Admin', 'admin@cakeshop.com', hashedPassword, 'super_admin']
  );

  const categories = [
    ['Birthday Cakes', 'Celebrate birthdays with our special cakes'],
    ['Wedding Cakes', 'Elegant cakes for your special day'],
    ['Anniversary Cakes', 'Mark milestones with our anniversary cakes'],
    ['Custom Cakes', 'Fully personalized cakes for any occasion'],
    ['Cupcakes', 'Mini cakes perfect for parties'],
  ];
  for (const [name, desc] of categories) {
    await db.run('INSERT INTO cake_categories (name, description) VALUES (?, ?)', [name, desc]);
  }

  const cakes = [
    [1, 'Classic Chocolate Birthday Cake', 'Rich chocolate layers with ganache frosting', 599, JSON.stringify(['Chocolate','Dark Chocolate','Mint Chocolate']), JSON.stringify(['500g','1kg','1.5kg','2kg']), JSON.stringify(['Sprinkles','Chocolate Chips','Fresh Berries']), 1],
    [1, 'Vanilla Dream Birthday Cake', 'Light vanilla sponge with buttercream', 549, JSON.stringify(['Vanilla','French Vanilla']), JSON.stringify(['500g','1kg','1.5kg','2kg']), JSON.stringify(['Sprinkles','Fresh Fruit','Fondant Decorations']), 1],
    [1, 'Rainbow Layer Cake', 'Colorful rainbow layers with vanilla cream', 799, JSON.stringify(['Vanilla','Strawberry']), JSON.stringify(['1kg','1.5kg','2kg']), JSON.stringify(['Rainbow Sprinkles','Edible Stars']), 0],
    [2, 'Elegant White Wedding Cake', 'Multi-tier white fondant wedding cake', 2499, JSON.stringify(['Vanilla','Almond','Lemon']), JSON.stringify(['2-tier','3-tier','4-tier']), JSON.stringify(['Fresh Flowers','Sugar Roses','Pearls']), 1],
    [3, 'Golden Anniversary Cake', 'Gold and white themed anniversary cake', 999, JSON.stringify(['Chocolate','Vanilla','Red Velvet']), JSON.stringify(['1kg','1.5kg','2kg']), JSON.stringify(['Gold Leaf','Edible Gold Dust']), 1],
    [4, 'Custom Photo Cake', 'Personalized cake with edible photo print', 699, JSON.stringify(['Chocolate','Vanilla','Strawberry','Butterscotch']), JSON.stringify(['500g','1kg','1.5kg','2kg']), JSON.stringify(['Edible Photo','Custom Message']), 0],
    [5, 'Assorted Cupcakes', 'Dozen assorted cupcakes with different flavors', 449, JSON.stringify(['Mixed','All Chocolate','All Vanilla']), JSON.stringify(['6 pcs','12 pcs','24 pcs']), JSON.stringify(['Buttercream Swirl','Sprinkles']), 0],
  ];
  for (const [cat, name, desc, price, flavors, sizes, toppings, featured] of cakes) {
    await db.run(
      'INSERT INTO cakes (category_id, name, description, base_price, flavors, sizes, toppings, is_featured) VALUES (?,?,?,?,?,?,?,?)',
      [cat, name, desc, price, flavors, sizes, toppings, featured]
    );
  }

  const templates = [
    ['Annual Reminder', 'reminder', `🎂 *Hello {customer_name}!*\n\nYour special occasion *{occasion_type}* is coming up on *{occasion_date}*! 🎉\n\n{last_order_details}\n\n🎁 *Special Offer:*\n{discount_offer}\n\n📦 Home Delivery Available!\n\n👉 Order Now: {order_link}\n\n— *Sweet Dreams Cake Shop*`],
    ['OTP Verification', 'otp', `🔐 *Verification Code*\n\nYour OTP for Sweet Dreams Cake Shop is: *{otp}*\n\nExpires in 10 minutes.\n\n— *Sweet Dreams Cake Shop*`],
    ['Registration Link', 'registration', `🎂 *Welcome to Sweet Dreams Cake Shop!*\n\nHello {customer_name}! Complete your registration:\n\n👉 {registration_link}\n\n(Valid for 48 hours)\n\n— *Sweet Dreams Cake Shop*`],
    ['Order Confirmation', 'order', `✅ *Order Confirmed!*\n\nHi {customer_name}! Your order #{order_number} is confirmed.\n\n💰 Total: ₹{total_amount}\n📅 Delivery: {delivery_date}\n\n— *Sweet Dreams Cake Shop*`],
    ['Thank You - Not Now', 'response', `😊 *Thank You, {customer_name}!*\n\nNo worries! We'll remind you again next year. 🎂\n\n— *Sweet Dreams Cake Shop*`],
  ];
  for (const [name, type, template] of templates) {
    await db.run('INSERT INTO message_templates (name, type, template) VALUES (?,?,?)', [name, type, template]);
  }

  await db.run(
    `INSERT INTO promotions (title, description, discount_type, discount_value, code, valid_from, valid_until, for_reminder)
     VALUES (?,?,?,?,?,date('now'),date('now','+365 days'),1)`,
    ['Occasion Special', '15% off for occasion reminders', 'percentage', 15, 'OCCASION15']
  );

  console.log('✅ Seed data inserted — Admin: admin@cakeshop.com / admin123');
}

module.exports = { getDb, initializeDatabase, seedInitialData };

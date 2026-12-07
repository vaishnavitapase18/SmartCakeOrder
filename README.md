# 🎂 Smart Cake Order Reminder & Booking System

A full-stack web application with Admin and Customer dashboards, automatic WhatsApp reminders, OTP verification, cake ordering, and payment features. It sends annual WhatsApp reminders before special occasions and supports online cake ordering, discounts, and home delivery.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** — Download from [nodejs.org](https://nodejs.org)
- A modern web browser (Chrome, Firefox, Edge)

### Installation

```bash
# 1. Clone / navigate to project
cd cake-reminder-system

# 2. Install backend
cd backend
npm install

# 3. Install frontend
cd ../frontend
npm install
npm install -D tailwindcss postcss autoprefixer

# 4. Start backend (in one terminal)
cd backend
npm run dev

# 5. Start frontend (in another terminal)
cd frontend
npm start
```

The app will open at **http://localhost:3000**

---

## 🔐 Default Login

| Role | Email / Phone | Password |
|------|---------------|----------|
| Admin | admin@cakeshop.com | admin123 |
| Customer | (register via phone OTP) | — |

---

## 📱 WhatsApp API Setup

By default the app runs in **MOCK mode** — all WhatsApp messages are printed to the backend console instead of actually being sent.

To enable real WhatsApp messaging:

1. Create a [Meta for Developers](https://developers.facebook.com) account
2. Create a WhatsApp Business App
3. Get your **Phone Number ID** and **Access Token**
4. Edit `backend/.env`:

```env
WHATSAPP_PHONE_NUMBER_ID=your_actual_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_actual_access_token
APP_URL=https://your-domain.com
```

---

## 🏗️ Project Structure

```
cake-reminder-system/
├── backend/
│   ├── src/
│   │   ├── models/
│   │   │   └── database.js        # SQLite schema + seed data
│   │   ├── routes/
│   │   │   ├── auth.js            # Login, OTP, registration
│   │   │   ├── admin.js           # All admin API endpoints
│   │   │   ├── customer.js        # All customer API endpoints
│   │   │   └── public.js          # Public endpoints (no auth)
│   │   ├── services/
│   │   │   ├── whatsappService.js # WhatsApp Business API integration
│   │   │   └── reminderScheduler.js # Cron job for annual reminders
│   │   ├── middleware/
│   │   │   └── auth.js            # JWT authentication + role guards
│   │   └── server.js              # Express app entry point
│   ├── data/                      # SQLite database (auto-created)
│   ├── .env                       # Configuration
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── LandingPage.js
    │   │   ├── AdminLogin.js
    │   │   ├── CustomerLogin.js
    │   │   ├── CustomerRegister.js
    │   │   ├── RegisterWithToken.js
    │   │   ├── ReminderResponse.js
    │   │   ├── admin/
    │   │   │   ├── Dashboard.js
    │   │   │   ├── Customers.js
    │   │   │   ├── CustomerDetail.js
    │   │   │   ├── Orders.js
    │   │   │   ├── OrderDetail.js
    │   │   │   ├── Cakes.js
    │   │   │   ├── Promotions.js
    │   │   │   ├── Reminders.js
    │   │   │   ├── Reports.js
    │   │   │   └── Templates.js
    │   │   └── customer/
    │   │       ├── Dashboard.js
    │   │       ├── CakeBrowse.js
    │   │       ├── CakeDetail.js
    │   │       ├── Cart.js
    │   │       ├── Orders.js
    │   │       ├── OrderDetail.js
    │   │       ├── Occasions.js
    │   │       ├── Profile.js
    │   │       └── Offers.js
    │   ├── components/shared/
    │   │   ├── AdminLayout.js     # Admin sidebar + header
    │   │   └── CustomerLayout.js  # Customer navbar + header
    │   ├── context/
    │   │   └── AuthContext.js     # Auth state + JWT management
    │   └── utils/
    │       └── api.js             # Axios client for all API calls
    └── package.json
```

---

## ✨ Feature Checklist

### Admin Dashboard
- [x] Dashboard with live stats (customers, orders, revenue, reminders)
- [x] Add/manage customers (registered & unregistered)
- [x] Add purchase history for unregistered customers
- [x] Add occasion dates per customer
- [x] Send registration link via WhatsApp
- [x] Manage cake products, categories, images, pricing
- [x] Create and manage promotions / discount codes
- [x] Manage orders with status updates and admin notes
- [x] View all WhatsApp reminder logs with responses
- [x] Manually trigger the reminder job
- [x] Sales reports with charts (revenue, top cakes)
- [x] Edit WhatsApp message templates

### Customer Dashboard
- [x] Secure login (password or OTP)
- [x] Registration via WhatsApp OTP verification
- [x] Registration via admin-sent token link
- [x] Personal profile management
- [x] Multiple occasions management
- [x] Browse cakes by category with search
- [x] Cake detail page with customization (flavor, size, toppings, message)
- [x] Shopping cart with quantity management
- [x] Order placement with delivery options
- [x] Promo code application at checkout
- [x] Multiple delivery addresses
- [x] Order tracking with progress bar
- [x] View previous orders and purchase history
- [x] Active promotions page with copy-to-clipboard

### Reminder System
- [x] Daily cron job (9:00 AM) scans upcoming occasions
- [x] Sends annual WhatsApp reminders 2–3 days before occasions
- [x] Includes previous purchase details in message
- [x] Includes active discount offers
- [x] Response tracking (Order Now / Not Now)
- [x] "Order Now" → checks registration → redirects appropriately
- [x] "Not Now" → sends thank-you, records response
- [x] Prevents duplicate reminders (once per year per occasion)

### Security
- [x] JWT authentication with role-based access
- [x] bcrypt password hashing (12 rounds)
- [x] OTP verification for phone numbers
- [x] Rate limiting on auth endpoints
- [x] Helmet.js security headers
- [x] Duplicate prevention via mobile number uniqueness
- [x] Token-based registration link expiry (48 hours)
- [x] OTP expiry (10 minutes)

---

## 🗄️ Database Schema

SQLite database with these tables:
- `admins` — Admin accounts
- `customers` — Registered & unregistered customers
- `occasions` — Customer occasion dates
- `cakes` — Cake products
- `cake_categories` — Product categories
- `orders` — Customer orders
- `order_items` — Line items per order
- `purchase_history` — Admin-entered purchase records
- `promotions` — Discount codes and offers
- `reminder_logs` — Reminder send history
- `delivery_addresses` — Customer delivery addresses
- `payments` — Payment records
- `message_templates` — Editable WhatsApp templates

---

## 🌐 API Endpoints

### Auth — `/api/auth`
| Method | Path | Description |
|--------|------|-------------|
| POST | `/admin/login` | Admin login |
| POST | `/customer/request-otp` | Send OTP to WhatsApp |
| POST | `/customer/verify-otp` | Verify OTP |
| POST | `/customer/register` | Complete registration |
| POST | `/customer/login` | Customer login (password) |
| GET | `/customer/status/:phone` | Check registration status |
| GET | `/register/:token` | Validate registration link |

### Admin — `/api/admin` (requires admin JWT)
Customers, cakes, orders, promotions, reminders, reports, templates

### Customer — `/api/customer` (requires customer JWT)
Profile, occasions, cakes, cart/orders, addresses, promotions

---

## 📋 Environment Variables

```env
PORT=5000
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=7d
WHATSAPP_API_URL=https://graph.facebook.com/v18.0
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_access_token
APP_URL=http://localhost:3000
OTP_EXPIRY_MINUTES=10
REMINDER_DAYS_BEFORE=3
NODE_ENV=development
```

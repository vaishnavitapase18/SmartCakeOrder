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

Without WhatsApp credentials, general WhatsApp messages run in **MOCK mode** and are printed to the backend console. Registration links are not mocked: the admin action reports an error unless real WhatsApp delivery is configured.

To send registration links to customers' WhatsApp accounts:

1. Create a [Meta for Developers](https://developers.facebook.com) account
2. Create a WhatsApp Business App
3. Get your **Phone Number ID** and a valid **Access Token**
4. In WhatsApp Manager, create and get approval for a utility template named `customer_registration`, in language `en`, with two body placeholders:
   - `{{1}}` for the customer's name
   - `{{2}}` for the registration link
5. Set `APP_URL` to the publicly accessible HTTPS URL of the deployed frontend. A localhost URL cannot be opened by customers.
6. Copy `backend/.env.example` to `backend/.env` and set:

```env
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_ACCESS_TOKEN=your_access_token
WHATSAPP_DEFAULT_COUNTRY_CODE=91
WHATSAPP_REGISTRATION_TEMPLATE=customer_registration
WHATSAPP_REGISTRATION_TEMPLATE_LANGUAGE=en
APP_URL=https://your-domain.com
```

For example, the approved template body can say: `Hi {{1}}, welcome to Sweet Dreams Cake Shop! Complete your registration using this link: {{2}} (link valid for 48 hours.)`

In the admin dashboard, open **Customers** and click **Send WhatsApp** for an unregistered customer. The customer's number must be reachable on WhatsApp and formatted with a country code, or be a 10-digit local number for the configured default country. Restart the backend after changing `.env`.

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
WHATSAPP_DEFAULT_COUNTRY_CODE=91
WHATSAPP_REGISTRATION_TEMPLATE=customer_registration
WHATSAPP_REGISTRATION_TEMPLATE_LANGUAGE=en
APP_URL=http://localhost:3000
OTP_EXPIRY_MINUTES=10
REMINDER_DAYS_BEFORE=3
NODE_ENV=development
```

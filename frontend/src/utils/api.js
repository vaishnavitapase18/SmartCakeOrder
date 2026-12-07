import axios from 'axios';

const API = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

// Attach JWT token to all requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 (auto logout)
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

// ─── AUTH ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  adminLogin: (data) => API.post('/auth/admin/login', data),
  customerLogin: (data) => API.post('/auth/customer/login', data),
  requestOTP: (data) => API.post('/auth/customer/request-otp', data),
  verifyOTP: (data) => API.post('/auth/customer/verify-otp', data),
  register: (data) => API.post('/auth/customer/register', data),
  validateToken: (token) => API.get(`/auth/register/${token}`),
  checkStatus: (number) => API.get(`/auth/customer/status/${number}`),
  me: () => API.get('/auth/me'),
};

// ─── ADMIN ────────────────────────────────────────────────────────────────────
export const adminAPI = {
  dashboard: () => API.get('/admin/dashboard'),
  // Customers
  getCustomers: (params) => API.get('/admin/customers', { params }),
  getCustomer: (id) => API.get(`/admin/customers/${id}`),
  createCustomer: (data) => API.post('/admin/customers', data),
  updateCustomer: (id, data) => API.put(`/admin/customers/${id}`, data),
  sendRegLink: (id) => API.post(`/admin/customers/${id}/send-registration-link`),
  addPurchaseHistory: (id, data) => API.post(`/admin/customers/${id}/purchase-history`, data),
  addOccasion: (id, data) => API.post(`/admin/customers/${id}/occasions`, data),
  // Cakes
  getCakes: () => API.get('/admin/cakes'),
  createCake: (data) => API.post('/admin/cakes', data),
  updateCake: (id, data) => API.put(`/admin/cakes/${id}`, data),
  deleteCake: (id) => API.delete(`/admin/cakes/${id}`),
  getCategories: () => API.get('/admin/categories'),
  createCategory: (data) => API.post('/admin/categories', data),
  // Promotions
  getPromotions: () => API.get('/admin/promotions'),
  createPromotion: (data) => API.post('/admin/promotions', data),
  updatePromotion: (id, data) => API.put(`/admin/promotions/${id}`, data),
  // Orders
  getOrders: (params) => API.get('/admin/orders', { params }),
  getOrder: (id) => API.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, data) => API.put(`/admin/orders/${id}/status`, data),
  // Reminders
  getReminders: () => API.get('/admin/reminders'),
  sendManualReminder: (data) => API.post('/admin/reminders/send-manual', data),
  runReminderJob: () => API.post('/admin/reminders/run-job'),
  // Reports
  getSalesReport: (params) => API.get('/admin/reports/sales', { params }),
  // Templates
  getTemplates: () => API.get('/admin/templates'),
  updateTemplate: (id, data) => API.put(`/admin/templates/${id}`, data),
  sendWhatsApp: (data) => API.post('/admin/whatsapp/send', data),
};

// ─── CUSTOMER ─────────────────────────────────────────────────────────────────
export const customerAPI = {
  getProfile: () => API.get('/customer/profile'),
  updateProfile: (data) => API.put('/customer/profile', data),
  // Occasions
  getOccasions: () => API.get('/customer/occasions'),
  addOccasion: (data) => API.post('/customer/occasions', data),
  updateOccasion: (id, data) => API.put(`/customer/occasions/${id}`, data),
  deleteOccasion: (id) => API.delete(`/customer/occasions/${id}`),
  // Cakes
  getCakes: (params) => API.get('/customer/cakes', { params }),
  getCake: (id) => API.get(`/customer/cakes/${id}`),
  getCategories: () => API.get('/customer/categories'),
  // Promotions
  getPromotions: () => API.get('/customer/promotions'),
  validatePromo: (data) => API.post('/customer/promotions/validate', data),
  // Addresses
  getAddresses: () => API.get('/customer/addresses'),
  addAddress: (data) => API.post('/customer/addresses', data),
  updateAddress: (id, data) => API.put(`/customer/addresses/${id}`, data),
  deleteAddress: (id) => API.delete(`/customer/addresses/${id}`),
  // Orders
  getOrders: () => API.get('/customer/orders'),
  getOrder: (id) => API.get(`/customer/orders/${id}`),
  placeOrder: (data) => API.post('/customer/orders', data),
  // History & Reminders
  getPurchaseHistory: () => API.get('/customer/purchase-history'),
  getReminders: () => API.get('/customer/reminders'),
};

// ─── PUBLIC ───────────────────────────────────────────────────────────────────
export const publicAPI = {
  getCakes: (params) => API.get('/public/cakes', { params }),
  getCategories: () => API.get('/public/categories'),
  reminderResponse: (data) => API.post('/public/reminder-response', data),
  validateToken: (token) => API.get(`/public/validate-token/${token}`),
};

export default API;

const axios = require('axios');

const WHATSAPP_API_URL = process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0';
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;

/**
 * Send a WhatsApp text message via Meta Cloud API
 */
async function sendWhatsAppMessage(to, message) {
  // Normalize phone number (remove spaces, dashes, ensure no leading +)
  const normalizedTo = to.replace(/\D/g, '');

  // If WhatsApp is not configured, log and return mock response (dev mode)
  if (!PHONE_NUMBER_ID || PHONE_NUMBER_ID === 'your_phone_number_id') {
    console.log(`📱 [WhatsApp MOCK] To: ${normalizedTo}`);
    console.log(`📝 Message:\n${message}`);
    return {
      success: true,
      messageId: `mock_${Date.now()}`,
      mock: true,
    };
  }

  try {
    const response = await axios.post(
      `${WHATSAPP_API_URL}/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedTo,
        type: 'text',
        text: {
          preview_url: false,
          body: message,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return {
      success: true,
      messageId: response.data.messages?.[0]?.id,
      mock: false,
    };
  } catch (error) {
    console.error('WhatsApp API Error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.error?.message || error.message,
    };
  }
}

/**
 * Generate OTP (6-digit)
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Send OTP via WhatsApp
 */
async function sendOTP(phoneNumber, otp) {
  const message = `🔐 *Verification Code*\n\nYour OTP for Sweet Dreams Cake Shop is: *${otp}*\n\nThis code expires in 10 minutes. Do not share it with anyone.\n\n— *Sweet Dreams Cake Shop*`;
  return await sendWhatsAppMessage(phoneNumber, message);
}

/**
 * Send registration link
 */
async function sendRegistrationLink(phoneNumber, customerName, registrationLink) {
  const message = `🎂 *Welcome to Sweet Dreams Cake Shop!*\n\nHello ${customerName}! Thank you for your purchase.\n\nComplete your registration to:\n✅ View your order history\n✅ Get exclusive offers\n✅ Easy reordering\n✅ Track deliveries\n\n👉 Register here: ${registrationLink}\n\n(Link valid for 48 hours)\n\n— *Sweet Dreams Cake Shop*`;
  return await sendWhatsAppMessage(phoneNumber, message);
}

/**
 * Send annual reminder
 */
async function sendAnnualReminder(customer, occasion, lastPurchaseDetails, discountOffer) {
  const occasionDate = new Date(occasion.occasion_date);
  const formattedDate = occasionDate.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  const orderLink = `${process.env.APP_URL}/reminder-response?customerId=${customer.id}`;

  const message = `🎂 *Hello ${customer.name}!*\n\nYour special occasion *${occasion.occasion_type}* is coming up on *${formattedDate}*! 🎉\n\n${lastPurchaseDetails ? `We made your cake last time:\n📦 ${lastPurchaseDetails}\n\n` : ''}${discountOffer ? `🎁 *Special Offer for You:*\n${discountOffer}\n\n` : ''}📦 Home Delivery Available!\n\nWould you like to place an order?\n👉 Click to *Order Now*: ${orderLink}?action=order\n👉 Reply *NOT NOW* if you'll skip this time\n\nWe'd love to make your occasion extra special! 🎂✨\n\n— *Sweet Dreams Cake Shop*`;

  return await sendWhatsAppMessage(customer.whatsapp_number, message);
}

/**
 * Send order confirmation
 */
async function sendOrderConfirmation(phoneNumber, customerName, orderDetails) {
  const message = `✅ *Order Confirmed!*\n\nHi ${customerName}!\n\nYour order #${orderDetails.orderNumber} has been confirmed.\n\n🎂 Total: ₹${orderDetails.total}\n📅 Delivery Date: ${orderDetails.deliveryDate || 'As scheduled'}\n\nWe'll notify you when your order is ready!\n\n— *Sweet Dreams Cake Shop*`;
  return await sendWhatsAppMessage(phoneNumber, message);
}

/**
 * Send thank you message for "not now" response
 */
async function sendThankYouMessage(phoneNumber, customerName, occasionType) {
  const message = `😊 *Thank You, ${customerName}!*\n\nNo worries at all! We'll be here when you're ready.\n\nWe'll remind you again closer to your *${occasionType}* next year. 🎂\n\nFeel free to visit us anytime!\n\n— *Sweet Dreams Cake Shop*`;
  return await sendWhatsAppMessage(phoneNumber, message);
}

module.exports = {
  sendWhatsAppMessage,
  generateOTP,
  sendOTP,
  sendRegistrationLink,
  sendAnnualReminder,
  sendOrderConfirmation,
  sendThankYouMessage,
};

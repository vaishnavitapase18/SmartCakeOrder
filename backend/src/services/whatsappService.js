const axios = require('axios');

function normalizeWhatsAppNumber(phoneNumber) {
  const digits = String(phoneNumber || '').replace(/\D/g, '');
  const countryCode = String(process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '91').replace(/\D/g, '');
  let normalized = digits;

  if (digits.length === 10) {
    normalized = `${countryCode}${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    normalized = `${countryCode}${digits.slice(1)}`;
  }

  if (!/^[1-9]\d{7,14}$/.test(normalized)) {
    throw new Error('Enter a valid WhatsApp number with its country code.');
  }

  return normalized;
}

function getWhatsAppConfig() {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  return {
    apiUrl: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0',
    phoneNumberId: phoneNumberId && phoneNumberId !== 'your_phone_number_id' ? phoneNumberId : null,
    accessToken: accessToken && accessToken !== 'your_whatsapp_access_token' ? accessToken : null,
  };
}

async function sendCloudApiMessage(to, payload) {
  const config = getWhatsAppConfig();
  if (!config.phoneNumberId || !config.accessToken) {
    return {
      success: false,
      error: 'WhatsApp is not configured. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in backend/.env.',
    };
  }

  let normalizedTo;
  try {
    normalizedTo = normalizeWhatsAppNumber(to);
  } catch (error) {
    return { success: false, error: error.message };
  }

  try {
    const response = await axios.post(
      `${config.apiUrl}/${config.phoneNumberId}/messages`,
      { messaging_product: 'whatsapp', recipient_type: 'individual', to: normalizedTo, ...payload },
      {
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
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
    const message = error.response?.data?.error?.message || error.message;
    console.error('WhatsApp API Error:', message);
    return { success: false, error: message };
  }
}

/**
 * Send a WhatsApp text message via Meta Cloud API
 */
async function sendWhatsAppMessage(to, message) {
  let normalizedTo;
  try {
    normalizedTo = normalizeWhatsAppNumber(to);
  } catch (error) {
    return { success: false, error: error.message };
  }

  // If WhatsApp is not configured, log and return mock response (dev mode)
  const config = getWhatsAppConfig();
  if (!config.phoneNumberId) {
    console.log(`📱 [WhatsApp MOCK] To: ${normalizedTo}`);
    console.log(`📝 Message:\n${message}`);
    return {
      success: true,
      messageId: `mock_${Date.now()}`,
      mock: true,
    };
  }

  return sendCloudApiMessage(to, {
    type: 'text',
    text: { preview_url: false, body: message },
  });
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
  return sendCloudApiMessage(phoneNumber, {
    type: 'template',
    template: {
      name: process.env.WHATSAPP_REGISTRATION_TEMPLATE || 'customer_registration',
      language: { code: process.env.WHATSAPP_REGISTRATION_TEMPLATE_LANGUAGE || 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: customerName },
          { type: 'text', text: registrationLink },
        ],
      }],
    },
  });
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

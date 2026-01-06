const axios = require('axios');

const DARAJA_AUTH_URL = 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials';
const DARAJA_STK_PUSH_URL = 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest';

/**
 * Get access token from Safaricom Daraja API
 * Uses OAuth 2.0 Client Credentials flow
 * @returns {Promise<string>} - Access token
 */
const getAccessToken = async () => {
  try {
    const auth = Buffer.from(
      `${process.env.DARAJA_CONSUMER_KEY}:${process.env.DARAJA_CONSUMER_SECRET}`
    ).toString('base64');

    const response = await axios.get(DARAJA_AUTH_URL, {
      headers: {
        Authorization: `Basic ${auth}`,
      },
    });

    return response.data.access_token;
  } catch (error) {
    console.error('Error getting access token:', error.message);
    throw new Error('Failed to get Daraja access token');
  }
};

/**
 * Generate timestamp in format: YYYYMMDDHHmmss
 * @returns {string} - Formatted timestamp
 */
const generateTimestamp = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  return `${year}${month}${day}${hours}${minutes}${seconds}`;
};

/**
 * Generate password for STK Push request
 * Password = Base64(Shortcode + Passkey + Timestamp)
 * @param {string} timestamp - Formatted timestamp
 * @returns {string} - Base64 encoded password
 */
const generatePassword = (timestamp) => {
  const passwordString = `${process.env.DARAJA_SHORTCODE}${process.env.DARAJA_PASSKEY}${timestamp}`;
  return Buffer.from(passwordString).toString('base64');
};

/**
 * Initiate STK Push request to customer's phone
 * Triggers M-Pesa prompt on customer's phone
 * @param {string} phoneNumber - Customer phone number (format: 254xxxxxxxxx)
 * @param {number} amount - Amount to charge (in KES)
 * @param {string} accountReference - Order/Account reference
 * @param {string} transactionDesc - Transaction description
 * @returns {Promise<object>} - Response from Daraja API
 */
const initiateStkPush = async (phoneNumber, amount, accountReference, transactionDesc) => {
  try {
    const accessToken = await getAccessToken();
    const timestamp = generateTimestamp();
    const password = generatePassword(timestamp);

    const payload = {
      BusinessShortCode: process.env.DARAJA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPaymentMobileNumberPaging',
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: process.env.DARAJA_SHORTCODE,
      PhoneNumber: phoneNumber,
      CallBackURL: process.env.DARAJA_CALLBACK_URL,
      AccountReference: accountReference,
      TransactionDesc: transactionDesc,
    };

    const response = await axios.post(DARAJA_STK_PUSH_URL, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error('Error initiating STK Push:', error.message);
    throw new Error('Failed to initiate M-Pesa payment');
  }
};

module.exports = {
  getAccessToken,
  generateTimestamp,
  generatePassword,
  initiateStkPush,
};

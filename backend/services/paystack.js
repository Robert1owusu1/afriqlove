// Talks to Paystack. The secret key is used only here and for webhook signatures.
import axios from 'axios';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const request = async (method, path, data) => {
  if (!env.PAYSTACK_SECRET_KEY) throw new HttpError(503, 'Payments are not set up');
  try {
    const response = await axios({
      method, data, url: `https://api.paystack.co${path}`, timeout: 15000,
      headers: { Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}` },
    });
    return response.data.data;
  } catch (error) {
    // The axios error contains the authorization header, so only the status is logged.
    console.error(`Paystack ${method} request failed with status ${error.response?.status ?? error.code}`);
    throw new HttpError(502, 'The payment provider could not be reached. Please try again.');
  }
};

export const paystack = {
  initialize: ({ email, amountPesewas, reference, channels, orderId }) =>
    request('post', '/transaction/initialize', {
      email, amount: amountPesewas, currency: 'GHS', reference, channels, metadata: { orderId },
    }),
  verify: (reference) => request('get', `/transaction/verify/${encodeURIComponent(reference)}`),
};

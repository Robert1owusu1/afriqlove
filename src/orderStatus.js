// The words shown for each status the server can send.
export const ORDER_STATUS = { pending: 'Received', processing: 'Being prepared', shipped: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };
export const PAYMENT_STATUS = { pending: 'Not paid', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded' };
export const showDate = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { errorMessage } from '../errorMessage';
import { reportProblem } from '../problems';
import { apiSlice } from '../slices/apslice';
import { useLazyGetOrderByIdQuery } from '../slices/ordersApiSlice';
import { useInitializePaymentMutation, useVerifyPaymentMutation } from '../slices/paymentsApiSlice';
import { countStep } from '../visits';

export const NOT_RECEIVED = 'We have not received a payment. If you approved one on your phone, wait a moment and look at your order before you pay again.';

// Opens the Paystack window for an order that already exists.
// The server decides the amount and confirms the payment. This page never marks anything as paid.
// token: only for a guest order. Gives back { result: 'paid' | 'checking' | 'closed' } or { error, cancelled }.
export default function usePayment() {
  const [paying, setPaying] = useState(false);
  const [initializePayment] = useInitializePaymentMutation();
  const [verifyPayment] = useVerifyPaymentMutation();
  const [getOrder] = useLazyGetOrderByIdQuery();
  const dispatch = useDispatch();

  const pay = async (orderId, { paymentMethod, token } = {}) => {
    setPaying(true);
    try {
      const { accessCode, reference } = await initializePayment({ orderId, paymentMethod, token }).unwrap();
      const { default: PaystackPop } = await import('@paystack/inline-js');
      const closed = await new Promise((resolve, reject) => {
        new PaystackPop().resumeTransaction(accessCode, {
          onSuccess: () => resolve('done'),
          onCancel: () => resolve('closed'),
          onError: () => reject(new Error('Paystack')),
        });
      });
      // Checked even when the window was closed: Mobile Money can be approved on the phone afterwards.
      try {
        const { paid } = await verifyPayment({ reference, token }).unwrap();
        if (paid) countStep('paid');
        return { result: paid ? 'paid' : closed === 'closed' ? 'closed' : 'checking' };
      } catch {
        // Paystack also tells the server directly, so the customer must not be asked to pay again.
        return { result: 'checking' };
      }
    } catch (error) {
      // The server refuses an order that was paid in the meantime. That is good news, not an error.
      if (error?.status === 409) {
        const { data: order } = await getOrder({ orderId, token });
        if (order?.paymentStatus === 'paid') return { result: 'paid' };
        if (order?.orderStatus === 'cancelled') return { error: 'This order was cancelled. Please try again to place a new one.', cancelled: true };
      }
      // No status: the server answered, but the Paystack window itself failed.
      if (!error?.status) reportProblem(`The payment window did not open: ${error?.message}`);
      return { error: errorMessage(error, 'The payment window did not open. Please try again.') };
    } finally {
      setPaying(false);
      dispatch(apiSlice.util.invalidateTags(['Order']));
    }
  };
  return { pay, paying };
}

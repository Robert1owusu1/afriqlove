import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { errorMessage } from '../errorMessage';
import { apiSlice } from '../slices/apslice';
import { useInitializePaymentMutation, useVerifyPaymentMutation } from '../slices/paymentsApiSlice';

// Opens the Paystack window for an order that already exists.
// The server decides the amount and confirms the payment. This page never marks anything as paid.
// Gives back { result: 'paid' | 'checking' | 'cancelled' } or { error }.
export default function usePayment() {
  const [paying, setPaying] = useState(false);
  const [initializePayment] = useInitializePaymentMutation();
  const [verifyPayment] = useVerifyPaymentMutation();
  const dispatch = useDispatch();

  const pay = async (orderId) => {
    setPaying(true);
    try {
      const { accessCode, reference } = await initializePayment(orderId).unwrap();
      const { default: PaystackPop } = await import('@paystack/inline-js');
      const closed = await new Promise((resolve, reject) => {
        new PaystackPop().resumeTransaction(accessCode, {
          onSuccess: () => resolve('done'),
          onCancel: () => resolve('cancelled'),
          onError: () => reject(new Error('Paystack')),
        });
      });
      if (closed === 'cancelled') return { result: 'cancelled' };
      try {
        const { paid } = await verifyPayment(reference).unwrap();
        return { result: paid ? 'paid' : 'checking' };
      } catch {
        // Paystack also tells the server directly, so the customer must not be asked to pay again.
        return { result: 'checking' };
      }
    } catch (error) {
      return { error: errorMessage(error, 'The payment window did not open. Please try again.') };
    } finally {
      setPaying(false);
      dispatch(apiSlice.util.invalidateTags(['Order']));
    }
  };
  return { pay, paying };
}

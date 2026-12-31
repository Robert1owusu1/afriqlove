import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaEnvelope, FaReceipt } from 'react-icons/fa';
import Field from '../../components/ui/Field';
import { errorMessage } from '../../errorMessage';
import { isEmail } from '../../ghana';
import usePageTitle from '../../hooks/usePageTitle';
import { useFindOrderMutation } from '../../slices/ordersApiSlice';

export default function TrackOrder() {
  usePageTitle('Track your order');
  const navigate = useNavigate();
  const [find, { isLoading }] = useFindOrderMutation();
  const [form, setForm] = useState({ orderNumber: '', email: '' });
  const [errors, setErrors] = useState({});
  const change = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  };
  const submit = async (event) => {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const found = {
      ...(form.orderNumber.trim().length < 5 ? { orderNumber: 'Enter your order number. It starts with ORD' } : {}),
      ...(isEmail(form.email) ? {} : { email: 'Enter the email you used for the order' }),
    };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return elements[first].focus();
    try {
      const { id, token } = await find({ orderNumber: form.orderNumber.trim(), email: form.email.trim() }).unwrap();
      navigate(`/order/${id}#${token}`);
    } catch (error) {
      setErrors({ form: errorMessage(error) });
    }
  };
  return (
    <div className="bg-soft"><div className="container max-w-xl py-10 sm:py-14">
      <h1 className="text-center text-3xl sm:text-4xl">Track your order</h1>
      <p className="mt-3 text-center text-muted">See where your kente is, pay for an order or review your cloth.</p>
      <form onSubmit={submit} noValidate className="panel mt-8 space-y-5 border-0 p-5 shadow-xl sm:p-8">
        {errors.form && <p role="alert" className="rounded-md bg-danger-soft p-4 font-semibold">{errors.form}</p>}
        <Field icon={FaReceipt} label="Order number" name="orderNumber" value={form.orderNumber} onChange={change} error={errors.orderNumber} autoComplete="off" maxLength={100} placeholder="ORD-…" />
        <Field icon={FaEnvelope} label="Email" name="email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={change} error={errors.email} />
        <button type="submit" disabled={isLoading} className="btn btn-primary w-full text-lg">{isLoading ? 'Looking…' : 'Find my order'}</button>
      </form>
      <p className="mt-6 text-center">Ordered with an account? <Link to="/profile?section=orders" className="text-link inline-flex min-h-11 items-center">See my orders</Link></p>
    </div></div>
  );
}

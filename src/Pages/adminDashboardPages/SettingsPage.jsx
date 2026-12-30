import { useState } from 'react';
import { toast } from 'react-toastify';
import { BRAND } from '../../brand';
import { AdminTitle } from '../../components/admin/AdminList';
import Field from '../../components/ui/Field';
import { ErrorState, Loading } from '../../components/ui/States';
import { errorMessage, fieldErrors } from '../../errorMessage';
import { useGetSettingsQuery, useUpdateSettingsMutation } from '../../slices/settingsApiSlice';

const Form = ({ settings }) => {
  const [form, setForm] = useState({ email: settings.email, taxRate: String(settings.taxRate), shippingCost: String(settings.shippingCost) });
  const [errors, setErrors] = useState({});
  const [save, { isLoading }] = useUpdateSettingsMutation();
  const change = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  };
  const submit = async (event) => {
    event.preventDefault();
    const tax = Number(form.taxRate);
    const found = {
      ...(form.taxRate === '' || !(tax >= 0 && tax <= 100) ? { taxRate: 'Enter a number from 0 to 100' } : {}),
      ...(form.shippingCost === '' || !(Number(form.shippingCost) >= 0) ? { shippingCost: 'Enter 0 or more' } : {}),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      await save({ email: form.email.trim(), taxRate: tax, shippingCost: Number(form.shippingCost) }).unwrap();
      toast.success('Settings saved');
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(errorMessage(error, 'The settings were not saved. Please try again.'));
    }
  };
  const props = (name, label) => ({ name, label, value: form[name], onChange: change, error: errors[name] });
  return (
    <form onSubmit={submit} noValidate className="panel max-w-xl space-y-5 p-5 sm:p-6">
      <Field {...props('shippingCost', `Delivery fee in ${BRAND.currency}`)} type="number" inputMode="decimal" min="0" step="0.01" hint={`Used on orders below ${BRAND.currency} 50. Larger orders have free delivery.`} />
      <Field {...props('taxRate', 'Tax in %')} type="number" inputMode="decimal" min="0" max="100" step="0.01" hint="Added on top of the price of the cloth. Use 0 for no tax." />
      <Field {...props('email', 'Shop email')} type="email" optional hint="New paid orders are announced here. Customers do not see it." />
      <button type="submit" disabled={isLoading} className="btn btn-primary">{isLoading ? 'Saving…' : 'Save settings'}</button>
    </form>
  );
};

export default function SettingsPage() {
  const { data, isLoading, error, refetch } = useGetSettingsQuery();
  return (
    <>
      <AdminTitle title="Settings" />
      {data ? <Form settings={data} /> : isLoading ? <Loading /> : <ErrorState title="The settings did not load" message={errorMessage(error)} onRetry={refetch} />}
    </>
  );
}

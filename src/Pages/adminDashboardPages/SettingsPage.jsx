import { useState } from 'react';
import { toast } from 'react-toastify';
import { BRAND } from '../../brand';
import SetupList from '../../components/admin/SetupList';
import { AdminTitle } from '../../components/admin/AdminList';
import Field from '../../components/ui/Field';
import { ErrorState, Loading } from '../../components/ui/States';
import { errorMessage, fieldErrors } from '../../errorMessage';
import { REGIONS } from '../../ghana';
import { useGetSettingsQuery, useUpdateSettingsMutation } from '../../slices/settingsApiSlice';

const Form = ({ settings }) => {
  const [form, setForm] = useState({ email: settings.email, taxRate: String(settings.taxRate), shippingCost: String(settings.shippingCost), freeFrom: String(settings.deliveryFees.freeFrom ?? '') });
  const [regions, setRegions] = useState(() => Object.fromEntries(REGIONS.map((name) => [name, String(settings.deliveryFees.regions[name] ?? '')])));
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
      ...(form.freeFrom !== '' && !(Number(form.freeFrom) >= 0) ? { freeFrom: 'Enter an amount, or leave it empty' } : {}),
      ...(REGIONS.some((name) => regions[name] !== '' && !(Number(regions[name]) >= 0)) ? { regions: 'Every fee must be 0 or more' } : {}),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    try {
      const fees = Object.fromEntries(REGIONS.filter((name) => regions[name] !== '').map((name) => [name, Number(regions[name])]));
      const deliveryFees = { freeFrom: form.freeFrom === '' ? null : Number(form.freeFrom), regions: fees };
      await save({ email: form.email.trim(), taxRate: tax, shippingCost: Number(form.shippingCost), deliveryFees }).unwrap();
      toast.success('Settings saved');
    } catch (error) {
      setErrors(fieldErrors(error));
      toast.error(errorMessage(error, 'The settings were not saved. Please try again.'));
    }
  };
  const props = (name, label) => ({ name, label, value: form[name], onChange: change, error: errors[name] });
  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-6">
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="text-xl">Delivery</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field {...props('shippingCost', `Usual fee in ${BRAND.currency}`)} type="number" inputMode="decimal" min="0" step="0.01" hint="For every region without its own fee below." />
          <Field {...props('freeFrom', `Free delivery from ${BRAND.currency}`)} type="number" inputMode="decimal" min="0" step="0.01" optional hint="Orders of this amount or more pay no delivery. Leave empty to always charge." />
        </div>
        <fieldset aria-describedby="regions-note">
          <legend className="font-semibold">Fee for each region in {BRAND.currency}</legend>
          <p id="regions-note" className={`mt-1 text-sm ${errors.regions ? 'font-semibold text-danger' : 'text-muted'}`}>{errors.regions ?? 'Fill in only the regions that differ from the usual fee.'}</p>
          <div className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {REGIONS.map((name) => (
              <label key={name} className="flex items-center justify-between gap-3">{name}
                <input type="number" inputMode="decimal" min="0" step="0.01" value={regions[name]} placeholder={form.shippingCost} onChange={(event) => { setRegions({ ...regions, [name]: event.target.value }); setErrors({ ...errors, regions: undefined }); }} className="field w-28 text-right" />
              </label>
            ))}
          </div>
        </fieldset>
      </section>
      <section className="panel space-y-5 p-5 sm:p-6">
        <h2 className="text-xl">Tax and email</h2>
      <Field {...props('taxRate', 'Tax in %')} type="number" inputMode="decimal" min="0" max="100" step="0.01" hint="Added on top of the price of the cloth. Use 0 for no tax." />
      <Field {...props('email', 'Shop email')} type="email" optional hint="New paid orders and problems with the website are announced here. Customers do not see it." />
      </section>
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
      <div className="mt-10 max-w-3xl"><SetupList /></div>
    </>
  );
}

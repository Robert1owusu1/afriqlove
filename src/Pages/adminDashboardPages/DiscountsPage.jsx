import { useState } from 'react';
import { toast } from 'react-toastify';
import { BRAND } from '../../brand';
import AdminList, { AdminTitle } from '../../components/admin/AdminList';
import Dialog from '../../components/ui/Dialog';
import Field from '../../components/ui/Field';
import { errorMessage, fieldErrors } from '../../errorMessage';
import { cedis } from '../../money';
import { showDate } from '../../orderStatus';
import { useCreateDiscountMutation, useGetDiscountsQuery, useSwitchDiscountMutation } from '../../slices/adminApiSlice';

const worth = ({ kind, value }) => (kind === 'percent' ? `${Number(value)}% off` : `${cedis(value)} off`);
const stateOf = (code) => {
  if (!code.active) return ['Off', 'bg-sunk'];
  if (code.late) return ['Ended', 'bg-sunk'];
  if (code.maxUses !== null && code.uses >= code.maxUses) return ['Used up', 'bg-sunk'];
  if (code.early) return ['Starts later', 'bg-gold/25'];
  return ['On', 'bg-good-soft'];
};

const NewCode = ({ onClose }) => {
  const [create, { isLoading }] = useCreateDiscountMutation();
  const [form, setForm] = useState({ code: '', kind: 'percent', value: '', minSpend: '', startsOn: '', endsOn: '', maxUses: '' });
  const [errors, setErrors] = useState({});
  const change = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: name === 'code' ? value.toUpperCase().replace(/\s/g, '') : value });
    setErrors({ ...errors, [name]: undefined });
  };
  const props = (name, label) => ({ name, label, value: form[name], onChange: change, error: errors[name] });
  const submit = async (event) => {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const value = Number(form.value);
    const found = {
      ...(/^[A-Z0-9-]{3,40}$/.test(form.code) ? {} : { code: 'Use 3 or more letters and numbers, without spaces' }),
      ...(value > 0 && (form.kind === 'amount' || value <= 90) ? {} : { value: form.kind === 'percent' ? 'Enter a number from 1 to 90' : 'Enter an amount above 0' }),
      ...(form.maxUses === '' || (Number.isInteger(Number(form.maxUses)) && Number(form.maxUses) > 0) ? {} : { maxUses: 'Enter a whole number above 0' }),
    };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return elements[first].focus();
    try {
      await create({
        code: form.code, kind: form.kind, value, minSpend: Number(form.minSpend) || 0,
        startsOn: form.startsOn || null, endsOn: form.endsOn || null, maxUses: form.maxUses === '' ? null : Number(form.maxUses),
      }).unwrap();
      toast.success(`${form.code} is ready to share`);
      onClose();
    } catch (error) {
      setErrors({ ...fieldErrors(error), form: errorMessage(error, 'The code was not saved. Please try again.') });
    }
  };
  return (
    <Dialog title="New discount code" onClose={onClose} wide form>
      <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
        {errors.form && <p role="alert" className="rounded-md bg-danger-soft p-4 font-semibold sm:col-span-2">{errors.form}</p>}
        <Field {...props('code', 'Code')} maxLength={40} autoComplete="off" hint="Short and easy to say, such as WEDDING10." className="sm:col-span-2" />
        <Field {...props('kind', 'Kind')} as="select"><option value="percent">Percentage off</option><option value="amount">Amount off</option></Field>
        <Field {...props('value', form.kind === 'percent' ? 'How many percent' : `Amount in ${BRAND.currency}`)} type="number" inputMode="decimal" min="0" step="0.01" hint="Taken off the cloth, not off the delivery." />
        <Field {...props('startsOn', 'First day')} type="date" optional />
        <Field {...props('endsOn', 'Last day')} type="date" optional />
        <Field {...props('minSpend', `Only from ${BRAND.currency}`)} type="number" inputMode="decimal" min="0" step="0.01" optional hint="The least a customer must buy." />
        <Field {...props('maxUses', 'How many orders')} type="number" inputMode="numeric" min="1" step="1" optional hint="Leave empty for no limit. Paid orders count." />
        <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
          <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary">{isLoading ? 'Saving…' : 'Create code'}</button>
        </div>
      </form>
    </Dialog>
  );
};

export default function DiscountsPage() {
  const query = useGetDiscountsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [change, { isLoading }] = useSwitchDiscountMutation();
  const [adding, setAdding] = useState(false);
  const turn = async ({ id, code, active }) => {
    try {
      await change({ id, active: !active }).unwrap();
      toast.success(`${code} is ${active ? 'off' : 'on'}`);
    } catch (error) {
      toast.error(errorMessage(error, 'The code was not changed. Please try again.'));
    }
  };
  const columns = [
    { name: 'Code', main: true, cell: (code) => <span className="break-all text-lg font-bold">{code.code}</span> },
    { name: 'Worth', cell: (code) => <span>{worth(code)}{Number(code.minSpend) > 0 && <span className="block text-sm text-muted">from {cedis(code.minSpend)}</span>}</span> },
    { name: 'Days', cell: (code) => <span className="text-sm">{code.startsOn && `From ${showDate(code.startsOn)} `}{code.endsOn ? `until ${showDate(code.endsOn)}` : !code.startsOn && 'Always'}</span> },
    { name: 'Used', cell: (code) => <span className="tabular-nums">{code.uses}{code.maxUses !== null && ` of ${code.maxUses}`}</span> },
    { name: 'State', cell: (code) => { const [name, colour] = stateOf(code); return <span className={`whitespace-nowrap rounded-sm px-2 py-0.5 text-sm font-semibold ${colour}`}>{name}</span>; } },
    { name: 'Change', cell: (code) => <button type="button" disabled={isLoading} onClick={() => turn(code)} className="text-link min-h-11 min-w-11 whitespace-nowrap" aria-label={`Turn ${code.code} ${code.active ? 'off' : 'on'}`}>Turn {code.active ? 'off' : 'on'}</button> },
  ];
  return (
    <>
      <AdminTitle title="Discounts" count={query.data?.length}><button type="button" onClick={() => setAdding(true)} className="btn btn-primary">New code</button></AdminTitle>
      <AdminList label="Discount codes" query={query} rows={query.data ?? []} columns={columns} empty="No discount codes yet" />
      {adding && <NewCode onClose={() => setAdding(false)} />}
    </>
  );
}

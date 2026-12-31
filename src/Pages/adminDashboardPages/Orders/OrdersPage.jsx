import { useState } from 'react';
import { toast } from 'react-toastify';
import { FaWhatsapp } from 'react-icons/fa';
import { BRAND, whatsappTo } from '../../../brand';
import AdminList, { AdminTitle } from '../../../components/admin/AdminList';
import { OutLink } from '../../../components/ui/ContactLinks';
import Dialog from '../../../components/ui/Dialog';
import Field from '../../../components/ui/Field';
import Status from '../../../components/ui/Status';
import { downloadCsv } from '../../../csv';
import { errorMessage } from '../../../errorMessage';
import { cedis } from '../../../money';
import { ORDER_STATUS, PAYMENT_STATUS, showDate } from '../../../orderStatus';
import { useGetAllOrdersQuery, useUpdateOrderMutation } from '../../../slices/ordersApiSlice';

const SORTS = {
  newest: ['Newest first', (a, b) => b.id - a.id],
  oldest: ['Oldest first', (a, b) => a.id - b.id],
  highest: ['Highest amount', (a, b) => b.totalAmount - a.totalAmount],
  lowest: ['Lowest amount', (a, b) => a.totalAmount - b.totalAmount],
};
const nameOf = (order) => [order.shippingAddress?.firstName ?? order.firstName, order.shippingAddress?.lastName ?? order.lastName].filter(Boolean).join(' ') || 'Unknown';

// The same news as the email, ready to send on WhatsApp at no cost.
const NEWS = {
  pending: 'we have your order and will prepare it soon.', processing: 'we are preparing your order.', shipped: 'your order is on the way to you.',
  delivered: 'your order was delivered. Thank you for buying from us.', cancelled: 'your order was cancelled.',
};

const OrderDialog = ({ order, onClose }) => {
  const [update, { isLoading }] = useUpdateOrderMutation();
  const [status, setStatus] = useState(order.orderStatus);
  const [note, setNote] = useState('');
  const to = order.shippingAddress ?? {};
  const cancelling = status === 'cancelled' && order.orderStatus !== 'cancelled';
  const save = async (event) => {
    event.preventDefault();
    try {
      await update({ orderId: order.id, orderStatus: status, ...(note.trim() && { note: note.trim() }) }).unwrap();
      toast.success('Order updated. The customer is told by email.');
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, 'The order was not updated. Please try again.'));
    }
  };
  return (
    <Dialog title="Order" onClose={onClose} wide>
      <p className="break-all text-muted">{order.orderNumber}, {showDate(order.created_at)}</p>
      {order.missing?.length > 0 && <p role="alert" className="mt-4 rounded-md bg-danger-soft p-3 font-semibold">This cloth sold out while the customer was paying: {order.missing.map((line) => `${line.title} (${line.wanted - line.taken} missing)`).join(', ')}. Contact the customer, or refund the payment in Paystack.</p>}
      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="font-semibold">Deliver to{order.guest && <span className="ml-2 rounded-sm bg-sunk px-2 py-0.5 text-sm font-normal">No account</span>}</h3>
          <p className="mt-1">{nameOf(order)}<br />{[to.address ?? to.street, to.city, to.region ?? to.state].filter(Boolean).join(', ')}</p>
          {to.phone && <p><a href={`tel:${to.phone}`} className="text-link inline-flex min-h-11 items-center">{to.phone}</a></p>}
          {(to.email ?? order.email) && <p><a href={`mailto:${to.email ?? order.email}`} className="text-link inline-flex min-h-11 items-center break-all">{to.email ?? order.email}</a></p>}
        </section>
        <section>
          <h3 className="mb-1 font-semibold">Payment</h3>
          <Status kind="payment" value={order.paymentStatus} />
          <p className="mt-2 text-muted">{{ momo: 'Mobile Money', card: 'Card' }[order.paymentMethod] ?? order.paymentMethod}. Paystack sets this, so it cannot be changed here.</p>
        </section>
      </div>
      <h3 className="mt-6 font-semibold">Cloth</h3>
      <ul className="mt-2">
        {order.items.map((item, index) => (
          <li key={index} className="flex justify-between gap-4 border-b py-2">
            <span>{item.qty} × {item.name}<span className="block text-sm text-muted">{[item.selectedSize, item.selectedColor].filter(Boolean).join(', ')}</span></span>
            <span className="whitespace-nowrap">{cedis(item.price * item.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="ml-auto mt-3 max-w-xs space-y-1">
        {[...(Number(order.discount) > 0 ? [[`Discount ${order.discountCode ?? ''}`, order.discount, '− ']] : []), ['Delivery', order.shippingCost], ['Tax', order.tax], ['Total', order.totalAmount]].map(([name, value, sign]) => <div key={name} className="flex justify-between gap-4 last:font-bold"><dt>{name}</dt><dd>{sign}{cedis(value)}</dd></div>)}
      </dl>
      <form onSubmit={save} className="mt-6 border-t pt-5">
        <Field as="select" label="Order status" value={status} onChange={(event) => setStatus(event.target.value)} hint="The customer sees this on their order, and gets an email when it changes.">
          {Object.entries(ORDER_STATUS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </Field>
        {status !== order.orderStatus && <Field as="textarea" label="Message to the customer" optional maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} hint="Goes into the email, such as the name of the courier or when it will arrive." className="mt-4" />}
        {cancelling && <p role="alert" className="mt-3 rounded-md bg-danger-soft p-3">{order.paymentStatus === 'paid' ? 'This order is paid. Cancelling here puts the cloth back in stock but does not send the money back: refund it in Paystack.' : 'The customer will no longer be able to pay for this order.'}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" disabled={isLoading || status === order.orderStatus} className={`btn ${cancelling ? 'btn-danger' : 'btn-primary'}`}>{isLoading ? 'Saving…' : cancelling ? 'Cancel this order' : 'Save status'}</button>
          {to.phone && <OutLink href={whatsappTo(to.phone, `Hello ${to.firstName ?? ''}, this is ${BRAND.name}: ${NEWS[order.orderStatus]} Order number ${order.orderNumber}.`)} className="btn btn-outline"><FaWhatsapp aria-hidden="true" />Tell them on WhatsApp</OutLink>}
        </div>
      </form>
    </Dialog>
  );
};

export default function OrdersPage() {
  const query = useGetAllOrdersQuery({ limit: 1000 });
  const [view, setView] = useState({ search: '', status: '', payment: '', sort: 'newest' });
  const [openId, setOpenId] = useState(null);
  const orders = query.data ?? [];
  const words = view.search.trim().toLowerCase();
  const rows = orders
    .filter((order) => (!view.status || order.orderStatus === view.status) && (!view.payment || order.paymentStatus === view.payment)
      && [order.orderNumber, nameOf(order), order.email, order.shippingAddress?.phone].some((text) => text?.toLowerCase().includes(words)))
    .sort(SORTS[view.sort][1]);
  const opened = orders.find((order) => order.id === openId);
  const change = ({ target: { name, value } }) => setView({ ...view, [name]: value });
  const exportRows = () => downloadCsv(`orders-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Order number', 'Date', 'Customer', 'Email', 'Phone', 'Total in GHS', 'Payment', 'Status'],
    ...rows.map((order) => [order.orderNumber, showDate(order.created_at), nameOf(order), order.email, order.shippingAddress?.phone, order.totalAmount, PAYMENT_STATUS[order.paymentStatus], ORDER_STATUS[order.orderStatus]]),
  ]);

  const columns = [
    { name: 'Customer', main: true, cell: (order) => <div className="min-w-0"><span className="font-semibold">{nameOf(order)}</span><span className="block break-all text-sm text-muted">{order.orderNumber}</span></div> },
    { name: 'Date', cell: (order) => showDate(order.created_at) },
    { name: 'Total', cell: (order) => <span className="whitespace-nowrap">{cedis(order.totalAmount)}</span> },
    { name: 'Payment', cell: (order) => <Status kind="payment" value={order.paymentStatus} /> },
    { name: 'Status', cell: (order) => <Status value={order.orderStatus} /> },
    { name: 'Details', cell: (order) => <button type="button" onClick={() => setOpenId(order.id)} className="text-link min-h-11 min-w-11" aria-label={`Open order ${order.orderNumber}`}>Open</button> },
  ];
  return (
    <>
      <AdminTitle title="Orders" count={query.data && orders.length}>
        <button type="button" onClick={exportRows} disabled={rows.length === 0} className="btn btn-outline">Download list</button>
      </AdminTitle>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <input type="search" name="search" value={view.search} onChange={change} placeholder="Name, email, phone or order number" aria-label="Search orders" className="field max-lg:col-span-2" />
        <select name="payment" value={view.payment} onChange={change} aria-label="Payment" className="field"><option value="">Any payment</option>{Object.entries(PAYMENT_STATUS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
        <select name="status" value={view.status} onChange={change} aria-label="Status" className="field"><option value="">Any status</option>{Object.entries(ORDER_STATUS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select>
        <select name="sort" value={view.sort} onChange={change} aria-label="Sort" className="field max-lg:col-span-2">{Object.entries(SORTS).map(([value, [name]]) => <option key={value} value={value}>{name}</option>)}</select>
      </div>
      <AdminList label="Orders" query={query} rows={rows} columns={columns} empty={orders.length ? 'No order matches' : 'No orders yet'} />
      {opened && <OrderDialog key={opened.id} order={opened} onClose={() => setOpenId(null)} />}
    </>
  );
}

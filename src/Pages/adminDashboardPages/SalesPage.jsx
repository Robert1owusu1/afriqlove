import { AdminTitle } from '../../components/admin/AdminList';
import { ErrorState, Loading } from '../../components/ui/States';
import { errorMessage } from '../../errorMessage';
import { cedis } from '../../money';
import { ORDER_STATUS } from '../../orderStatus';
import { salesStats } from '../../salesStats';
import { useGetAllOrdersQuery } from '../../slices/ordersApiSlice';

export const Numbers = ({ items }) => (
  <dl className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
    {items.map(([name, value]) => <div key={name} className="border-t-4 border-gold pt-3"><dt className="text-muted">{name}</dt><dd className="text-2xl font-bold sm:text-3xl">{value}</dd></div>)}
  </dl>
);

// Every bar has its month and amount written beside it, so it reads as a table too.
export const MonthlySales = ({ months }) => {
  const highest = Math.max(...months.map((month) => month.sales), 1);
  return (
    <section>
      <h2 className="text-2xl">Paid sales by month</h2>
      <p className="mt-1 text-muted">By the date of the order. Unpaid orders are not counted.</p>
      <table className="mt-4 w-full">
        <thead className="sr-only"><tr><th scope="col">Month</th><th scope="col">Bar</th><th scope="col">Sales</th></tr></thead>
        <tbody>
          {months.map(({ name, sales, orders }) => (
            <tr key={name}>
              <th scope="row" className="w-20 whitespace-nowrap py-1.5 pr-3 text-left font-normal text-muted">{name}</th>
              <td className="border-l border-control py-1.5" aria-hidden="true"><div className="h-6 rounded-r-sm bg-link" style={{ width: `${(sales / highest) * 100}%` }} /></td>
              <td className="w-32 whitespace-nowrap py-1.5 pl-3 text-right tabular-nums"><span className="font-semibold">{cedis(sales)}</span><span className="block text-sm text-muted">{orders} {orders === 1 ? 'order' : 'orders'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default function SalesPage() {
  const { data: orders, isLoading, error, refetch } = useGetAllOrdersQuery({ limit: 1000 });
  if (isLoading) return <Loading />;
  if (!orders) return <ErrorState title="The sales did not load" message={errorMessage(error)} onRetry={refetch} />;
  const stats = salesStats(orders);
  return (
    <>
      <AdminTitle title="Analytics" />
      <Numbers items={[['Paid sales', cedis(stats.total)], ['Paid orders', stats.paidCount], ['Average paid order', cedis(stats.average)], ['Waiting for payment', stats.unpaid]]} />
      <div className="mt-10 grid gap-10 lg:grid-cols-[2fr_1fr]">
        <MonthlySales months={stats.byMonth} />
        <section>
          <h2 className="text-2xl">Orders by status</h2>
          <dl className="mt-4">{stats.byStatus.map(({ status, count }) => <div key={status} className="flex justify-between border-b py-2.5"><dt>{ORDER_STATUS[status]}</dt><dd className="font-semibold tabular-nums">{count}</dd></div>)}</dl>
        </section>
      </div>
      {orders.length === 1000 && <p className="mt-6 text-muted">These numbers use the latest 1,000 orders.</p>}
    </>
  );
}

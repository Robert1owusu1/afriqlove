import { Link, useSearchParams } from 'react-router-dom';
import { FaBox, FaChartBar, FaCog, FaHome, FaShoppingBag, FaUsers } from 'react-icons/fa';
import { AdminTitle } from '../components/admin/AdminList';
import Logo from '../components/ui/Logo';
import { ErrorState, Loading } from '../components/ui/States';
import { errorMessage } from '../errorMessage';
import useLogout from '../hooks/useLogout';
import usePageTitle from '../hooks/usePageTitle';
import { cedis } from '../money';
import CustomersPage from '../Pages/adminDashboardPages/Customers/CustomersPage';
import OrdersPage from '../Pages/adminDashboardPages/Orders/OrdersPage';
import ProductsPage from '../Pages/adminDashboardPages/products/ProductsPage';
import SalesPage, { MonthlySales, Numbers } from '../Pages/adminDashboardPages/SalesPage';
import SettingsPage from '../Pages/adminDashboardPages/SettingsPage';
import { salesStats } from '../salesStats';
import { useGetAllOrdersQuery } from '../slices/ordersApiSlice';

const Dashboard = () => {
  const { data: orders, isLoading, error, refetch } = useGetAllOrdersQuery({ limit: 1000 });
  if (isLoading) return <Loading />;
  if (!orders) return <ErrorState title="The dashboard did not load" message={errorMessage(error)} onRetry={refetch} />;
  const stats = salesStats(orders);
  return (
    <>
      <AdminTitle title="Dashboard" />
      <Numbers items={[['Paid orders to prepare', stats.toPrepare], ['Waiting for payment', stats.unpaid], ['Paid sales', cedis(stats.total)], ['All orders', orders.length]]} />
      <div className="mt-10 max-w-3xl"><MonthlySales months={stats.byMonth} /></div>
      {orders.length === 1000 && <p className="mt-6 text-muted">These numbers use the latest 1,000 orders.</p>}
    </>
  );
};

const SECTIONS = [
  { id: 'dashboard', name: 'Dashboard', icon: FaHome, page: Dashboard },
  { id: 'products', name: 'Products', icon: FaBox, page: ProductsPage },
  { id: 'orders', name: 'Orders', icon: FaShoppingBag, page: OrdersPage },
  { id: 'customers', name: 'Customers', icon: FaUsers, page: CustomersPage },
  { id: 'analytics', name: 'Analytics', icon: FaChartBar, page: SalesPage },
  { id: 'settings', name: 'Settings', icon: FaCog, page: SettingsPage },
];

export default function AdminDashboard() {
  const [params, setParams] = useSearchParams();
  const [logOut, leaving] = useLogout();
  const current = SECTIONS.find(({ id }) => id === params.get('section')) ?? SECTIONS[0];
  usePageTitle(`${current.name}, shop admin`);
  const open = (id) => {
    setParams(id === 'dashboard' ? {} : { section: id });
    window.scrollTo(0, 0);
  };
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
      <header className="border-b bg-sunk lg:border-b-0 lg:border-r">
        <div className="lg:sticky lg:top-0">
          <div className="kente-strip" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3 px-4 py-2 lg:block lg:py-5">
            <Logo className="h-12 lg:h-24" />
            <div className="flex items-center gap-1 lg:mt-3 lg:gap-4">
              <Link to="/" className="text-link inline-flex min-h-11 items-center px-2 lg:px-0">See shop</Link>
              <button type="button" onClick={logOut} disabled={leaving} className="text-link min-h-11 px-2 lg:px-0">Sign out</button>
            </div>
          </div>
          <nav aria-label="Shop admin" className="grid grid-cols-3 gap-1 px-2 pb-2 sm:grid-cols-6 lg:grid-cols-1 lg:px-3">
            {SECTIONS.map(({ id, name, icon: Icon }) => (
              <button key={id} type="button" onClick={() => open(id)} aria-current={id === current.id ? 'page' : undefined} className={`flex min-h-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-semibold lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${id === current.id ? 'bg-leaf text-cream' : 'hover:bg-page'}`}><Icon aria-hidden="true" className="shrink-0" />{name}</button>
            ))}
          </nav>
        </div>
      </header>
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-9"><current.page /></main>
    </div>
  );
}

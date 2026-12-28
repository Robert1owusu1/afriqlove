import { useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import AdminList, { AdminTitle } from '../../../components/admin/AdminList';
import { ConfirmDialog } from '../../../components/ui/Dialog';
import { errorMessage } from '../../../errorMessage';
import { showDate } from '../../../orderStatus';
import { useGetUsersQuery, useUpdateUserMutation } from '../../../slices/usersApiSlice';

const nameOf = (user) => [user.firstName, user.lastName].filter(Boolean).join(' ');

// What each action asks before it happens.
const ACTIONS = {
  block: { label: 'Block', title: 'Block this account?', text: 'They will be signed out and cannot sign in or order.', change: { isActive: false }, done: 'Account blocked' },
  unblock: { label: 'Unblock', title: 'Unblock this account?', text: 'They will be able to sign in and order again.', change: { isActive: true }, done: 'Account unblocked' },
  promote: { label: 'Make admin', title: 'Make this person an admin?', text: 'They will be able to change products, orders, settings and other accounts. Only do this for someone you trust.', change: { role: 'admin' }, done: 'This person is now an admin' },
  demote: { label: 'Remove admin', title: 'Remove admin access?', text: 'They will keep a customer account.', change: { role: 'customer' }, done: 'Admin access removed' },
};

export default function CustomersPage() {
  const query = useGetUsersQuery();
  const { userInfo } = useSelector((state) => state.auth);
  const [update, { isLoading: saving }] = useUpdateUserMutation();
  const [search, setSearch] = useState('');
  const [asking, setAsking] = useState(null);
  const users = query.data ?? [];
  const words = search.trim().toLowerCase();
  const rows = users.filter((user) => [nameOf(user), user.email, user.phone].some((text) => text?.toLowerCase().includes(words)));
  const action = asking && ACTIONS[asking.action];

  const confirm = async () => {
    try {
      await update({ userId: asking.user.id, ...action.change }).unwrap();
      toast.success(action.done);
    } catch (error) {
      toast.error(errorMessage(error, 'Nothing was changed. Please try again.'));
    }
    setAsking(null);
  };
  const actionsFor = (user) => (user.id === userInfo.id ? []
    : [...(user.role === 'admin' ? ['demote'] : ['promote']), user.isActive ? 'block' : 'unblock']);

  const columns = [
    { name: 'Name', main: true, cell: (user) => <div className="min-w-0"><span className="font-semibold">{nameOf(user)}</span>{user.role === 'admin' && <span className="ml-2 rounded-sm bg-gold px-1.5 text-sm text-coal">Admin</span>}<span className="block break-all text-sm text-muted">{user.email}</span></div> },
    { name: 'Phone', cell: (user) => user.phone || '–' },
    { name: 'Joined', cell: (user) => showDate(user.createdAt) },
    { name: 'Account', cell: (user) => <span className={`rounded-sm px-2 py-0.5 text-sm font-semibold ${user.isActive ? 'bg-good-soft' : 'bg-danger-soft'}`}>{user.isActive ? 'Active' : 'Blocked'}</span> },
    { name: 'Change', cell: (user) => (actionsFor(user).length === 0 ? <span className="text-muted">This is you</span> : (
      <div className="flex flex-wrap gap-x-4 max-md:justify-end">
        {actionsFor(user).map((id) => <button key={id} type="button" onClick={() => setAsking({ user, action: id })} className="text-link min-h-11 min-w-11" aria-label={`${ACTIONS[id].label}: ${nameOf(user)}`}>{ACTIONS[id].label}</button>)}
      </div>
    )) },
  ];
  return (
    <>
      <AdminTitle title="Customers" count={query.data && users.length} />
      <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, email or phone" aria-label="Search customers" className="field mb-5 sm:max-w-sm" />
      <AdminList label="Customers" query={query} rows={rows} columns={columns} empty="No customer matches" />
      {users.length === 500 && <p className="mt-4 text-muted">Only the latest 500 accounts are listed.</p>}
      {asking && <ConfirmDialog title={action.title} confirmLabel={action.label} busy={saving} onConfirm={confirm} onClose={() => setAsking(null)}><strong className="text-ink">{nameOf(asking.user)}</strong>. {action.text}</ConfirmDialog>}
    </>
  );
}

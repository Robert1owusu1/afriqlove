import { useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useSearchParams } from 'react-router-dom';
import { FaUser } from 'react-icons/fa';
import { toast } from 'react-toastify';
import AccountSecurity from '../../components/AccountSecurity/AccountSecurity';
import { ConfirmDialog } from '../../components/ui/Dialog';
import Field from '../../components/ui/Field';
import { errorMessage } from '../../errorMessage';
import { REGIONS } from '../../ghana';
import useLogout from '../../hooks/useLogout';
import usePageTitle from '../../hooks/usePageTitle';
import { cedis } from '../../money';
import { showDate } from '../../orderStatus';
import { setCredentials } from '../../slices/authSlice';
import { useGetMyOrdersQuery } from '../../slices/ordersApiSlice';
import { useDeleteProfilePictureMutation, useUploadProfilePictureMutation } from '../../slices/profileApiSlice';
import { useUpdateProfileMutation } from '../../slices/usersApiSlice';
import Orders from './Orders';

const SECTIONS = { overview: 'Overview', orders: 'Orders', settings: 'Settings' };
const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const Avatar = ({ src, size }) => {
  const [failed, setFailed] = useState(null);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold text-coal ${size}`}>
      {src && failed !== src ? <img src={src} alt="" onError={() => setFailed(src)} className="size-full object-cover" /> : <FaUser size={26} aria-hidden="true" />}
    </span>
  );
};

const Picture = ({ user }) => {
  const dispatch = useDispatch();
  const input = useRef(null);
  const [asking, setAsking] = useState(false);
  const [upload, { isLoading: uploading }] = useUploadProfilePictureMutation();
  const [remove, { isLoading: removing }] = useDeleteProfilePictureMutation();

  const choose = async ({ target }) => {
    const [file] = target.files;
    target.value = '';
    if (!file) return;
    if (!PICTURE_TYPES.includes(file.type)) return toast.error('Choose a JPG, PNG, WebP or GIF picture');
    if (file.size > 5 * 1024 * 1024) return toast.error('Choose a picture smaller than 5 MB');
    const body = new FormData();
    body.append('profilePicture', file);
    try {
      const { profilePicture } = await upload(body).unwrap();
      dispatch(setCredentials({ ...user, profilePicture }));
      toast.success('Picture saved');
    } catch (error) {
      toast.error(errorMessage(error, 'The picture was not saved. Please try again.'));
    }
  };
  const removePicture = async () => {
    try {
      await remove().unwrap();
      dispatch(setCredentials({ ...user, profilePicture: null }));
      toast.success('Picture removed');
    } catch (error) {
      toast.error(errorMessage(error));
    }
    setAsking(false);
  };
  return (
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <Avatar src={user.profilePicture} size="size-20" />
      <input ref={input} type="file" accept={PICTURE_TYPES.join(',')} onChange={choose} className="hidden" aria-label="Choose a picture" />
      <button type="button" onClick={() => input.current.click()} disabled={uploading} className="btn btn-outline">{uploading ? 'Saving…' : 'Change picture'}</button>
      {user.profilePicture && <button type="button" onClick={() => setAsking(true)} className="text-link min-h-11">Remove</button>}
      {asking && <ConfirmDialog title="Remove your picture?" confirmLabel="Remove picture" busy={removing} onConfirm={removePicture} onClose={() => setAsking(false)}>You can add another one later.</ConfirmDialog>}
    </div>
  );
};

const Settings = ({ user }) => {
  const dispatch = useDispatch();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const save = async (event) => {
    event.preventDefault();
    try {
      dispatch(setCredentials(await updateProfile(Object.fromEntries(new FormData(event.currentTarget))).unwrap()));
      toast.success('Your details are saved');
    } catch (error) {
      toast.error(errorMessage(error, 'Your details were not saved. Please try again.'));
    }
  };
  return (
    <div className="space-y-6">
      <h2 className="text-2xl">Settings</h2>
      <section className="panel p-5 sm:p-6">
        <h3 className="mb-4 text-lg font-semibold">Your details</h3>
        <Picture user={user} />
        <p className="mb-5 text-muted">We fill these in for you at checkout.</p>
        <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
          <Field required label="First name" name="firstName" defaultValue={user.firstName ?? ''} maxLength={50} autoComplete="given-name" />
          <Field label="Last name" name="lastName" defaultValue={user.lastName ?? ''} maxLength={50} autoComplete="family-name" />
          <Field label="Phone" name="phone" type="tel" defaultValue={user.phone ?? ''} maxLength={20} autoComplete="tel" />
          <Field label="Address" name="address" defaultValue={user.address ?? ''} maxLength={255} autoComplete="street-address" />
          <Field label="Town or city" name="city" defaultValue={user.city ?? ''} maxLength={100} autoComplete="address-level2" />
          <Field label="Region" name="state" as="select" defaultValue={user.state ?? ''} autoComplete="address-level1">
            <option value="">Choose</option>
            {[...new Set([...REGIONS, ...(user.state ? [user.state] : [])])].map((region) => <option key={region}>{region}</option>)}
          </Field>
          <button type="submit" disabled={isLoading} className="btn btn-primary sm:col-span-2 sm:justify-self-start">{isLoading ? 'Saving…' : 'Save details'}</button>
        </form>
      </section>
      <AccountSecurity />
    </div>
  );
};

const Overview = ({ user, onSeeOrders }) => {
  const { data: orders } = useGetMyOrdersQuery();
  const paid = (orders ?? []).filter((order) => order.paymentStatus === 'paid');
  return (
    <div>
      {!user.isEmailVerified && (
        <p className="mb-6 border-l-4 border-gold bg-sunk p-4">Your email is not confirmed yet. <Link to="/verify-email?redirect=/profile" className="text-link">Confirm it now</Link></p>
      )}
      <dl className="grid grid-cols-2 gap-4">
        {[['Orders', orders ? orders.length : '–'], ['Paid so far', orders ? cedis(paid.reduce((sum, order) => sum + Number(order.totalAmount), 0)) : '–']].map(([name, value]) => (
          <div key={name} className="border-t-4 border-gold pt-3"><dt className="text-muted">{name}</dt><dd className="font-bold text-2xl sm:text-3xl">{value}</dd></div>
        ))}
      </dl>
      <div className="mb-4 mt-9 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl">Latest orders</h2>
        {orders?.length > 2 && <button type="button" onClick={onSeeOrders} className="text-link min-h-11">See all {orders.length}</button>}
      </div>
      <Orders limit={2} />
    </div>
  );
};

export default function UserProfile() {
  const { userInfo: user } = useSelector((state) => state.auth);
  const [params, setParams] = useSearchParams();
  const [logOut, leaving] = useLogout();
  const section = Object.hasOwn(SECTIONS, params.get('section') ?? '') ? params.get('section') : 'overview';
  const open = (id) => setParams(id === 'overview' ? {} : { section: id });
  usePageTitle(section === 'orders' ? 'Your orders' : 'Your profile');

  return (
    <div className="container py-8 sm:py-12">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar src={user.profilePicture} size="size-16" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl sm:text-3xl">{[user.firstName, user.lastName].filter(Boolean).join(' ')}</h1>
          <p className="break-words text-muted">{user.email}</p>
          {user.createdAt && <p className="text-sm text-muted">Customer since {showDate(user.createdAt)}</p>}
        </div>
        <div className="flex w-full gap-3 *:flex-1 sm:w-auto">
          {user.isAdmin && <Link to="/admin" className="btn btn-gold">Manage shop</Link>}
          <button type="button" onClick={logOut} disabled={leaving} className="btn btn-outline">Sign out</button>
        </div>
      </div>
      <nav aria-label="Profile" className="mb-8 mt-6 flex gap-1 border-b">
        {Object.entries(SECTIONS).map(([id, name]) => (
          <button key={id} type="button" onClick={() => open(id)} aria-current={section === id ? 'page' : undefined} className={`min-h-12 flex-1 border-b-3 px-3 font-semibold sm:flex-none sm:px-6 ${section === id ? 'border-gold' : 'border-transparent text-muted'}`}>{name}</button>
        ))}
      </nav>
      <div className="max-w-4xl">
        {section === 'overview' && <Overview user={user} onSeeOrders={() => open('orders')} />}
        {section === 'orders' && <><h2 className="mb-5 text-2xl">Your orders</h2><Orders /></>}
        {section === 'settings' && <Settings user={user} />}
      </div>
    </div>
  );
}

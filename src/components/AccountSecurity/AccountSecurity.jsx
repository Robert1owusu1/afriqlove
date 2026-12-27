// Change email and change password. Both need the current password.
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { setCredentials } from '../../slices/authSlice';
import {
  useChangeEmailMutation, useChangePasswordMutation, useLazyGetProfileQuery, useVerifyEmailMutation,
} from '../../slices/usersApiSlice';

const inputClass = 'w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-hidden focus:border-primary';
const buttonClass = 'bg-primary text-white px-6 py-3 rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50';

const Field = ({ label, ...props }) => (
  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
    <span className="block mb-2">{label}</span>
    <input required className={inputClass} {...props} />
  </label>
);

const showError = (error) => toast.error(error?.data?.message || 'Something went wrong. Please try again.');

const AccountSecurity = () => {
  const dispatch = useDispatch();
  const [changePassword, { isLoading: savingPassword }] = useChangePasswordMutation();
  const [changeEmail, { isLoading: savingEmail }] = useChangeEmailMutation();
  const [verifyEmail, { isLoading: verifying }] = useVerifyEmailMutation();
  const [getProfile] = useLazyGetProfileQuery();
  const [pendingEmail, setPendingEmail] = useState('');

  const submitPassword = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(new FormData(form));
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match');
    try {
      await changePassword({ currentPassword, newPassword }).unwrap();
      form.reset();
      toast.success('Password changed. Your other devices have been signed out.');
    } catch (error) {
      showError(error);
    }
  };

  const submitEmail = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const result = await changeEmail(Object.fromEntries(new FormData(form))).unwrap();
      form.reset();
      setPendingEmail(result.pendingEmail);
      toast.info(result.message);
    } catch (error) {
      showError(error);
    }
  };

  const submitCode = async (event) => {
    event.preventDefault();
    try {
      await verifyEmail(Object.fromEntries(new FormData(event.currentTarget))).unwrap();
      dispatch(setCredentials(await getProfile().unwrap()));
      setPendingEmail('');
      toast.success('Email address changed');
    } catch (error) {
      showError(error);
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md">
        <h3 className="text-lg font-semibold mb-4">Change Email</h3>
        {pendingEmail ? (
          <form onSubmit={submitCode} className="space-y-4">
            <Field label={`Code sent to ${pendingEmail}`} name="otp" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" />
            <button type="submit" disabled={verifying} className={buttonClass}>Confirm new email</button>
          </form>
        ) : (
          <form onSubmit={submitEmail} className="space-y-4">
            <Field label="New email" name="newEmail" type="email" autoComplete="email" />
            <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" />
            <button type="submit" disabled={savingEmail} className={buttonClass}>Change email</button>
          </form>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md">
        <h3 className="text-lg font-semibold mb-4">Change Password</h3>
        <form onSubmit={submitPassword} className="space-y-4">
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" />
          <Field label="New password (at least 8 characters)" name="newPassword" type="password" minLength={8} autoComplete="new-password" />
          <Field label="Confirm new password" name="confirmPassword" type="password" minLength={8} autoComplete="new-password" />
          <button type="submit" disabled={savingPassword} className={buttonClass}>Change password</button>
        </form>
      </div>
    </>
  );
};

export default AccountSecurity;

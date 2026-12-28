// Change email and change password. Both need the current password.
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import { errorMessage } from '../../errorMessage';
import { setCredentials } from '../../slices/authSlice';
import {
  useChangeEmailMutation, useChangePasswordMutation, useLazyGetProfileQuery, useVerifyEmailMutation,
} from '../../slices/usersApiSlice';
import Field from '../ui/Field';

const showError = (error) => toast.error(errorMessage(error));

const AccountSecurity = () => {
  const dispatch = useDispatch();
  const [changePassword, { isLoading: savingPassword }] = useChangePasswordMutation();
  const [changeEmail, { isLoading: savingEmail }] = useChangeEmailMutation();
  const [verifyEmail, { isLoading: verifying }] = useVerifyEmailMutation();
  const [getProfile] = useLazyGetProfileQuery();
  const [pendingEmail, setPendingEmail] = useState('');
  const [mismatch, setMismatch] = useState('');

  const submitPassword = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(new FormData(form));
    if (newPassword !== confirmPassword) {
      setMismatch('The two passwords are different');
      return form.elements.confirmPassword.focus();
    }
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
      <section className="panel p-5 sm:p-6">
        <h3 className="mb-4 text-lg font-semibold">Change email</h3>
        {pendingEmail ? (
          <form key="code" onSubmit={submitCode} className="max-w-md space-y-5">
            <Field required label={`Code sent to ${pendingEmail}`} name="otp" inputMode="numeric" pattern="\d{6}" title="6 numbers" maxLength={6} autoComplete="one-time-code" />
            <button type="submit" disabled={verifying} className="btn btn-primary">Confirm new email</button>
          </form>
        ) : (
          <form key="email" onSubmit={submitEmail} className="max-w-md space-y-5">
            <Field required label="New email" name="newEmail" type="email" autoComplete="email" />
            <Field required label="Current password" name="currentPassword" type="password" autoComplete="current-password" />
            <button type="submit" disabled={savingEmail} className="btn btn-primary">Change email</button>
          </form>
        )}
      </section>

      <section className="panel p-5 sm:p-6">
        <h3 className="mb-4 text-lg font-semibold">Change password</h3>
        <form onSubmit={submitPassword} onChange={() => setMismatch('')} className="max-w-md space-y-5">
          <Field required label="Current password" name="currentPassword" type="password" autoComplete="current-password" />
          <Field required label="New password" name="newPassword" type="password" minLength={8} autoComplete="new-password" hint="At least 8 characters." />
          <Field required label="New password again" name="confirmPassword" type="password" minLength={8} autoComplete="new-password" error={mismatch} />
          <button type="submit" disabled={savingPassword} className="btn btn-primary">Change password</button>
        </form>
      </section>
    </>
  );
};

export default AccountSecurity;

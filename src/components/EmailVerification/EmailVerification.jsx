import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { errorMessage } from '../../errorMessage';
import { safeRedirect } from '../../safeRedirect';
import { setCredentials } from '../../slices/authSlice';
import { useResendOTPMutation, useVerifyEmailMutation } from '../../slices/usersApiSlice';
import AuthLayout, { FormProblem } from '../login/AuthLayout';
import Field from '../ui/Field';

export default function EmailVerification() {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [params] = useSearchParams();
  const next = safeRedirect(params.get('redirect'), '/');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [verifyEmail, { isLoading: checking }] = useVerifyEmailMutation();
  const [resend, { isLoading: sending }] = useResendOTPMutation();

  if (userInfo.isEmailVerified) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (otp.length !== 6) return setError('Enter all 6 numbers from the email');
    try {
      await verifyEmail({ otp }).unwrap();
      toast.success('Your email is confirmed');
      dispatch(setCredentials({ ...userInfo, isEmailVerified: true }));
    } catch (failure) {
      setError(errorMessage(failure));
    }
  };
  const sendAgain = async () => {
    setError('');
    try {
      await resend().unwrap();
      setOtp('');
      toast.success('We sent a new code');
    } catch (failure) {
      setError(errorMessage(failure, 'The code was not sent. Please try again.'));
    }
  };

  return (
    <AuthLayout title="Confirm your email" text={<>We sent a 6-number code to <strong className="break-all text-ink">{userInfo.email}</strong>. Look in your spam folder too.</>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormProblem>{error}</FormProblem>
        <Field label="Code" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => { setOtp(event.target.value.replace(/\D/g, '')); setError(''); }} />
        <button type="submit" disabled={checking} className="btn btn-primary w-full text-lg">{checking ? 'Checking…' : 'Confirm email'}</button>
      </form>
      <button type="button" onClick={sendAgain} disabled={sending} className="btn btn-outline mt-3 w-full">{sending ? 'Sending…' : 'Send a new code'}</button>
      <Link to={next} className="text-link mt-4 inline-flex min-h-11 items-center">Do this later</Link>
    </AuthLayout>
  );
}

import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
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
  const { state } = useLocation();
  // Registering sends a code. Signing in later does not.
  const [sent, setSent] = useState(Boolean(state?.codeSent));
  const address = userInfo.pendingEmail ?? userInfo.email;
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [verifyEmail, { isLoading: checking }] = useVerifyEmailMutation();
  const [resend, { isLoading: sending }] = useResendOTPMutation();

  if (userInfo.isEmailVerified) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (otp.length !== 6) return setError('Enter all 6 numbers from the email');
    try {
      const { email } = await verifyEmail({ otp }).unwrap();
      toast.success('Your email is confirmed');
      dispatch(setCredentials({ ...userInfo, email, pendingEmail: null, isEmailVerified: true }));
    } catch (failure) {
      setError(errorMessage(failure));
    }
  };
  const sendAgain = async () => {
    setError('');
    try {
      await resend().unwrap();
      setOtp('');
      setSent(true);
      toast.success('We sent a code');
    } catch (failure) {
      setError(errorMessage(failure, 'The code was not sent. Please try again.'));
    }
  };

  return (
    <AuthLayout title="Confirm your email" text={sent ? <>We sent a 6-number code to <strong className="break-all text-ink">{address}</strong>. Look in your spam folder too.</> : <>Ask for a code, and we will send it to <strong className="break-all text-ink">{address}</strong>.</>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormProblem>{error}</FormProblem>
        <Field label="Code" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => { setOtp(event.target.value.replace(/\D/g, '')); setError(''); }} />
        <button type="submit" disabled={checking} className="btn btn-primary w-full text-lg">{checking ? 'Checking…' : 'Confirm email'}</button>
      </form>
      <button type="button" onClick={sendAgain} disabled={sending} className="btn btn-outline mt-3 w-full">{sending ? 'Sending…' : sent ? 'Send a new code' : 'Send me a code'}</button>
      <Link to={next} className="text-link mt-4 inline-flex min-h-11 items-center">Do this later</Link>
    </AuthLayout>
  );
}

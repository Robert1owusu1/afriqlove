import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout, { FormProblem } from '../../components/login/AuthLayout';
import Field from '../../components/ui/Field';
import { errorMessage } from '../../errorMessage';
import { isEmail } from '../../ghana';
import { useForgotPasswordMutation } from '../../slices/usersApiSlice';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [send, { isLoading, isSuccess, reset }] = useForgotPasswordMutation();

  const submit = async (event) => {
    event.preventDefault();
    if (!isEmail(email)) {
      setErrors({ email: 'Enter your email address' });
      return event.currentTarget.elements.email.focus();
    }
    try {
      await send(email.trim()).unwrap();
    } catch (error) {
      setErrors({ form: errorMessage(error, 'The link was not sent. Please try again.') });
    }
  };

  if (isSuccess) {
    return (
      <AuthLayout title="Check your email">
        <p role="status">If <strong className="break-all">{email.trim()}</strong> has an account, we have sent it a link to choose a new password. Look in your spam folder too.</p>
        <button type="button" onClick={reset} className="btn btn-outline mt-5 w-full">Use another email</button>
        <Link to="/login" className="btn btn-primary mt-3 w-full">Back to sign in</Link>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Forgot your password?" text="We will email you a link to choose a new one.">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormProblem>{errors.form}</FormProblem>
        <Field label="Email" name="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setErrors({}); }} error={errors.email} />
        <button type="submit" disabled={isLoading} className="btn btn-primary w-full text-lg">{isLoading ? 'Sending…' : 'Send the link'}</button>
      </form>
      <Link to="/login" className="text-link mt-5 inline-flex min-h-11 items-center">Back to sign in</Link>
    </AuthLayout>
  );
}

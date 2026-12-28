import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AuthLayout, { FormProblem } from '../../components/login/AuthLayout';
import Field from '../../components/ui/Field';
import { ErrorState, Loading } from '../../components/ui/States';
import { errorMessage } from '../../errorMessage';
import { useCheckResetLinkQuery, useResetPasswordMutation } from '../../slices/usersApiSlice';

export default function ResetPassword() {
  const { token } = useParams();
  const link = useCheckResetLinkQuery(token);
  const [save, { isLoading, isSuccess }] = useResetPasswordMutation();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  const change = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: value });
    setErrors({});
  };
  const submit = async (event) => {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const found = form.password.length < 8 ? { password: 'Use at least 8 characters' }
      : form.password !== form.confirmPassword ? { confirmPassword: 'The two passwords are different' } : {};
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return elements[first].focus();
    try {
      await save({ token, ...form }).unwrap();
    } catch (error) {
      setErrors({ form: errorMessage(error, 'Your password was not changed. Please try again.') });
    }
  };

  if (isSuccess) {
    return <AuthLayout title="Your password is changed"><p role="status">You can sign in with your new password now.</p><Link to="/login" className="btn btn-primary mt-5 w-full">Sign in</Link></AuthLayout>;
  }
  if (link.isLoading) return <AuthLayout title="Choose a new password"><Loading label="Checking your link" /></AuthLayout>;
  if (link.error && link.error.status !== 400) {
    return <AuthLayout title="Choose a new password"><ErrorState title="We could not check your link" message={errorMessage(link.error)} onRetry={link.refetch} /></AuthLayout>;
  }
  if (link.error) {
    return <AuthLayout title="This link no longer works" text="It may be too old, or already used."><Link to="/forgot-password" className="btn btn-primary w-full">Get a new link</Link></AuthLayout>;
  }
  return (
    <AuthLayout title="Choose a new password">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormProblem>{errors.form}</FormProblem>
        <Field label="New password" name="password" type="password" autoComplete="new-password" hint="At least 8 characters." value={form.password} onChange={change} error={errors.password} />
        <Field label="New password again" name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={change} error={errors.confirmPassword} />
        <button type="submit" disabled={isLoading} className="btn btn-primary w-full text-lg">{isLoading ? 'Saving…' : 'Save new password'}</button>
      </form>
    </AuthLayout>
  );
}

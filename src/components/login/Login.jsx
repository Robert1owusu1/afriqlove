import { useState } from 'react';
import { FaEnvelope, FaLock } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../../errorMessage';
import { isEmail } from '../../ghana';
import { safeRedirect, withRedirect } from '../../safeRedirect';
import { setCredentials } from '../../slices/authSlice';
import { useLoginMutation } from '../../slices/usersApiSlice';
import Field from '../ui/Field';
import AuthLayout, { FormProblem } from './AuthLayout';
import SocialLogin from './SocialLogin';

export default function Login() {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [params] = useSearchParams();
  const target = safeRedirect(params.get('redirect'), '');
  const [login, { isLoading }] = useLoginMutation();
  const [form, setForm] = useState({ email: '', password: '', rememberMe: false });
  const [errors, setErrors] = useState({});

  if (userInfo) {
    const next = target || (userInfo.isAdmin ? '/admin' : '/');
    return <Navigate to={userInfo.isEmailVerified ? next : withRedirect('/verify-email', next)} replace />;
  }

  const change = ({ target: { name, value, checked, type } }) => {
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    setErrors({ ...errors, [name]: undefined });
  };
  const submit = async (event) => {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const found = {
      ...(isEmail(form.email) ? {} : { email: 'Enter your email address' }),
      ...(form.password ? {} : { password: 'Enter your password' }),
    };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return elements[first].focus();
    try {
      dispatch(setCredentials(await login({ ...form, email: form.email.trim() }).unwrap()));
    } catch (error) {
      setErrors({ form: errorMessage(error, 'You were not signed in. Please try again.') });
    }
  };

  return (
    <AuthLayout title="Welcome back" text={target === '/checkout' ? 'Sign in to finish your order. Your cart is saved.' : 'See your orders and check out faster.'}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormProblem>{errors.form}</FormProblem>
        <Field icon={FaEnvelope} label="Email" name="email" type="email" inputMode="email" autoComplete="email" value={form.email} onChange={change} error={errors.email} />
        <Field icon={FaLock} label="Password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={change} error={errors.password} />
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="rememberMe" checked={form.rememberMe} onChange={change} className="size-5 accent-amber" />Keep me signed in</label>
          <Link to="/forgot-password" className="text-link inline-flex min-h-11 items-center">Forgot password?</Link>
        </div>
        <button type="submit" disabled={isLoading} className="btn btn-primary w-full text-lg">{isLoading ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <SocialLogin />
      {target === '/checkout' && <Link to="/checkout" className="btn btn-outline mt-4 w-full">Continue without an account</Link>}
      <p className="mt-6 text-center">New here? <Link to={withRedirect('/register', target)} className="text-link inline-flex min-h-11 items-center">Create an account</Link></p>
    </AuthLayout>
  );
}

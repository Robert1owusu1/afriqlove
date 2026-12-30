import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { errorMessage, fieldErrors } from '../../errorMessage';
import { isEmail } from '../../ghana';
import { safeRedirect, withRedirect } from '../../safeRedirect';
import { setCredentials } from '../../slices/authSlice';
import { useRegisterMutation } from '../../slices/usersApiSlice';
import Field from '../ui/Field';
import AuthLayout, { FormProblem } from './AuthLayout';
import SocialLogin from './SocialLogin';

const FIELDS = ['firstName', 'lastName', 'email', 'password'];

export default function Register() {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.auth);
  const [params] = useSearchParams();
  const target = safeRedirect(params.get('redirect'), '');
  const [register, { isLoading, isSuccess }] = useRegisterMutation();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [errors, setErrors] = useState({});

  if (userInfo) return <Navigate to={userInfo.isEmailVerified ? target || '/' : withRedirect('/verify-email', target)} state={{ codeSent: isSuccess }} replace />;

  const change = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  };
  const submit = async (event) => {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const found = {
      ...(form.firstName.trim() ? {} : { firstName: 'Enter your first name' }),
      ...(isEmail(form.email) ? {} : { email: 'Enter your email address' }),
      ...(form.password.length >= 8 ? {} : { password: 'Use at least 8 characters' }),
    };
    setErrors(found);
    const first = FIELDS.find((name) => found[name]);
    if (first) return elements[first].focus();
    try {
      dispatch(setCredentials(await register({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), password: form.password }).unwrap()));
    } catch (error) {
      setErrors({ ...fieldErrors(error), form: errorMessage(error, 'Your account was not created. Please try again.') });
    }
  };
  const props = (name, label) => ({ name, label, value: form[name], onChange: change, error: errors[name] });

  return (
    <AuthLayout title="Create an account" text="You need one to order, so you can follow it afterwards.">
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormProblem>{errors.form}</FormProblem>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field {...props('firstName', 'First name')} maxLength={50} autoComplete="given-name" />
          <Field {...props('lastName', 'Last name')} maxLength={50} autoComplete="family-name" optional />
        </div>
        <Field {...props('email', 'Email')} type="email" inputMode="email" autoComplete="email" />
        <Field {...props('password', 'Password')} type="password" autoComplete="new-password" hint="At least 8 characters." />
        <button type="submit" disabled={isLoading} className="btn btn-primary w-full text-lg">{isLoading ? 'Creating your account…' : 'Create account'}</button>
        <p className="text-sm text-muted">See <Link to="/privacy" className="text-link">what we do with your information</Link>.</p>
      </form>
      <SocialLogin />
      <p className="mt-6">Already have an account? <Link to={withRedirect('/login', target)} className="text-link inline-flex min-h-11 items-center">Sign in</Link></p>
    </AuthLayout>
  );
}

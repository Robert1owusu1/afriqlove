import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout, { FormProblem } from '../../components/login/AuthLayout';
import { Loading } from '../../components/ui/States';
import { setCredentials } from '../../slices/authSlice';
import { useLazyGetProfileQuery } from '../../slices/usersApiSlice';

export default function OAuthCallback() {
  const [params] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [getProfile] = useLazyGetProfileQuery();
  const [failed, setFailed] = useState(params.get('success') !== 'true');
  const provider = { google_failed: 'Google', facebook_failed: 'Facebook' }[params.get('error')];

  useEffect(() => {
    if (params.get('success') !== 'true') return;
    // The cookie is already set, so ask the server who signed in.
    getProfile().unwrap()
      .then((user) => {
        dispatch(setCredentials(user));
        navigate(user.isAdmin ? '/admin' : '/', { replace: true });
      })
      .catch(() => setFailed(true));
  }, [params, getProfile, dispatch, navigate]);

  if (!failed) return <AuthLayout title="Signing you in"><Loading label="One moment" /></AuthLayout>;
  return (
    <AuthLayout title="You are not signed in">
      <FormProblem>{provider ?? 'Social'} sign-in did not work. Please try again, or use your email and password.</FormProblem>
      <Link to="/login" className="btn btn-primary mt-5 w-full">Back to sign in</Link>
    </AuthLayout>
  );
}

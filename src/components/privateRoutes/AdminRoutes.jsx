import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Loading } from '../ui/States';

// Decides what to show. The server checks the admin role again on every request.
const AdminRoute = () => {
  const { pathname, search } = useLocation();
  const { userInfo, checked } = useSelector((state) => state.auth);
  if (!checked) return <Loading />;
  if (userInfo && !userInfo.isAdmin) return <Navigate to="/" replace />;
  return userInfo ? <Outlet /> : <Navigate to={`/login?redirect=${encodeURIComponent(pathname + search)}`} replace />;
};

export default AdminRoute;

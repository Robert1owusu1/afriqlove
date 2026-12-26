import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Loader from '../loader/Loader';

// Decides what to show. The server checks the admin role again on every request.
const AdminRoute = () => {
  const { userInfo, checked } = useSelector((state) => state.auth);
  if (!checked) return <Loader />;
  return userInfo?.isAdmin ? <Outlet /> : <Navigate to="/login" replace />;
};

export default AdminRoute;

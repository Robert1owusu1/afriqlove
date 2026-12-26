import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Loader from '../loader/Loader';

// Decides what to show. The server checks access again on every request.
const PrivateRoute = () => {
  const { userInfo, checked } = useSelector((state) => state.auth);
  if (!checked) return <Loader />;
  return userInfo ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;

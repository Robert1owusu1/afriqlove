import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import ScrollToTop from './components/ScrollToTop';
import Trending from './components/Products/Products';
import TopProducts from './components/TopProducts/TopProducts';
import AdminRoute from './components/privateRoutes/AdminRoutes';
import PrivateRoute from './components/privateRoutes/PivateRoute';
import { Loading } from './components/ui/States';
import Home from './Pages/Home/Home';

// Each of these is downloaded only when somebody opens it.
const AllProducts = lazy(() => import('./Pages/AllProducts/AllProducts'));
const ProductDetails = lazy(() => import('./Pages/AllProducts/productDetails'));
const AboutUs = lazy(() => import('./Pages/About_Us/AboutsUs'));
const ContactUs = lazy(() => import('./Pages/About_Us/ContactUs'));
const DeliveryAndPayment = lazy(() => import('./Pages/Help/DeliveryAndPayment'));
const Privacy = lazy(() => import('./Pages/Help/Privacy'));
const CartPage = lazy(() => import('./Pages/Cartpage/CartPge'));
const CheckoutPage = lazy(() => import('./Pages/CheckoutPage/checkout'));
const TrackOrder = lazy(() => import('./Pages/Track/TrackOrder'));
const OrderPage = lazy(() => import('./Pages/Track/OrderPage'));
const UserProfile = lazy(() => import('./Pages/UserProfile/UserProfile'));
const NotFound = lazy(() => import('./Pages/NotFound'));
const Login = lazy(() => import('./components/login/Login'));
const Register = lazy(() => import('./components/login/Register'));
const EmailVerification = lazy(() => import('./components/EmailVerification/EmailVerification'));
const OAuthCallback = lazy(() => import('./Pages/Auth/OAuthCallback'));
const ForgotPassword = lazy(() => import('./Pages/Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./Pages/Auth/ResetPassword'));
const AdminDashboard = lazy(() => import('./AdminDashboard/AdminDashboard'));

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <ErrorBoundary>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<AllProducts />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/topproducts" element={<TopProducts page />} />
            <Route path="/trendingproducts" element={<Trending page />} />
            <Route path="/aboutus" element={<AboutUs />} />
            <Route path="/contactus" element={<ContactUs />} />
            <Route path="/delivery" element={<DeliveryAndPayment />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/cartpage" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/track" element={<TrackOrder />} />
            <Route path="/order/:id" element={<OrderPage />} />
            <Route element={<PrivateRoute />}>
              <Route path="/profile" element={<UserProfile />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/oauth/callback" element={<OAuthCallback />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route element={<PrivateRoute />}>
            <Route path="/verify-email" element={<EmailVerification />} />
          </Route>

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
    <ToastContainer position="top-center" autoClose={4000} newestOnTop closeOnClick pauseOnHover limit={3} />
  </BrowserRouter>
);

export default App;

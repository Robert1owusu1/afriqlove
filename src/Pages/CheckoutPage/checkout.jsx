import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  FaCreditCard, 
  FaMobileAlt, 
  FaShieldAlt, 
  FaArrowLeft, 
  FaCheck, 
  FaClock,
  FaTruck, 
  FaMapMarkerAlt, 
  FaUser,
  FaLock
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '../../Context/CartContext';
import { toOrderItems } from '../../orderItems';
import { useCreateOrderMutation, useGetQuoteQuery } from '../../slices/ordersApiSlice';
import { useInitializePaymentMutation, useVerifyPaymentMutation } from '../../slices/paymentsApiSlice';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, clearCart } = useCart();

  const [activeStep, setActiveStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [selectedMomoProvider, setSelectedMomoProvider] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  // Form States
  const [shippingAddress, setShippingAddress] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    region: '',
    postalCode: '',
    country: 'Ghana'
  });

  const [billingAddress, setBillingAddress] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    region: '',
    postalCode: '',
    country: 'Ghana'
  });

  const [momoNumber, setMomoNumber] = useState('');

  // Redirect if cart is empty
  useEffect(() => {
    if (cartItems.length === 0) {
      toast.info('Your cart is empty');
      navigate('/cartpage');
    }
  }, [cartItems, navigate]);

  // The server sets every price. The page only shows them.
  const orderItems = useMemo(() => toOrderItems(cartItems), [cartItems]);
  const { data: quote, error: quoteError } = useGetQuoteQuery(orderItems, { skip: cartItems.length === 0 });
  const [createOrder] = useCreateOrderMutation();
  const [initializePayment] = useInitializePaymentMutation();
  const [verifyPayment] = useVerifyPaymentMutation();
  // Remembered so that trying to pay again uses the same order instead of making another.
  const placedOrder = useRef({ key: '', id: null });

  const momoProviders = useMemo(() => [
    { id: 'mtn', name: 'MTN Mobile Money', logo: 'MTN', color: 'bg-yellow-500', prefix: ['024', '025', '053', '054', '055', '059'] },
    { id: 'vodafone', name: 'Vodafone Cash', logo: '🔴', color: 'bg-red-500', prefix: ['020', '050'] },
    { id: 'airteltigo', name: 'AirtelTigo Money', logo: '🟢', color: 'bg-green-500', prefix: ['027', '026', '056', '057'] },
    { id: 'telecel', name: 'Telecel Cash', logo: '🔵', color: 'bg-blue-500', prefix: ['023', '028'] }
  ], []);

  const ghanaRegions = useMemo(() => [
    'Greater Accra', 'Ashanti', 'Western', 'Central', 'Eastern', 'Volta', 
    'Northern', 'Upper East', 'Upper West', 'Brong Ahafo', 'Western North',
    'Ahafo', 'Bono', 'Bono East', 'Oti', 'Savannah', 'North East'
  ], []);

  const steps = [
    { id: 1, name: 'Shipping', icon: FaTruck },
    { id: 2, name: 'Payment', icon: FaShieldAlt },
    { id: 3, name: 'Review', icon: FaCheck }
  ];

  // 🔒 Validate Ghana phone number
  const validateGhanaPhone = (phone) => {
    const cleaned = phone.replace(/\s/g, '');
    if (cleaned.startsWith('+233')) {
      return /^\+233[0-9]{9}$/.test(cleaned);
    } else if (cleaned.startsWith('0')) {
      return /^0[0-9]{9}$/.test(cleaned);
    }
    return false;
  };

  // 🎯 Auto-detect mobile money provider
  const detectMomoProvider = useCallback((phoneNumber) => {
    const cleaned = phoneNumber.replace(/\s/g, '');
    const prefix = cleaned.substring(0, 3);
    
    const provider = momoProviders.find(p => p.prefix.includes(prefix));
    return provider?.id || null;
  }, [momoProviders]);

  // 📱 Format phone number for display
  const formatPhoneNumber = (value) => {
    const cleaned = value.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    
    if (match) {
      return `${match[1]} ${match[2]} ${match[3]}`;
    }
    return value;
  };

  // ✅ Field validation with error tracking
  const validateField = (field, value) => {
    const errors = { ...fieldErrors };
    
    switch (field) {
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors.email = 'Invalid email format';
        } else {
          delete errors.email;
        }
        break;
      case 'phone':
        if (!validateGhanaPhone(value)) {
          errors.phone = 'Invalid phone number (use +233 XX XXX XXXX or 0XX XXX XXXX)';
        } else {
          delete errors.phone;
        }
        break;
      case 'firstName':
      case 'lastName':
        if (value.length < 2) {
          errors[field] = 'Must be at least 2 characters';
        } else {
          delete errors[field];
        }
        break;
      case 'address':
        if (value.length < 5) {
          errors.address = 'Please provide a complete address';
        } else {
          delete errors.address;
        }
        break;
      case 'city':
        if (value.length < 2) {
          errors.city = 'Please enter a valid city';
        } else {
          delete errors.city;
        }
        break;
      default:
        break;
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const updateShippingAddress = (field, value) => {
    const trimmed = value.slice(0, 255);
    setShippingAddress(prev => ({ ...prev, [field]: trimmed }));
    if (sameAsShipping) {
      setBillingAddress(prev => ({ ...prev, [field]: trimmed }));
    }
  };

  const updateBillingAddress = (field, value) => {
    const trimmed = value.slice(0, 255);
    setBillingAddress(prev => ({ ...prev, [field]: trimmed }));
  };

  const validateShippingForm = () => {
    const required = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'region'];
    let isValid = true;
    
    for (let field of required) {
      if (!shippingAddress[field]) {
        toast.error(`Please fill in ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
        isValid = false;
        break;
      }
      if (!validateField(field, shippingAddress[field])) {
        isValid = false;
        break;
      }
    }
    
    if (Object.keys(fieldErrors).length > 0) {
      toast.error('Please fix all form errors before continuing');
      return false;
    }
    
    return isValid;
  };

  const validatePaymentForm = () => {
    if (!paymentMethod) {
      toast.error('Please select a payment method');
      return false;
    }

    if (paymentMethod === 'momo') {
      if (!selectedMomoProvider) {
        toast.error('Please select a mobile money provider');
        return false;
      }
      if (!momoNumber) {
        toast.error('Please enter your mobile money number');
        return false;
      }
      if (!validateGhanaPhone(momoNumber)) {
        toast.error('Please enter a valid 10-digit mobile money number');
        return false;
      }
    }

    return true;
  };

  const handleContinue = () => {
    if (activeStep === 1) {
      if (!validateShippingForm()) return;
      setActiveStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (activeStep === 2) {
      if (!validatePaymentForm()) return;
      setActiveStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showError = (error) => {
    toast.error(error?.data?.message || 'Payment could not be completed. Please try again.');
    setIsProcessing(false);
  };

  // Order first, then payment. The server decides the amount and confirms it with Paystack.
  const payWithPaystack = async () => {
    setIsProcessing(true);
    try {
      const order = {
        items: orderItems,
        shippingAddress,
        billingAddress: sameAsShipping
          ? shippingAddress
          : { ...billingAddress, email: shippingAddress.email, phone: shippingAddress.phone },
        paymentMethod,
      };
      const key = JSON.stringify(order);
      if (placedOrder.current.key !== key) {
        placedOrder.current = { key, id: (await createOrder(order).unwrap()).id };
      }
      const { accessCode, reference } = await initializePayment(placedOrder.current.id).unwrap();
      const { default: PaystackPop } = await import('@paystack/inline-js');
      new PaystackPop().resumeTransaction(accessCode, {
        onSuccess: () => confirmPayment(reference),
        onCancel: handlePaystackClose,
        onError: showError,
      });
    } catch (error) {
      showError(error);
    }
  };

  const confirmPayment = async (reference) => {
    try {
      const { paid } = await verifyPayment(reference).unwrap();
      if (paid) toast.success('Payment received. Thank you!');
      else toast.info('Your payment is being confirmed. Check your order history shortly.');
    } catch {
      // Paystack also tells the server directly, so do not ask the customer to pay again.
      toast.info('We could not confirm your payment yet. Check your order history before paying again.');
    }
    navigate('/profile');
    clearCart();
  };

  const handlePaystackClose = () => {
    toast.info('Payment cancelled. You can try again when ready.');
    setIsProcessing(false);
  };

  // Handle mobile money number input with auto-detection
  const handleMomoNumberChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').substring(0, 10);
    setMomoNumber(value);
    
    if (value.length >= 3) {
      const detected = detectMomoProvider(value);
      if (detected && !selectedMomoProvider) {
        setSelectedMomoProvider(detected);
        const providerName = momoProviders.find(p => p.id === detected)?.name;
        toast.info(`Detected ${providerName}`, { autoClose: 2000 });
      }
    }
  };

  const renderShippingStep = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h3 className="text-xl font-semibold mb-6 flex items-center">
          <FaTruck className="mr-3 text-blue-600" /> Shipping Address
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
            <input
              type="text"
              value={shippingAddress.firstName}
              onChange={(e) => updateShippingAddress('firstName', e.target.value)}
              onBlur={() => validateField('firstName', shippingAddress.firstName)}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                fieldErrors.firstName ? 'border-red-500' : 'border-gray-300'
              }`}
              aria-label="First Name"
              aria-required="true"
              aria-invalid={fieldErrors.firstName ? 'true' : 'false'}
              required
            />
            {fieldErrors.firstName && (
              <p className="text-red-500 text-xs mt-1" role="alert">{fieldErrors.firstName}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
            <input
              type="text"
              value={shippingAddress.lastName}
              onChange={(e) => updateShippingAddress('lastName', e.target.value)}
              onBlur={() => validateField('lastName', shippingAddress.lastName)}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                fieldErrors.lastName ? 'border-red-500' : 'border-gray-300'
              }`}
              aria-label="Last Name"
              aria-required="true"
              required
            />
            {fieldErrors.lastName && (
              <p className="text-red-500 text-xs mt-1" role="alert">{fieldErrors.lastName}</p>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
            <input
              type="email"
              value={shippingAddress.email}
              onChange={(e) => updateShippingAddress('email', e.target.value)}
              onBlur={() => validateField('email', shippingAddress.email)}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                fieldErrors.email ? 'border-red-500' : 'border-gray-300'
              }`}
              aria-label="Email Address"
              aria-required="true"
              required
            />
            {fieldErrors.email && (
              <p className="text-red-500 text-xs mt-1" role="alert">{fieldErrors.email}</p>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</label>
            <input
              type="tel"
              value={shippingAddress.phone}
              onChange={(e) => updateShippingAddress('phone', e.target.value)}
              onBlur={() => validateField('phone', shippingAddress.phone)}
              placeholder="+233 XX XXX XXXX or 0XX XXX XXXX"
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                fieldErrors.phone ? 'border-red-500' : 'border-gray-300'
              }`}
              aria-label="Phone Number"
              aria-required="true"
              required
            />
            {fieldErrors.phone && (
              <p className="text-red-500 text-xs mt-1" role="alert">{fieldErrors.phone}</p>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
            <input
              type="text"
              value={shippingAddress.address}
              onChange={(e) => updateShippingAddress('address', e.target.value)}
              onBlur={() => validateField('address', shippingAddress.address)}
              placeholder="Street address, P.O. box, company name"
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                fieldErrors.address ? 'border-red-500' : 'border-gray-300'
              }`}
              required
            />
            {fieldErrors.address && (
              <p className="text-red-500 text-xs mt-1" role="alert">{fieldErrors.address}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
            <input
              type="text"
              value={shippingAddress.city}
              onChange={(e) => updateShippingAddress('city', e.target.value)}
              onBlur={() => validateField('city', shippingAddress.city)}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                fieldErrors.city ? 'border-red-500' : 'border-gray-300'
              }`}
              required
            />
            {fieldErrors.city && (
              <p className="text-red-500 text-xs mt-1" role="alert">{fieldErrors.city}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Region *</label>
            <select
              value={shippingAddress.region}
              onChange={(e) => updateShippingAddress('region', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              required
            >
              <option value="">Select Region</option>
              {ghanaRegions.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Postal Code</label>
            <input
              type="text"
              value={shippingAddress.postalCode}
              onChange={(e) => updateShippingAddress('postalCode', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
            <input
              type="text"
              value={shippingAddress.country}
              disabled
              className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h3 className="text-xl font-semibold mb-4 flex items-center">
          <FaMapMarkerAlt className="mr-3 text-green-600" /> Billing Address
        </h3>
        <div className="mb-4">
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={sameAsShipping}
              onChange={(e) => {
                setSameAsShipping(e.target.checked);
                if (e.target.checked) {
                  setBillingAddress({ ...shippingAddress });
                }
              }}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Same as shipping address</span>
          </label>
        </div>
        
        {!sameAsShipping && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
              <input
                type="text"
                value={billingAddress.firstName}
                onChange={(e) => updateBillingAddress('firstName', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
              <input
                type="text"
                value={billingAddress.lastName}
                onChange={(e) => updateBillingAddress('lastName', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Address *</label>
              <input
                type="text"
                value={billingAddress.address}
                onChange={(e) => updateBillingAddress('address', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City *</label>
              <input
                type="text"
                value={billingAddress.city}
                onChange={(e) => updateBillingAddress('city', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Region *</label>
              <select
                value={billingAddress.region}
                onChange={(e) => updateBillingAddress('region', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                required
              >
                <option value="">Select Region</option>
                {ghanaRegions.map((region) => (
                  <option key={`billing-${region}`} value={region}>{region}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderPaymentStep = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h3 className="text-xl font-semibold mb-6 flex items-center">
          <FaShieldAlt className="mr-3 text-purple-600" /> Payment Method
        </h3>
        
        <div className="space-y-4">
          <div
            onClick={() => setPaymentMethod('card')}
            className={`p-4 border-2 rounded-xl cursor-pointer transition-all hover:scale-[1.02] ${
              paymentMethod === 'card' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  type="radio"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="mr-3"
                />
                <FaCreditCard className="text-blue-500 mr-3 text-lg" />
                <span className="font-medium">Card Payment</span>
              </div>
              <span className="text-sm text-gray-500">Visa, Mastercard, Verve</span>
            </div>
          </div>

          <div
            onClick={() => setPaymentMethod('momo')}
            className={`p-4 border-2 rounded-xl cursor-pointer transition-all hover:scale-[1.02] ${
              paymentMethod === 'momo' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  type="radio"
                  checked={paymentMethod === 'momo'}
                  onChange={() => setPaymentMethod('momo')}
                  className="mr-3"
                />
                <FaMobileAlt className="text-green-500 mr-3 text-lg" />
                <span className="font-medium">Mobile Money</span>
              </div>
              <span className="text-sm text-gray-500">MTN, Vodafone, AirtelTigo</span>
            </div>
          </div>

          {paymentMethod === 'momo' && (
            <div className="ml-8 space-y-4 p-4 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-2 gap-3">
                {momoProviders.map((provider) => (
                  <div
                    key={provider.id}
                    onClick={() => setSelectedMomoProvider(provider.id)}
                    className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedMomoProvider === provider.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full ${provider.color} flex items-center justify-center text-white text-xs font-bold`}>
                        {provider.logo}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{provider.name}</p>
                        <p className="text-xs text-gray-500">{provider.prefix.join(', ')}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {selectedMomoProvider && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mobile Number *</label>
                  <input
                    type="tel"
                    value={formatPhoneNumber(momoNumber)}
                    onChange={handleMomoNumberChange}
                    placeholder="024 XXX XXXX"
                    maxLength="12"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-2">Enter the mobile money number you want to pay with</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
        <div className="flex items-center gap-2">
          <FaLock className="w-5 h-5 text-green-600" />
          <p className="text-sm text-green-800">
            Secured by Paystack. Your payment information is encrypted and secure.
          </p>
        </div>
      </div>
    </div>
  );

  const renderReviewStep = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border">
        <h3 className="text-xl font-semibold mb-4">Review Your Order</h3>
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Shipping Address</h4>
            <p className="text-sm text-gray-600">
              {shippingAddress.firstName} {shippingAddress.lastName}<br />
              {shippingAddress.email}<br />
              {shippingAddress.phone}<br />
              {shippingAddress.address}<br />
              {shippingAddress.city}, {shippingAddress.region}<br />
              {shippingAddress.country}
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Payment Method</h4>
            <p className="text-sm text-gray-600">
              {paymentMethod === 'momo' && `Mobile Money - ${selectedMomoProvider?.toUpperCase()}`}
              {paymentMethod === 'card' && 'Card Payment (Visa, Mastercard, Verve)'}
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 mb-2">Order Items</h4>
            <div className="space-y-2">
              {(quote?.items ?? []).map((item, index) => (
                <div key={`review-item-${index}`} className="flex justify-between text-sm">
                  <span className="text-gray-600">{item.name} x {item.qty}</span>
                  <span className="font-medium">GH₵ {(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {quoteError && (
        <p role="alert" className="bg-red-50 text-red-700 rounded-xl p-4 border border-red-200">
          {quoteError.data?.message || 'Prices could not be loaded. Please try again.'}
        </p>
      )}

      <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start gap-3 mb-4">
          <FaShieldAlt className="w-6 h-6 text-blue-600 mt-1" />
          <div>
            <h4 className="font-semibold text-blue-900 mb-1">Secure Payment with Paystack</h4>
            <p className="text-sm text-blue-700">
              Click the button below to complete your payment securely through Paystack.
              You'll be redirected to enter your card or mobile money details.
            </p>
          </div>
        </div>
        
        <button
          onClick={payWithPaystack}
          disabled={isProcessing || !quote}
          className={`w-full py-4 rounded-lg font-semibold text-white transition-all ${
            isProcessing || !quote
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-green-600 hover:bg-green-700 transform hover:scale-[1.02]'
          }`}
        >
          {isProcessing ? (
            <span className="flex items-center justify-center gap-2">
              <FaClock className="animate-spin" />
              Processing Payment...
            </span>
          ) : (
            `Pay GH₵ ${quote?.total ?? '…'}`
          )}
        </button>

        <p className="text-xs text-center text-gray-500 mt-3">
          By completing this purchase, you agree to our terms and conditions
        </p>
      </div>
    </div>
  );

  // Show loading if processing payment
  if (isProcessing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Processing Your Payment</h3>
          <p className="text-gray-600">Please do not close this window or press the back button</p>
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500">
            <FaLock className="text-green-500" />
            <span>Secured by Paystack</span>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => navigate(-1)}
            className="p-3 rounded-full bg-white shadow-lg hover:shadow-xl transition-shadow"
            aria-label="Go back"
          >
            <FaArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
            <p className="text-gray-600">Complete your purchase securely with Paystack</p>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.id} className="flex items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all ${
                    activeStep >= step.id ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 text-gray-300'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`ml-2 text-sm font-medium ${
                    activeStep >= step.id ? 'text-blue-600' : 'text-gray-500'
                  }`}>
                    {step.name}
                  </span>
                  {index < steps.length - 1 && (
                    <div className={`w-24 h-0.5 mx-4 transition-all ${
                      activeStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {activeStep === 1 && renderShippingStep()}
            {activeStep === 2 && renderPaymentStep()}
            {activeStep === 3 && renderReviewStep()}

            <div className="flex justify-between mt-8">
              <button
                onClick={() => {
                  setActiveStep(Math.max(1, activeStep - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={activeStep === 1 || isProcessing}
                className={`px-6 py-3 rounded-lg font-medium transition-all ${
                  activeStep === 1 || isProcessing
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                    : 'bg-gray-600 text-white hover:bg-gray-700'
                }`}
              >
                Previous
              </button>
              
              {activeStep < 3 && (
                <button
                  onClick={handleContinue}
                  disabled={isProcessing}
                  className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-white/20 sticky top-4">
              <h3 className="text-xl font-semibold text-gray-900 mb-6">Order Summary</h3>
              
              <div className="space-y-4 mb-6">
                {(quote?.items ?? []).map((item, index) => (
                  <div key={`cart-item-${index}`} className="flex justify-between items-start">
                    <div className="flex-1 mr-4">
                      <p className="font-medium text-gray-900">{item.name}</p>
                      <p className="text-sm text-gray-500">Qty: {item.qty}</p>
                    </div>
                    <p className="font-medium text-gray-900">GH₵ {(item.price * item.qty).toFixed(2)}</p>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>GH₵ {quote?.subtotal ?? '…'}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span>GH₵ {quote?.shipping ?? '…'}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax</span>
                  <span>GH₵ {quote?.tax ?? '…'}</span>
                </div>
                <div className="flex justify-between text-xl font-bold text-gray-900 pt-3 border-t">
                  <span>Total</span>
                  <span>GH₵ {quote?.total ?? '…'}</span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t">
                <div className="flex items-center justify-center space-x-4 text-xs text-gray-500">
                  <div className="flex items-center">
                    <FaShieldAlt className="w-4 h-4 mr-1 text-green-500" />
                    Secure
                  </div>
                  <div className="flex items-center">
                    <FaLock className="w-4 h-4 mr-1 text-blue-500" />
                    Encrypted
                  </div>
                  <div className="flex items-center">
                    <FaCheck className="w-4 h-4 mr-1 text-purple-500" />
                    Verified
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t">
                <p className="text-sm text-gray-600 mb-3 text-center">Powered by</p>
                <div className="flex items-center justify-center">
                  <div className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-lg">
                    <span className="text-white text-lg font-bold">PAYSTACK</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <FaUser className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Need help?</p>
                    <p className="text-xs text-gray-600">Our customer support team is available 24/7</p>
                    <p className="text-xs text-blue-600 font-medium mt-1">+233 257144697</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
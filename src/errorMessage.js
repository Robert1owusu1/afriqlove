// Turns a failed request into one sentence the customer can act on.
export const errorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.status === 'FETCH_ERROR' || error?.status === 'TIMEOUT_ERROR') {
    return 'We could not reach the shop. Check your internet connection and try again.';
  }
  return error?.data?.message || fallback;
};

// Field errors sent by the server, as { fieldName: message }.
export const fieldErrors = (error) => Object.fromEntries(
  (Array.isArray(error?.data?.errors) ? error.data.errors : [])
    .map(({ field, message }) => [String(field).split('.').pop(), message]));

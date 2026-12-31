// Keeps what was typed at checkout, and the order waiting for payment, until the tab closes.
// So a reload or signing in again does not erase it or place the order twice.
// Saved with the customer's id, or 'guest': someone else on the same phone never sees it.
const read = (key, userId) => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    return saved?.userId === userId ? saved.value : null;
  } catch {
    return null;
  }
};
const save = (key, userId, value) => {
  try {
    sessionStorage.setItem(key, JSON.stringify({ userId, value }));
  } catch {
    // Saving can be blocked. The page itself still remembers.
  }
};

export const readDraft = (userId) => read('checkoutDetails', userId) ?? {};
export const saveDraft = (userId, details) => save('checkoutDetails', userId, details);
export const readPlaced = (userId) => read('checkoutOrder', userId) ?? { key: '', order: null };
export const savePlaced = (userId, placed) => save('checkoutOrder', userId, placed);
export const clearDraft = () => {
  try {
    sessionStorage.removeItem('checkoutDetails');
    sessionStorage.removeItem('checkoutOrder');
  } catch {
    // Nothing was saved.
  }
};

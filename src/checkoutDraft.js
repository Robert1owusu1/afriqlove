// Keeps what was typed at checkout until the tab closes, so signing in again or a reload does not erase it.
const KEY = 'checkoutDetails';

export const readDraft = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
};
export const saveDraft = (details) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(details));
  } catch {
    // Saving can be blocked. The form itself still keeps the details.
  }
};
export const clearDraft = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was saved.
  }
};

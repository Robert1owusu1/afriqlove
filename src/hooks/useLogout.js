import { toast } from 'react-toastify';
import { clearDraft } from '../checkoutDraft';
import { errorMessage } from '../errorMessage';
import { useLogoutMutation } from '../slices/usersApiSlice';

export default function useLogout() {
  const [signOut, { isLoading }] = useLogoutMutation();
  const run = async () => {
    try {
      await signOut().unwrap();
    } catch (error) {
      // 401 means the login had already ended.
      if (error?.status !== 401) {
        toast.error(errorMessage(error, 'You are still signed in. Please try again.'));
        return;
      }
    }
    clearDraft();
    // A fresh page load leaves nothing of this customer in memory for the next person on a shared phone.
    window.location.assign('/');
  };
  return [run, isLoading];
}

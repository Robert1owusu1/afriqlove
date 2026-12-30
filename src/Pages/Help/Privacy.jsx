import { Link } from 'react-router-dom';
import { BRAND } from '../../brand';
import HelpPage from './HelpPage';

// Must stay true to what the website and the API really do. Change it when they change.
const SECTIONS = [
  { name: 'What we keep', body: (
    <ul className="list-disc space-y-2 pl-6">
      <li>Your name, email address and password. The password is scrambled, so we cannot read it.</li>
      <li>Your phone number and delivery address, when you give them to us.</li>
      <li>Your orders and whether they were paid.</li>
      <li>A profile photo, if you add one.</li>
    </ul>
  ) },
  { name: 'Why we keep it', body: <p>To take your order, deliver it, help you with it and keep your account safe.</p> },
  { name: 'Who else handles it', body: (
    <>
      <p>Paystack takes your payment. Your card and Mobile Money details go straight to Paystack and never reach us.</p>
      <p>The companies that run our website, database, photo storage and email keep the information for us. Some of them are outside Ghana. If you sign in with Google or Facebook, they tell us your name, email address and photo.</p>
    </>
  ) },
  { name: 'On your device', body: <p>One cookie keeps you signed in. Your browser also remembers your cart, your light or dark colours and, until you close the tab, what you typed at checkout.</p> },
  { name: 'Your information, your choice', body: <p>You can see and change your details in <Link to="/profile" className="text-link">your profile</Link>. To ask for a copy or to have your information removed, contact us on {BRAND.phone}. We may need to keep records of paid orders.</p> },
];

export default function Privacy() {
  return <HelpPage title="Privacy" intro={`What ${BRAND.name} knows about you, and what we do with it.`} sections={SECTIONS} question="I have a question about my information." />;
}

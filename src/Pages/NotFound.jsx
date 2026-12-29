import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/States';
import usePageTitle from '../hooks/usePageTitle';

export default function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="container py-10">
      <h1 className="sr-only">Page not found</h1>
      <EmptyState picture title="This page does not exist" action={<><Link to="/products" className="btn btn-primary">Shop kente</Link><Link to="/" className="btn btn-outline">Go to home</Link></>}>
        The link may be old or mistyped.
      </EmptyState>
    </div>
  );
}

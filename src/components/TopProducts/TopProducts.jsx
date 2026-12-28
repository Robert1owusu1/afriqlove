import usePageTitle from '../../hooks/usePageTitle';
import { useGetFeaturedProductsQuery } from '../../slices/productsApiSlice';
import ProductSection from '../ProductSection';

// The cloths marked "featured" by the shop.
export default function BestKente({ page = false }) {
  usePageTitle(page ? 'Best kente' : undefined);
  return <ProductSection title="Best kente" text="Picked by the shop." query={useGetFeaturedProductsQuery(page ? 24 : 4)} page={page} />;
}

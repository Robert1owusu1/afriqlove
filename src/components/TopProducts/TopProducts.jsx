import usePageTitle from '../../hooks/usePageTitle';
import { useGetFeaturedProductsQuery } from '../../slices/productsApiSlice';
import ProductSection from '../ProductSection';

// The cloths marked "featured" by the shop.
export default function BestKente({ page = false }) {
  usePageTitle(page ? 'Featured kente' : undefined);
  return <ProductSection featured label="Featured" title="Featured Kente" text="Cloths picked by the shop." query={useGetFeaturedProductsQuery(page ? 24 : 6)} page={page} />;
}

import usePageTitle from '../../hooks/usePageTitle';
import { useGetTrendingProductsQuery } from '../../slices/productsApiSlice';
import ProductSection from '../ProductSection';

export default function TrendingKente({ page = false }) {
  usePageTitle(page ? 'Trending kente' : undefined);
  return <ProductSection title="Trending kente" text="Choose a cloth to see its sizes and colours." query={useGetTrendingProductsQuery(page ? 24 : 4)} page={page} />;
}

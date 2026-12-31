import { useState } from 'react';
import { toast } from 'react-toastify';
import AdminList, { AdminTitle } from '../../../components/admin/AdminList';
import { ConfirmDialog } from '../../../components/ui/Dialog';
import ProductImage from '../../../components/ui/ProductImage';
import { errorMessage } from '../../../errorMessage';
import { cedis } from '../../../money';
import { useDeleteProductMutation, useGetProductsQuery } from '../../../slices/productsApiSlice';
import ProductFormModal from './ProductFormModal';

export default function ProductsPage() {
  const query = useGetProductsQuery({ limit: 500 });
  const [remove, { isLoading: removing }] = useDeleteProductMutation();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const products = query.data ?? [];
  const words = search.trim().toLowerCase();
  const rows = products.filter(({ title, category, tag }) => [title, category, tag].some((text) => text?.toLowerCase().includes(words)));
  const categories = [...new Set(products.map((product) => product.category))];

  const confirmDelete = async () => {
    try {
      await remove(deleting.id).unwrap();
      toast.success('Product deleted');
    } catch (error) {
      toast.error(errorMessage(error, 'The product was not deleted. Please try again.'));
    }
    setDeleting(null);
  };

  const columns = [
    { name: 'Product', main: true, cell: (product) => (
      <div className="flex items-center gap-3">
        <ProductImage src={product.img} alt="" className="h-16 w-12 shrink-0 rounded-sm" />
        <span className="min-w-0 font-semibold">{product.title}{product.tag && <span className="ml-2 rounded-sm bg-gold px-1.5 text-sm font-normal text-coal">{product.tag}</span>}</span>
      </div>
    ) },
    { name: 'Category', cell: (product) => product.category },
    { name: 'Price', cell: (product) => <span className="whitespace-nowrap">{cedis(product.price)}</span> },
    { name: 'In stock', cell: (product) => (product.stock === null ? <span className="text-muted">Not counted</span>
      : product.stock === 0 ? <span className="rounded-sm bg-danger-soft px-2 py-0.5 text-sm font-semibold">Sold out</span>
        : <span className={`tabular-nums ${product.stock <= 3 ? 'rounded-sm bg-gold/25 px-2 py-0.5 text-sm font-semibold' : ''}`}>{product.stock}{product.stock <= 3 && ' left'}</span>) },
    { name: 'Best kente', cell: (product) => (product.featured ? 'Yes' : 'No') },
    { name: 'Change', cell: (product) => (
      <div className="flex gap-4">
        <button type="button" onClick={() => setEditing(product)} className="text-link min-h-11 min-w-11" aria-label={`Edit ${product.title}`}>Edit</button>
        <button type="button" onClick={() => setDeleting(product)} className="text-link min-h-11 min-w-11" aria-label={`Delete ${product.title}`}>Delete</button>
      </div>
    ) },
  ];

  return (
    <>
      <AdminTitle title="Products" count={query.data && products.length}>
        <button type="button" onClick={() => setEditing({})} className="btn btn-primary">Add product</button>
      </AdminTitle>
      <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" aria-label="Search products" className="field mb-5 sm:max-w-sm" />
      <AdminList label="Products" query={query} rows={rows} columns={columns} empty={search ? 'No product matches' : 'No products yet. Add your first cloth.'} />
      {products.length === 500 && <p className="mt-4 text-muted">Only the latest 500 products are listed.</p>}
      {editing && <ProductFormModal product={editing.id ? editing : null} categories={categories} onClose={() => setEditing(null)} />}
      {deleting && <ConfirmDialog title="Delete this product?" confirmLabel="Delete product" busy={removing} onConfirm={confirmDelete} onClose={() => setDeleting(null)}>{deleting.title} will leave the shop for good. Old orders keep their details.</ConfirmDialog>}
    </>
  );
}

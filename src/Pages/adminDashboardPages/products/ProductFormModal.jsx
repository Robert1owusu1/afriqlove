import { useState } from 'react';
import { toast } from 'react-toastify';
import { BRAND } from '../../../brand';
import Dialog from '../../../components/ui/Dialog';
import Field from '../../../components/ui/Field';
import { errorMessage, fieldErrors } from '../../../errorMessage';
import ProductPhotos from './ProductPhotos';
import { KENTE_CATEGORIES } from '../../../kenteCategories';
import { useCreateProductMutation, useUpdateProductMutation } from '../../../slices/productsApiSlice';

const toList = (text) => text.split(',').map((part) => part.trim()).filter(Boolean);
const amount = (text) => (text === '' ? null : Number(text));

// Ratings are not asked for: they come from customers who bought the cloth.
export default function ProductFormModal({ product, categories, onClose }) {
  const [form, setForm] = useState({
    title: product?.title ?? '',
    // The first photo is the main one.
    photos: [product?.img, ...(product?.images ?? [])].filter(Boolean),
    stock: product?.stock ?? '',
    price: product?.price ?? '',
    originalPrice: product?.originalPrice ?? '',
    category: product?.category ?? '',
    sizes: (product?.sizes ?? []).join(', '),
    colors: (product?.colors ?? []).join(', '),
    material: product?.material ?? '',
    tag: product?.tag ?? '',
    isCustomizable: product?.isCustomizable ?? false,
    featured: product?.featured ?? false,
  });
  const [errors, setErrors] = useState({});
  const [create, { isLoading: creating }] = useCreateProductMutation();
  const [update, { isLoading: updating }] = useUpdateProductMutation();
  const [uploading, setUploading] = useState(false);
  const busy = creating || updating;

  const change = ({ target: { name, value, type, checked } }) => {
    setForm((before) => ({ ...before, [name]: type === 'checkbox' ? checked : value }));
    setErrors((before) => ({ ...before, [name]: undefined }));
  };
  const props = (name, label) => ({ name, label, value: form[name], onChange: change, error: errors[name] });

  const save = async (event) => {
    event.preventDefault();
    const { elements } = event.currentTarget;
    const found = {
      ...(form.photos.length ? {} : { img: 'Add a photo' }),
      ...(form.title.trim() ? {} : { title: 'Enter a name' }),
      ...(form.category.trim() ? {} : { category: 'Choose or type a category' }),
      ...(Number(form.price) > 0 ? {} : { price: 'Enter a price above 0' }),
      ...(form.stock === '' || (Number.isInteger(Number(form.stock)) && Number(form.stock) >= 0) ? {} : { stock: 'Enter a whole number, or leave it empty' }),
    };
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) return elements[first]?.focus();
    const body = {
      title: form.title.trim(),
      img: form.photos[0],
      images: form.photos.slice(1),
      // Sent only when changed, so an order that arrives while this form is open is not undone.
      ...(product && String(form.stock) === String(product.stock ?? '') ? {} : { stock: amount(form.stock) }),
      price: Number(form.price),
      originalPrice: amount(form.originalPrice),
      category: form.category.trim(),
      // Sent only when changed, so an option with a comma in its name is not split by another edit.
      ...(product && form.sizes === (product.sizes ?? []).join(', ') ? {} : { sizes: toList(form.sizes) }),
      ...(product && form.colors === (product.colors ?? []).join(', ') ? {} : { colors: toList(form.colors) }),
      material: form.material.trim() || null,
      tag: form.tag.trim() || null,
      isCustomizable: form.isCustomizable,
      featured: form.featured,
    };
    try {
      await (product ? update({ productId: product.id, ...body }) : create(body)).unwrap();
      toast.success(product ? 'Changes saved' : 'Product added');
      onClose();
    } catch (error) {
      setErrors({ ...fieldErrors(error), form: errorMessage(error, 'The product was not saved. Please try again.') });
    }
  };

  return (
    <Dialog title={product ? 'Edit product' : 'Add product'} onClose={onClose} wide form>
      <form onSubmit={save} noValidate className="grid gap-5 sm:grid-cols-2">
        {errors.form && <p role="alert" className="rounded-md bg-danger-soft p-4 font-semibold sm:col-span-2">{errors.form}</p>}
        <div className="sm:col-span-2">
          <ProductPhotos
            photos={form.photos}
            error={errors.img ?? errors.images}
            onError={(img) => setErrors((before) => ({ ...before, img, images: undefined }))}
            onBusy={setUploading}
            onChange={(update) => setForm((before) => ({ ...before, photos: update(before.photos) }))}
          />
        </div>
        <Field {...props('title', 'Name')} maxLength={255} className="sm:col-span-2" />
        <Field {...props('category', 'Category')} maxLength={100} list="kente-categories" hint="Choose one or type a new one." />
        <datalist id="kente-categories">{[...new Set([...KENTE_CATEGORIES, ...categories])].map((name) => <option key={name} value={name} />)}</datalist>
        <Field {...props('tag', 'Label on the photo')} maxLength={100} optional hint="Only something true, such as New." />
        <Field {...props('price', `Price in ${BRAND.currency}`)} type="number" inputMode="decimal" min="0.01" step="0.01" />
        <Field {...props('originalPrice', `Old price in ${BRAND.currency}`)} type="number" inputMode="decimal" min="0" step="0.01" optional hint="Fill in only if you really sold it at this price." />
        <Field {...props('stock', 'How many you have')} type="number" inputMode="numeric" min="0" step="1" optional hint="Goes down by itself when an order is paid. At 0 the cloth shows as sold out. Leave empty if you can always make more." className="sm:col-span-2" />
        <Field {...props('sizes', 'Sizes or yards')} optional hint="Separate with commas, such as 2 yards, 6 yards." />
        <Field {...props('colors', 'Colours')} optional hint="Separate with commas, such as Gold, Green." />
        <Field {...props('material', 'Material')} maxLength={100} optional className="sm:col-span-2" />
        <div className="sm:col-span-2">
          {[['featured', 'Show in Best kente on the home page'], ['isCustomizable', 'Can be made in other colours and yards']].map(([name, label]) => (
            <label key={name} className="flex min-h-11 items-center gap-3"><input type="checkbox" name={name} checked={form[name]} onChange={change} className="size-5 accent-amber" />{label}</label>
          ))}
        </div>
        <div className="flex flex-wrap justify-end gap-3 sm:col-span-2">
          <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
          <button type="submit" disabled={busy || uploading} className="btn btn-primary">{busy ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button>
        </div>
      </form>
    </Dialog>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaSearch } from 'react-icons/fa';
import { cedis } from '../../money';
import { useGetProductsQuery } from '../../slices/productsApiSlice';
import ProductImage from '../ui/ProductImage';

export default function SearchBox({ autoFocus = false }) {
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const input = useRef(null);
  const navigate = useNavigate();

  // Waits for a pause in typing before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim().slice(0, 100)), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const ready = open && term.length > 1;
  const { currentData: products, isFetching, isError } = useGetProductsQuery({ search: term, limit: 5 }, { skip: !ready });

  const finish = () => {
    setText('');
    setTerm('');
    setOpen(false);
  };
  const submit = (event) => {
    event.preventDefault();
    const search = text.trim();
    if (!search) return input.current.focus();
    navigate(`/products?search=${encodeURIComponent(search)}`);
    finish();
  };

  return (
    <form
      role="search"
      onSubmit={submit}
      className="relative"
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
    >
      <input
        ref={input}
        type="search"
        // Opened by the search button, so the keyboard should appear straight away.
        autoFocus={autoFocus}
        value={text}
        maxLength={100}
        onChange={(event) => { setText(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search kente"
        aria-label="Search kente"
        className="field pr-12"
      />
      <button type="submit" className="icon-btn absolute right-0 top-0" aria-label="Search"><FaSearch /></button>
      {ready && (
        // Safari does not focus a link when it is pressed, which would close the list before the click.
        <div onMouseDown={(event) => event.preventDefault()} className="panel absolute inset-x-0 top-full z-40 mt-1 overflow-hidden shadow-lg">
          <p role="status" className={products?.length ? 'sr-only' : 'p-4 text-muted'}>
            {isError ? 'Search is not working right now. Please try again.' : isFetching && !products ? 'Searching…'
              : products?.length ? `${products.length} suggestions` : `Nothing found for “${term}”.`}
          </p>
          {products?.length > 0 && (
            <ul>
              {products.map((product) => (
                <li key={product.id}>
                  <Link to={`/product/${product.id}`} onClick={finish} className="flex min-h-14 items-center gap-3 px-3 py-2 hover:bg-sunk">
                    <ProductImage src={product.img} alt="" className="size-11 rounded-sm" />
                    <span className="min-w-0 flex-1 truncate">{product.title}</span>
                    <span className="whitespace-nowrap font-semibold">{cedis(product.price)}</span>
                  </Link>
                </li>
              ))}
              <li><button type="submit" className="flex min-h-11 w-full items-center border-t px-3 font-semibold hover:bg-sunk">See everything for “{term}”</button></li>
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

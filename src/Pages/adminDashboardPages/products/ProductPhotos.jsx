import { useRef, useState } from 'react';
import { FaPlus, FaStar, FaTimes } from 'react-icons/fa';
import ProductImage from '../../../components/ui/ProductImage';
import { errorMessage } from '../../../errorMessage';
import { useUploadImageMutation } from '../../../slices/uploadApiSlice';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MOST = 9;

// The first photo is the main one. onChange gets a function, because photos arrive one after another.
export default function ProductPhotos({ photos, onChange, error, onError, onBusy }) {
  const file = useRef(null);
  const [upload] = useUploadImageMutation();
  const [left, setLeft] = useState(0);

  const choose = async ({ target }) => {
    const chosen = [...target.files];
    target.value = '';
    if (chosen.length === 0) return;
    onError(undefined);
    const good = chosen.filter((photo) => TYPES.includes(photo.type) && photo.size <= 5 * 1024 * 1024).slice(0, MOST - photos.length);
    let problem = good.length < chosen.length ? `Some photos were left out. Use JPG, PNG, WebP or GIF up to 5 MB, and ${MOST} photos at most.` : undefined;
    onBusy(true);
    for (const [index, photo] of good.entries()) {
      setLeft(good.length - index);
      const body = new FormData();
      body.append('image', photo);
      try {
        const { image } = await upload(body).unwrap();
        onChange((before) => [...before, image]);
      } catch (failure) {
        problem = errorMessage(failure, 'A photo was not saved. Please try again.');
        break;
      }
    }
    setLeft(0);
    onBusy(false);
    onError(problem);
  };

  return (
    <div role="group" aria-labelledby="photos-title" aria-describedby="photos-note">
      <p id="photos-title" className="font-semibold">Photos</p>
      <p className="mb-2 text-sm text-muted">Show the whole cloth, the weave close up and someone wearing it.</p>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {photos.map((photo, index) => (
          <li key={photo} className="relative">
            <ProductImage src={photo} alt={`Photo ${index + 1}`} className={`aspect-[4/5] w-full rounded-lg border-2 ${index === 0 ? 'border-amber' : 'border-transparent'}`} />
            <button type="button" onClick={() => onChange((before) => before.filter((other) => other !== photo))} className="absolute right-0 top-0 flex size-11 items-center justify-center" aria-label={`Remove photo ${index + 1}`}><span className="flex size-7 items-center justify-center rounded-full bg-gray-900/85 text-white"><FaTimes size={12} /></span></button>
            {index === 0 ? <span className="mt-1 flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold"><FaStar aria-hidden="true" className="text-amber" />Main</span>
              : <button type="button" onClick={() => onChange((before) => [photo, ...before.filter((other) => other !== photo)])} className="text-link mt-1 min-h-11 w-full text-sm" aria-label={`Make photo ${index + 1} the main photo`}>Make main</button>}
          </li>
        ))}
        {photos.length < MOST && (
          <li>
            <button type="button" name="img" onClick={() => file.current.click()} disabled={left > 0} className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-control p-2 text-center text-sm font-semibold hover:bg-gold/10 disabled:cursor-wait">
              <FaPlus aria-hidden="true" /><span role="status">{left > 0 ? `Saving, ${left} to go…` : photos.length ? 'Add more' : 'Add photos'}</span>
            </button>
          </li>
        )}
      </ul>
      <p id="photos-note" className={`mt-2 text-sm ${error ? 'font-semibold text-danger' : 'text-muted'}`}>{error ?? `JPG, PNG, WebP or GIF, up to 5 MB each and ${MOST} photos.`}</p>
      <input ref={file} type="file" multiple accept={TYPES.join(',')} onChange={choose} className="hidden" aria-label="Choose product photos" />
    </div>
  );
}

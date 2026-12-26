import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { compressImage } from '../services/imageCompression';
import { uploadImageToCloudinary } from '../services/cloudinaryService';
import { useOnline } from '../hooks/useOnline';
import { photoUrl } from '../utils/helpers';
import { t } from '../utils/settings';

const MAX_PHOTOS = 6;

interface ImageUploaderProps {
  images: string[];
  onChange: (update: (current: string[]) => string[]) => void;
  uploading: boolean;
  onUploadingChange: (uploading: boolean) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ images, onChange, uploading, onUploadingChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const online = useOnline();
  const [message, setMessage] = useState('');

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!chosen.length) return;

    const files = chosen.slice(0, MAX_PHOTOS - images.length);
    setMessage('');
    onUploadingChange(true);

    // One at a time to spare phone memory. Each photo that works is kept.
    let failed = 0;
    for (const file of files) {
      try {
        const url = await uploadImageToCloudinary(await compressImage(file));
        onChange((current) => [...current, url]);
      } catch (err) {
        console.error('Photo upload failed:', err);
        failed += 1;
      }
    }

    onUploadingChange(false);
    setMessage(
      [
        failed &&
          t(
            `${failed} daripada ${files.length} gambar tak dapat dimuat naik. Cuba lagi.`,
            `${failed} of ${files.length} photos couldn’t be uploaded. Try again.`,
          ),
        chosen.length > files.length &&
          t(
            `Hanya ${MAX_PHOTOS} gambar muat, jadi selebihnya ditinggalkan.`,
            `Only ${MAX_PHOTOS} photos fit, so the rest were left out.`,
          ),
      ].filter(Boolean).join(' '),
    );
  };

  return (
    <div>
      <p className="label">{t('Gambar', 'Photos')} <span className="font-normal text-muted">{t('Sehingga', 'Up to')} {MAX_PHOTOS}</span></p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((url, index) => (
          <div key={url} className="relative aspect-square overflow-hidden rounded-xl bg-peach">
            <img src={photoUrl(url, 320)} alt={`${t('Gambar', 'Photo')} ${index + 1}`} className="size-full object-cover" />
            <button
              type="button"
              onClick={() => onChange((current) => current.filter((image) => image !== url))}
              aria-label={`${t('Buang gambar', 'Remove photo')} ${index + 1}`}
              className="absolute top-0 right-0 grid size-11 place-items-center"
            >
              <span className="grid size-7 place-items-center rounded-full bg-ink text-surface">
                <X className="size-4" aria-hidden="true" />
              </span>
            </button>
          </div>
        ))}
        {images.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading || !online}
            className="grid aspect-square place-content-center justify-items-center gap-1 rounded-xl border-2 border-dashed border-line text-sm font-semibold text-muted hover:border-brand hover:text-brand"
          >
            {uploading ? (
              <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-6" aria-hidden="true" />
            )}
            {uploading ? t('Memuat naik…', 'Uploading…') : t('Tambah gambar', 'Add photo')}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
      {!online && <p className="mt-1.5 text-sm text-muted">{t('Gambar perlukan internet. Kau boleh simpan dahulu dan tambah gambar nanti.', 'Photos need internet. You can save first and add photos later.')}</p>}
      {message && <p role="alert" className="error mt-2">{message}</p>}
    </div>
  );
};

import { useEffect, useState } from 'react';
import FormField from '../../../shared/components/FormField';
import { PRODUCT_IMAGE_TYPES, validateProductImage, type ProductImageChange } from '../utils/productImage';
import styles from './ProductImageField.module.css';

interface ProductImageFieldProps {
  /** Picture the product has now (edit mode). */
  currentUrl?: string;
  change: ProductImageChange | null;
  onChange: (change: ProductImageChange | null) => void;
}

/** Picks a picture from the computer, shows it before saving and lets the user take the current one away. */
export default function ProductImageField({ currentUrl, change, onChange }: ProductImageFieldProps) {
  const [error, setError] = useState<string | undefined>();
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);

  const selectedFile = change?.kind === 'upload' ? change.file : null;
  useEffect(() => {
    if (!selectedFile) {
      setSelectedPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(selectedFile);
    setSelectedPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const shownUrl = change?.kind === 'remove' ? undefined : selectedPreview ?? currentUrl;
  const canRemove = Boolean(selectedFile) || (Boolean(currentUrl) && change?.kind !== 'remove');

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const problem = validateProductImage(file);
    setError(problem ?? undefined);
    if (!problem) onChange({ kind: 'upload', file });
  };

  const handleRemove = () => {
    setError(undefined);
    onChange(selectedFile && currentUrl ? null : currentUrl ? { kind: 'remove' } : null);
  };

  return (
    <FormField label="Imagen del producto (opcional)" error={error} hint="JPG, PNG o WebP, de hasta 2 MB. Se verá en la tienda.">
      {(control) => (
        <div className={styles.row}>
          <div className={styles.preview} aria-hidden={!shownUrl}>
            {shownUrl ? <img src={shownUrl} alt="Vista previa de la imagen del producto" /> : '📦'}
          </div>
          <div className={styles.controls}>
            <input {...control} className={styles.file} type="file" accept={PRODUCT_IMAGE_TYPES.join(',')}
              onChange={(event) => { handleFile(event.target.files?.[0]); event.target.value = ''; }} />
            {canRemove && (
              <button type="button" className={styles.remove} onClick={handleRemove}>
                {selectedFile ? 'Descartar la imagen elegida' : 'Quitar la imagen actual'}
              </button>
            )}
          </div>
        </div>
      )}
    </FormField>
  );
}

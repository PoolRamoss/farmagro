import FormField from '../../../shared/components/FormField';
import type { Product } from '../../products/types/product.types';
import type { LineInput, LineInputErrors } from '../utils/saleDraft';
import formStyles from '../../../shared/styles/Form.module.css';
import pageStyles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

interface SaleLinePickerProps {
  products: Product[];
  selectedProduct: Product | undefined;
  unitPrice: number | null;
  input: LineInput;
  errors: LineInputErrors;
  onSelectProduct: (productId: string) => void;
  onChange: (field: keyof LineInput, value: string) => void;
  onAdd: () => void;
}

/** Product, quantity and discount inputs; stacks on narrow screens. */
export default function SaleLinePicker({
  products,
  selectedProduct,
  unitPrice,
  input,
  errors,
  onSelectProduct,
  onChange,
  onAdd,
}: SaleLinePickerProps) {
  return (
    <div className={detailStyles.lineInputGrid}>
      <FormField label="Producto" error={errors.product}>
        {(control) => (
          <select {...control} className={formStyles.input} value={selectedProduct?.id ?? ''}
            onChange={(event) => onSelectProduct(event.target.value)}>
            {products.map((product) => (
              <option key={product.id} value={product.id}>{product.name} ({product.id})</option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Cantidad" error={errors.quantity}>
        {(control) => (
          <input {...control} className={formStyles.input} type="number" inputMode="numeric" min={1} step={1}
            value={input.quantity} onChange={(event) => onChange('quantity', event.target.value)} />
        )}
      </FormField>
      <FormField label="P. unit. (S/)" hint="Precio de catálogo">
        {(control) => (
          <input {...control} className={formStyles.input} type="number" readOnly value={unitPrice ?? ''} />
        )}
      </FormField>
      <FormField label="Desc. (S/)" error={errors.discount}>
        {(control) => (
          <input {...control} className={formStyles.input} type="number" inputMode="decimal" min={0} step="0.50"
            value={input.discount} onChange={(event) => onChange('discount', event.target.value)} />
        )}
      </FormField>
      <button type="button" className={pageStyles.btnPrimary} onClick={onAdd}>+ Agregar</button>
    </div>
  );
}

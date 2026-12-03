import { formatCurrency } from '../../../shared/utils/format';
import type { SaleDraftLine } from '../types/sale.types';
import pageStyles from '../../../shared/styles/AdminPage.module.css';
import detailStyles from '../../../shared/styles/RecordDetail.module.css';

interface SaleLinesTableProps {
  lines: SaleDraftLine[];
  onRemove: (lineId: string) => void;
}

/** Editable lines of the sale being registered; keyed by a stable client id. */
export default function SaleLinesTable({ lines, onRemove }: SaleLinesTableProps) {
  return (
    <div className={detailStyles.detailTableScroll}>
      <table className={detailStyles.detailTable}>
        <thead>
          <tr>
            <th scope="col">Producto</th>
            <th scope="col">Cant.</th>
            <th scope="col">P. unit.</th>
            <th scope="col">Desc.</th>
            <th scope="col">Subtotal</th>
            <th scope="col"><span className="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr>
              <td colSpan={6} className={pageStyles.muted}>No hay productos en esta venta todavía.</td>
            </tr>
          ) : (
            lines.map((line) => (
              <tr key={line.lineId}>
                <td>{line.productName}</td>
                <td>{line.quantity}</td>
                <td>{formatCurrency(line.unitPrice)}</td>
                <td>{formatCurrency(line.itemDiscount)}</td>
                <td className={pageStyles.strong}>{formatCurrency(line.subtotal)}</td>
                <td>
                  <button type="button" className={`${pageStyles.btnIcon} ${pageStyles.btnIconDanger}`}
                    onClick={() => onRemove(line.lineId)} aria-label={`Quitar ${line.productName}`}>
                    <span aria-hidden="true">✕</span>
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

import { useWindowDimensions } from 'react-native';
import { getSalesTableLayout, type SalesTableLayout } from '../utils/sales-table-layout';

/** Sales table layout for the current window; it follows rotation, web window resizing and the system font size. */
export function useSalesTableLayout(): SalesTableLayout {
  const { width, fontScale } = useWindowDimensions();
  return getSalesTableLayout(width, fontScale);
}
